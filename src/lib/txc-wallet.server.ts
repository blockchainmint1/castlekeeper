// TEXITcoin (TXC) per-user deposit wallets + credit ledger. Server-only.
import { planTier, USAGE_RATE, type PlanTier } from "@/lib/billing-rules";
import { aiCostUsd, canUseAi, liveRateAcceptable, planPeriod, unsettledTotal, usdToTxc } from "@/lib/billing-rules";
export { liveRateAcceptable, unsettledTotal };
// Addresses derive from SEED at m/44'/696969'/0'/0/<index> (legacy P2PKH, version 0x42).
// Private keys are derived only when sweeping; never stored.
import { HDKey } from "@scure/bip32";
import { mnemonicToSeedSync } from "@scure/bip39";
import { base58check } from "@scure/base";
import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";

const b58 = base58check(sha256);
const PUBKEY_HASH = 0x42;
const WIF = 0xc1;
const esplora = () => `${(process.env["TXC_MEMPOOL"] || "https://mempool.texitcoin.org").replace(/\/(api)?\/?$/, "")}/api`;
export const TXC_PATH = "m/44'/696969'/0'/0";

let _account: HDKey | null = null;
function account(): HDKey {
  if (_account) return _account;
  const phrase = ((process.env["SEED"] ?? process.env["TXC_SEED"]))?.trim();
  if (!phrase) throw new Error("SEED is not configured");
  _account = HDKey.fromMasterSeed(mnemonicToSeedSync(phrase)).derive(TXC_PATH);
  return _account;
}

export function deriveAddress(index: number): string {
  const child = account().deriveChild(index);
  const h160 = ripemd160(sha256(child.publicKey!));
  const payload = new Uint8Array(21);
  payload[0] = PUBKEY_HASH;
  payload.set(h160, 1);
  return b58.encode(payload);
}

function deriveWif(index: number): string {
  const child = account().deriveChild(index);
  const payload = new Uint8Array(34);
  payload[0] = WIF;
  payload.set(child.privateKey!, 1);
  payload[33] = 0x01; // compressed
  return b58.encode(payload);
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export type BillingSettings = {
  home_month_usd: number;
  markup: number;
  txc_usd_rate: number;
  free_txc: number;
  low_balance_txc: number;
};

export async function getSettings(): Promise<BillingSettings> {
  const db = await admin();
  const { data } = await db.from("billing_settings").select("*").eq("id", 1).maybeSingle();
  return {
    markup: Number(data?.markup ?? 3),
    txc_usd_rate: Number(data?.txc_usd_rate ?? 0.1),
    free_txc: Number(data?.free_txc ?? 5),
    low_balance_txc: Number(data?.low_balance_txc ?? 5),
    home_month_usd: Number(data?.home_month_usd ?? 0),
  };
}

// Live TXC/USD price from the TEXITcoin explorer (sourced from CoinMarketCap),
// cached 1 hour per server instance; falls back to the billing setting.
let priceCache: { usd: number; at: number } | null = null;
export async function getLiveTxcPrice(): Promise<{ usd: number; live: boolean }> {
  if (priceCache && Date.now() - priceCache.at < 60 * 60 * 1000) return { usd: priceCache.usd, live: true };
  try {
    const res = await fetch("https://mempool.texitcoin.org/api/v1/price", { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const j = (await res.json()) as { usd?: number; updatedAt?: string };
      const s = await getSettings();
      if (typeof j.usd === "number" && liveRateAcceptable(j.usd, s.txc_usd_rate, j.updatedAt)) {
        priceCache = { usd: j.usd, at: Date.now() };
        return { usd: j.usd, live: true };
      }
      console.error("TXC price feed rejected", { usd: j.usd, updatedAt: j.updatedAt, setting: s.txc_usd_rate });
    }
  } catch {
    // fall through to the configured rate
  }
  const s = await getSettings();
  return { usd: s.txc_usd_rate, live: false };
}

/** Get or create the user's deposit wallet. New wallets get the free welcome TXC sent from the treasury. */
export async function ensureWallet(userId: string): Promise<{ address: string; derivation_index: number }> {
  const db = await admin();
  const { data: existing } = await db.from("txc_wallets").select("address, derivation_index").eq("user_id", userId).maybeSingle();
  if (existing) return existing;
  const { data: idx, error } = await db.rpc("next_wallet_index");
  if (error || idx == null) throw new Error(`Could not reserve wallet index: ${error?.message}`);
  const row = { user_id: userId, derivation_index: Number(idx), address: deriveAddress(Number(idx)) };
  const { error: insErr } = await db.from("txc_wallets").insert(row);
  if (insErr) {
    const { data: again } = await db.from("txc_wallets").select("address, derivation_index").eq("user_id", userId).maybeSingle();
    if (again) return again;
    throw new Error(insErr.message);
  }
  // New wallet: send the welcome grant from the treasury. Never blocks wallet creation.
  grantWelcome(userId, row.address).catch((e) => console.error("welcome grant", userId, e));
  return { address: row.address, derivation_index: row.derivation_index };
}

/** Send the free welcome TXC (billing_settings.free_txc) from the treasury to a brand-new wallet. One-time per user. */
async function grantWelcome(userId: string, address: string) {
  const s = await getSettings();
  if (!(s.free_txc > 0)) return;
  if (!seedConfigured()) return;
  const db = await admin();
  const { data: already } = await db.from("credit_ledger").select("id").eq("user_id", userId).eq("kind", "grant").limit(1);
  if (already?.length) return;
  // One welcome gift per honest.money member, even if they end up with more than one Castle Keeper account.
  const { data: link } = await db.from("hme_links").select("miner_id").eq("user_id", userId).maybeSingle();
  if (!link?.miner_id) return; // only members whose honest.money identity is confirmed
  const { data: twins } = await db.from("hme_links").select("user_id").eq("miner_id", link.miner_id).neq("user_id", userId);
  if (twins?.length) {
    const { data: twinGrant } = await db.from("credit_ledger").select("id").in("user_id", twins.map((t) => t.user_id)).eq("kind", "grant").limit(1);
    if (twinGrant?.length) return;
  }
  const from = treasuryAddress();
  if (address === from) return;
  const res = await fetch(`${esplora()}/address/${from}/utxo`);
  if (!res.ok) throw new Error(`treasury utxo lookup failed [${res.status}]`);
  const utxos = (await res.json()) as Utxo[];
  const sendSats = Math.round(s.free_txc * 1e8);
  const total = utxos.reduce((a, u) => a + u.value, 0);
  const feeSats = 20_000 + utxos.length * 15_000;
  const changeSats = total - sendSats - feeSats;
  if (changeSats < 0) throw new Error("Treasury balance too low for the welcome grant");
  const outputs: Record<string, number> = { [address]: Number((sendSats / 1e8).toFixed(8)) };
  if (changeSats >= 10_000) outputs[from] = Number((changeSats / 1e8).toFixed(8));
  const raw = await rpc<string>("createrawtransaction", [utxos.map((u) => ({ txid: u.txid, vout: u.vout })), outputs]);
  const signed = await rpc<{ hex: string; complete: boolean }>("signrawtransactionwithkey", [raw, [deriveWif(0)]]);
  if (!signed.complete) throw new Error("Signing incomplete");
  const txid = await rpc<string>("sendrawtransaction", [signed.hex]);
  // Same reference the deposit scanner uses (grant output is vout 0), so it is never double-counted.
  await db.from("credit_ledger").insert({
    user_id: userId, kind: "grant", txc: s.free_txc, amount_txc: s.free_txc, usd_rate: s.txc_usd_rate,
    reference: `txc:${txid}:0`, notes: "Welcome TXC",
  });
}

/** On-chain balance of any TXC address, in TXC (confirmed + unconfirmed). */
export async function addressBalance(address: string): Promise<number | null> {
  try {
    const res = await fetch(`${esplora()}/address/${address}`);
    if (!res.ok) return null;
    const j = (await res.json()) as {
      chain_stats: { funded_txo_sum: number; spent_txo_sum: number };
      mempool_stats: { funded_txo_sum: number; spent_txo_sum: number };
    };
    const sats =
      j.chain_stats.funded_txo_sum - j.chain_stats.spent_txo_sum +
      (j.mempool_stats.funded_txo_sum - j.mempool_stats.spent_txo_sum);
    return sats / 1e8;
  } catch {
    return null;
  }
}

/** On-chain balance minus AI charges not yet collected on-chain — what the user can really still spend. */
export async function availableBalance(userId: string): Promise<number> {
  const db = await admin();
  const [onChain, { data: pending }] = await Promise.all([
    getBalance(userId),
    db.from("credit_ledger").select("txc").eq("user_id", userId).eq("kind", "charge").is("reference", null),
  ]);
  return onChain + unsettledTotal(pending ?? []);
}

/** Real spendable balance = the on-chain balance of the user's deposit address. */
export async function getBalance(userId: string): Promise<number> {
  const db = await admin();
  const { data: w } = await db.from("txc_wallets").select("address").eq("user_id", userId).maybeSingle();
  if (!w) return 0;
  return (await addressBalance(w.address)) ?? 0;
}

type EsploraTx = {
  txid: string;
  status: { confirmed: boolean; block_time?: number };
  vout: Array<{ value: number; scriptpubkey_address?: string }>;
};

/** Credit confirmed deposits to every user wallet. Idempotent by txid:vout.
 * Skips transactions the app itself sent (settlements to the treasury), so the
 * change they return to the wallet isn't counted as a new deposit. */
export async function scanDeposits(): Promise<{ scanned: number; credited: number }> {
  if (!seedConfigured()) return { scanned: 0, credited: 0 };
  const db = await admin();
  const { data: wallets } = await db.from("txc_wallets").select("user_id, address");
  if (!wallets?.length) return { scanned: 0, credited: 0 };
  const s = await getSettings();
  // Settlement payments are recorded as reference `settle:<txid>:<row>` — never credit them again.
  // Photo-stamp fee top-ups (`chain:<txid>`) also return change to the wallet — skip them too.
  const { data: settleRefs } = await db.from("credit_ledger").select("reference").like("reference", "settle:%");
  const settleTxids = new Set((settleRefs ?? []).map((r) => (r.reference ?? "").split(":")[1] ?? ""));
  let credited = 0;
  for (const w of wallets) {
    let txs: EsploraTx[];
    try {
      const res = await fetch(`${esplora()}/address/${w.address}/txs`);
      if (!res.ok) continue;
      txs = (await res.json()) as EsploraTx[];
    } catch {
      continue;
    }
    for (const tx of txs) {
      if (!tx.status.confirmed) continue;
      if (settleTxids.has(tx.txid)) continue;
      for (const [vout, o] of tx.vout.entries()) {
        if (o.scriptpubkey_address !== w.address || o.value <= 0) continue;
        const reference = `txc:${tx.txid}:${vout}`;
        const amountTxc = o.value / 1e8;
        const { error } = await db.from("credit_ledger").insert({
          user_id: w.user_id, kind: "deposit", txc: amountTxc, amount_txc: amountTxc, usd_rate: s.txc_usd_rate, reference,
          notes: `TXC deposit ${tx.txid}`,
        });
        if (error) continue; // duplicate reference = already credited
        credited++;
      }
    }
  }
  return { scanned: wallets.length, credited };
}

// ---------- Sweeping to treasury via the TXC node ----------
async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const url = process.env["TXC_RPC_URL"] ?? process.env["TXC_RPC_ADDRESS"];
  const user = process.env["TXC_RPC_USER"];
  const pass = process.env["TXC_RPC_PASS"] ?? process.env["TXC_RPC_PASSWORD"];
  if (!url || !user || !pass) throw new Error("TXC RPC is not configured");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${btoa(`${user}:${pass}`)}` },
    body: JSON.stringify({ jsonrpc: "1.0", id: "castlekeeper", method, params }),
  });
  const json = (await res.json().catch(() => null)) as { result: T; error: { message: string } | null } | null;
  if (!json) throw new Error(`TXC RPC ${method} failed [${res.status}]`);
  if (json.error) throw new Error(`TXC RPC ${method}: ${json.error.message}`);
  return json.result;
}

type Utxo = { txid: string; vout: number; value: number; status: { confirmed: boolean } };

/** Move every confirmed coin in user wallets to TXC_TREASURY_ADDRESS in one transaction. */
export async function sweepToTreasury(): Promise<{ txid: string | null; amountTxc: number; inputs: number }> {
  const treasury = process.env["TXC_TREASURY_ADDRESS"];
  if (!treasury) throw new Error("TXC_TREASURY_ADDRESS is not configured");
  const db = await admin();
  const { data: wallets } = await db.from("txc_wallets").select("address, derivation_index");
  const inputs: Array<{ txid: string; vout: number }> = [];
  const keys = new Set<string>();
  let totalSats = 0;
  for (const w of wallets ?? []) {
    const res = await fetch(`${esplora()}/address/${w.address}/utxo`);
    if (!res.ok) continue;
    const utxos = ((await res.json()) as Utxo[]).filter((u) => u.status.confirmed);
    if (!utxos.length) continue;
    keys.add(deriveWif(w.derivation_index));
    for (const u of utxos) {
      inputs.push({ txid: u.txid, vout: u.vout });
      totalSats += u.value;
    }
  }
  if (!inputs.length) return { txid: null, amountTxc: 0, inputs: 0 };
  const feeSats = 20_000 + inputs.length * 15_000;
  const sendSats = totalSats - feeSats;
  if (sendSats <= 0) throw new Error("Balance too small to cover the network fee");
  const amountTxc = sendSats / 1e8;
  try {
    const raw = await rpc<string>("createrawtransaction", [inputs, { [treasury]: Number(amountTxc.toFixed(8)) }]);
    const signed = await rpc<{ hex: string; complete: boolean }>("signrawtransactionwithkey", [raw, [...keys]]);
    if (!signed.complete) throw new Error("Signing incomplete");
    const txid = await rpc<string>("sendrawtransaction", [signed.hex]);
    await db.from("txc_sweeps").insert({ txid, amount_txc: amountTxc, inputs: inputs.length });
    return { txid, amountTxc, inputs: inputs.length };
  } catch (e) {
    await db.from("txc_sweeps").insert({ amount_txc: amountTxc, inputs: inputs.length, error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}

/** Where fees go: TXC_TREASURY_ADDRESS, else the seed's base address (index 0). */
export function treasuryAddress(): string {
  return process.env["TXC_TREASURY_ADDRESS"] || deriveAddress(0);
}

/**
 * Move every unsettled AI charge on-chain: one transaction per user wallet,
 * paying the summed charges to the treasury with change back to the user.
 * Settled rows get reference `settle:<txid>:<row id>` (txid also in notes).
 */
export async function settleCharges(): Promise<{ settled: number; txids: string[]; errors: string[] }> {
  const out = { settled: 0, txids: [] as string[], errors: [] as string[] };
  if (!seedConfigured()) return out;
  const db = await admin();
  const treasury = treasuryAddress();
  const { data: rows } = await db.from("credit_ledger").select("id, user_id, txc").eq("kind", "charge").is("reference", null);
  const byUser = new Map<string, { ids: string[]; txc: number }>();
  for (const r of rows ?? []) {
    const u = byUser.get(r.user_id) ?? { ids: [], txc: 0 };
    u.ids.push(r.id);
    u.txc += -Number(r.txc);
    byUser.set(r.user_id, u);
  }
  for (const [userId, c] of byUser) {
    try {
      const { data: w } = await db.from("txc_wallets").select("address, derivation_index").eq("user_id", userId).maybeSingle();
      if (!w || w.address === treasury) continue; // no wallet, or the wallet is the treasury itself
      const chargeSats = Math.round(c.txc * 1e8);
      if (chargeSats < 10_000) continue; // wait until charges add up past dust
      const res = await fetch(`${esplora()}/address/${w.address}/utxo`);
      if (!res.ok) throw new Error(`utxo lookup failed [${res.status}]`);
      const utxos = (await res.json()) as Utxo[];
      if (!utxos.length) continue;
      const total = utxos.reduce((a, u) => a + u.value, 0);
      const feeSats = 20_000 + utxos.length * 15_000;
      const changeSats = total - chargeSats - feeSats;
      if (changeSats < 0) throw new Error("Not enough TXC to cover charges + network fee");
      const outputs: Record<string, number> = { [treasury]: Number((chargeSats / 1e8).toFixed(8)) };
      if (changeSats >= 10_000) outputs[w.address] = Number((changeSats / 1e8).toFixed(8));
      const raw = await rpc<string>("createrawtransaction", [utxos.map((u) => ({ txid: u.txid, vout: u.vout })), outputs]);
      const signed = await rpc<{ hex: string; complete: boolean }>("signrawtransactionwithkey", [raw, [deriveWif(w.derivation_index)]]);
      if (!signed.complete) throw new Error("Signing incomplete");
      const txid = await rpc<string>("sendrawtransaction", [signed.hex]);
      out.txids.push(txid);
      for (const id of c.ids) {
        await db.from("credit_ledger").update({ reference: `settle:${txid}:${id}`, notes: txid }).eq("id", id);
        out.settled++;
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("settleCharges", userId, msg);
      out.errors.push(msg);
    }
  }
  return out;
}

/** Recent transactions paying an address (confirmed or in mempool). */
export async function incomingPayments(address: string): Promise<Array<{ txid: string; txc: number; confirmed: boolean; blockTime: number | null }>> {
  try {
    const res = await fetch(`${esplora()}/address/${address}/txs`);
    if (!res.ok) return [];
    const txs = (await res.json()) as EsploraTx[];
    return txs.map((t) => ({
      txid: t.txid,
      txc: t.vout.filter((o) => o.scriptpubkey_address === address).reduce((a, o) => a + o.value, 0) / 1e8,
      confirmed: Boolean(t.status?.confirmed),
      blockTime: t.status?.block_time ?? null,
    })).filter((p) => p.txc > 0);
  } catch {
    return [];
  }
}

export function isValidTxcAddress(addr: string): boolean {
  try {
    const p = b58.decode(addr);
    return p.length === 21 && p[0] === PUBKEY_HASH;
  } catch {
    return false;
  }
}


// ---------- Castle Keeper charging ----------
export const OUT_OF_CREDITS =
  "I'm afraid the castle coffers are empty, and the steward extends credit only to the first dollar. Top up your TXC on the Wallet page and he'll resume his duties.";

export async function isAdmin(userId: string) {
  const db = await admin();
  const { data } = await db.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  return Boolean(data);
}

/** True only when a valid recovery phrase is set, so a bad secret never blocks the AI. */
export function seedConfigured() {
  try { account(); return true; } catch { return false; }
}

/** Throws OUT_OF_CREDITS when the member's wallet is more than $1 below zero. Off until the seed is set; admins never blocked. */
export async function assertCanUseAi(userId: string) {
  if (!seedConfigured()) return;
  if (await isAdmin(userId)) return;
  await ensureWallet(userId).catch(() => null);
  const { usd: rate } = await getLiveTxcPrice();
  if (!canUseAi(await availableBalance(userId), rate)) throw new Error(OUT_OF_CREDITS);
}

/** Member's plan tier from their newest subscription row (either environment). */
export async function memberTier(userId: string): Promise<PlanTier> {
  const db = await admin();
  const { data } = await db.from("subscriptions").select("status, current_period_end, price_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(5);
  const tiers = (data ?? []).map((s) => planTier(s));
  return tiers.includes("yearly") ? "yearly" : tiers.includes("monthly") ? "monthly" : "free";
}

/** Record an AI charge (USD estimate x markup, in TXC at the live rate). Never throws. */
export async function chargeAi(userId: string, feature: string, homeId: string | null, inputTokens: number, outputTokens: number) {
  try {
    if (!seedConfigured()) return;
    if (await isAdmin(userId)) return;
    const cost = aiCostUsd(inputTokens, outputTokens) * USAGE_RATE[await memberTier(userId)];
    if (cost <= 0) return;
    const s = await getSettings();
    const { usd: rate } = await getLiveTxcPrice();
    const db = await admin();
    await db.from("credit_ledger").insert({ user_id: userId, kind: "charge", txc: -usdToTxc(cost, rate, s.markup), usd: cost * s.markup, usd_rate: rate, home_id: homeId, feature });
  } catch (e) {
    console.error("chargeAi failed", e);
  }
}

/** Monthly per-home plan: one charge per home per calendar month (a unique index makes it idempotent). */
export async function chargeHomePlans(now = new Date()): Promise<{ charged: number }> {
  if (!seedConfigured()) return { charged: 0 };
  const s = await getSettings();
  if (!(s.home_month_usd > 0)) return { charged: 0 };
  const { usd: rate } = await getLiveTxcPrice();
  const period = planPeriod(now);
  const db = await admin();
  const { data: homes } = await db.from("homes").select("id, user_id, address");
  let charged = 0;
  for (const h of homes ?? []) {
    if (await isAdmin(h.user_id)) continue;
    const { error } = await db.from("credit_ledger").insert({
      user_id: h.user_id, kind: "charge", txc: -usdToTxc(s.home_month_usd, rate), usd: s.home_month_usd, usd_rate: rate,
      home_id: h.id, feature: "home_plan", period, notes: `Monthly plan ${period}: ${h.address}`,
    });
    if (!error) charged++;
  }
  return { charged };
}
// ---------- Card purchases: filled from the treasury (seed index 0) ----------
export const CARD_PACKS: Record<string, number> = { usage_10: 10, usage_25: 25, usage_50: 50 };

/** Record a paid card order, lock the price, and send the amount from the treasury. Idempotent per transaction. */
export async function recordCardPurchase(p: { userId: string; transactionId: string; priceId: string; environment: string }) {
  const usd = CARD_PACKS[p.priceId];
  if (!usd) throw new Error(`Unknown pack ${p.priceId}`);
  const db = await admin();
  const { data: existing } = await db.from("card_purchases").select("id").eq("payment_transaction_id", p.transactionId).maybeSingle();
  if (existing) return;
  const { usd: rate } = await getLiveTxcPrice();
  const txc = Number((usd / rate).toFixed(8));
  const { data: row, error } = await db.from("card_purchases").insert({
    user_id: p.userId, payment_transaction_id: p.transactionId, price_id: p.priceId, usd, locked_rate: rate, txc, environment: p.environment,
  }).select("id").single();
  if (error) return; // duplicate delivery race
  // Test-mode (preview) checkouts are free test cards — never send real coins for them.
  if (p.environment !== "live") {
    await db.from("card_purchases").update({ status: "test_only" }).eq("id", row.id);
    return;
  }
  await payoutPurchase(row.id);
}

async function payoutPurchase(id: string) {
  const db = await admin();
  const { data: pur } = await db.from("card_purchases").select("*").eq("id", id).maybeSingle();
  if (!pur || pur.status === "paid_out" || pur.environment !== "live") return;
  try {
    const w = await ensureWallet(pur.user_id);
    const from = treasuryAddress();
    if (w.address === from) throw new Error("Buyer wallet is the treasury");
    const res = await fetch(`${esplora()}/address/${from}/utxo`);
    if (!res.ok) throw new Error(`treasury utxo lookup failed [${res.status}]`);
    const utxos = (await res.json()) as Utxo[];
    const sendSats = Math.round(Number(pur.txc) * 1e8);
    const total = utxos.reduce((a, u) => a + u.value, 0);
    const feeSats = 20_000 + utxos.length * 15_000;
    const changeSats = total - sendSats - feeSats;
    if (changeSats < 0) throw new Error("Treasury balance too low for this purchase");
    const outputs: Record<string, number> = { [w.address]: Number((sendSats / 1e8).toFixed(8)) };
    if (changeSats >= 10_000) outputs[from] = Number((changeSats / 1e8).toFixed(8));
    const raw = await rpc<string>("createrawtransaction", [utxos.map((u) => ({ txid: u.txid, vout: u.vout })), outputs]);
    const signed = await rpc<{ hex: string; complete: boolean }>("signrawtransactionwithkey", [raw, [deriveWif(0)]]);
    if (!signed.complete) throw new Error("Signing incomplete");
    const txid = await rpc<string>("sendrawtransaction", [signed.hex]);
    await db.from("card_purchases").update({ status: "paid_out", payout_txid: txid, error: null, paid_out_at: new Date().toISOString() }).eq("id", id);
    // Same reference the deposit scanner uses (buyer output is vout 0), so it is never double-counted.
    await db.from("credit_ledger").insert({
      user_id: pur.user_id, kind: "purchase", txc: Number(pur.txc), amount_txc: Number(pur.txc), usd_rate: Number(pur.locked_rate),
      reference: `txc:${txid}:0`, notes: `Card top-up $${pur.usd}`,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("card payout", id, msg);
    await db.from("card_purchases").update({ status: "payout_failed", error: msg }).eq("id", id);
  }
}

/** Retry payouts that failed (e.g. treasury was empty or the node was down). Runs every 5 minutes. */
export async function retryCardPayouts(): Promise<{ attempted: number }> {
  const db = await admin();
  const { data } = await db.from("card_purchases").select("id").in("status", ["pending", "payout_failed"]).limit(20);
  for (const r of data ?? []) await payoutPurchase(r.id);
  return { attempted: data?.length ?? 0 };
}

/** One-time storage fee for an uploaded proof file. Idempotent per file. Never throws. */
export async function chargeStorage(userId: string, mediaId: string, homeId: string | null, bytes: number) {
  try {
    if (!seedConfigured()) return;
    if (await isAdmin(userId)) return;
    const { storageCostUsd } = await import("@/lib/billing-rules");
    const cost = storageCostUsd(bytes) * USAGE_RATE[await memberTier(userId)];
    if (cost <= 0) return;
    const { usd: rate } = await getLiveTxcPrice();
    const db = await admin();
    await db.from("credit_ledger").insert({ user_id: userId, kind: "charge", txc: -usdToTxc(cost, rate), usd: cost, usd_rate: rate, home_id: homeId, feature: "storage", notes: `media:${mediaId}` });
  } catch (e) {
    console.error("chargeStorage failed", e);
  }
}

/** Telegram is for members (or admins). */
export async function canUseTelegram(userId: string) {
  const { tierHasTelegram } = await import("@/lib/billing-rules");
  return (await isAdmin(userId)) || tierHasTelegram(await memberTier(userId));
}

// ---------- Membership paid from the TXC balance (monthly or yearly) ----------
async function chargeMembership(userId: string, subId: string, periodStart: Date, plan: "monthly" | "yearly") {
  const { usd: rate } = await getLiveTxcPrice();
  const { membershipTxc, MEMBERSHIP_USD } = await import("@/lib/billing-rules");
  const db = await admin();
  const { error } = await db.from("credit_ledger").insert({
    user_id: userId, kind: "charge", txc: -membershipTxc(rate, plan), usd: MEMBERSHIP_USD[plan], usd_rate: rate,
    feature: "membership", period: periodStart.toISOString().slice(0, 10), notes: `${plan === "yearly" ? "Yearly" : "Monthly"} membership ${subId} from ${periodStart.toISOString().slice(0, 10)}`,
  });
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message);
}

export async function startTxcMembership(userId: string, plan: "monthly" | "yearly" = "monthly") {
  if (!seedConfigured()) throw new Error("Credits aren't switched on yet.");
  if ((await memberTier(userId)) !== "free") throw new Error("You're already a member.");
  const { canAffordMembership, nextPeriodEnd } = await import("@/lib/billing-rules");
  const { usd: rate } = await getLiveTxcPrice();
  if (!canAffordMembership(await availableBalance(userId), rate, plan)) throw new Error("NEED_CREDITS");
  const db = await admin();
  const now = new Date();
  const id = crypto.randomUUID();
  const { error } = await db.from("subscriptions").insert({
    id, user_id: userId, stripe_subscription_id: `txc:${id}`, stripe_customer_id: "txc", product_id: `member_${plan}`, price_id: `member_${plan}`,
    status: "active", current_period_start: now.toISOString(), current_period_end: nextPeriodEnd(now, plan).toISOString(), environment: "txc",
  });
  if (error) throw new Error(error.message);
  await chargeMembership(userId, id, now, plan);
}

export async function setTxcMembershipCancelled(userId: string, cancel: boolean) {
  const db = await admin();
  await db.from("subscriptions").update({ cancel_at_period_end: cancel, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("environment", "txc").eq("status", "active");
}

/** Runs with the billing poll: renew due TXC memberships, or let them lapse when the balance is short. */
export async function renewTxcMemberships(now = new Date()) {
  if (!seedConfigured()) return { renewed: 0, lapsed: 0 };
  const { txcRenewalDue, canAffordMembership, nextPeriodEnd } = await import("@/lib/billing-rules");
  const db = await admin();
  const { data: subs } = await db.from("subscriptions").select("*").eq("environment", "txc").eq("status", "active");
  const { usd: rate } = await getLiveTxcPrice();
  let renewed = 0, lapsed = 0;
  for (const s of subs ?? []) {
    const end = s.current_period_end ? new Date(s.current_period_end) : null;
    if (end && end <= now && s.cancel_at_period_end) { await db.from("subscriptions").update({ status: "canceled" }).eq("id", s.id); lapsed++; continue; }
    if (!txcRenewalDue(s, now.getTime()) || !end) continue;
    const plan = s.price_id === "member_yearly" ? "yearly" as const : "monthly" as const;
    if (!canAffordMembership(await availableBalance(s.user_id), rate, plan)) { await db.from("subscriptions").update({ status: "canceled", updated_at: now.toISOString() }).eq("id", s.id); lapsed++; continue; }
    await chargeMembership(s.user_id, s.id, end, plan);
    await db.from("subscriptions").update({ current_period_start: end.toISOString(), current_period_end: nextPeriodEnd(end, plan).toISOString(), updated_at: now.toISOString() }).eq("id", s.id);
    renewed++;
  }
  return { renewed, lapsed };
}
