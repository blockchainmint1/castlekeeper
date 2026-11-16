<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Castle Keeper rules
- Household access uses owner-managed home_members and single-use invites; members read all home paperwork and append their own proof, while task assignment/completion uses guarded RPCs. Ownership changes clear household access; owner-only server actions must explicitly check user_id now that homes SELECT includes members.
- Provider relationships are permanent Contracts & providers cabinet filings with optional attachments and contact/term details in notes; they inherit cabinet privacy and never schedule work or renewal alerts automatically.
- Property limits are enforced by a serialized homes insert/owner-change trigger; my_property_allowance exposes only the caller's quota and is checked before AI surveys and transfer claims, so direct writes cannot bypass plan allowances and existing homes survive downgrades.
- File cabinet documents reuse append-only log_entries/log_media with a Document title prefix; exclude these entries from public warranty shares and the proof-log view, so general household paperwork stays private while following the home on sale.
- Service records reuse append-only log_entries/log_media with a Service title prefix and system/status/invoice details in notes; PDF receipts render as signed file links, and service logging never automatically completes recurring tasks.
- LogDialog uses explicit done/skip/note/media modes; only done updates last_done/next_due, while other actions append clearly prefixed records without satisfying maintenance obligations, preventing skipped or supporting evidence from falsely improving compliance.
- CustomizeHome saves optional property features and details through the existing owner-scoped browser home_items client; rebuilding uses the existing plan function explicitly, so saving alone never rewrites the maintenance schedule or proof log.
- Maintenance plan display groups tasks by exact saved recurrence with the pure plan-sections helper and a separate MaintenancePlan view; professional advice remains on each task and grouping never alters due dates or records. Current recurrence storage/scheduling supports whole months only, so never relabel monthly work as daily or weekly.
- Maintenance proof (log_entries, log_media, storage objects) is append-only: no update/delete grants or policies, so records stay trustworthy for warranty companies.
- AI calls live in src/lib/ai.server.ts and are only invoked from requireSupabaseAuth server functions in src/lib/home.functions.ts; the address lookup is a two-step web-search research call then strict json_schema structuring.
- Schedule/compliance rules are pure functions in src/lib/schedule.ts with tests in src/test/schedule.test.ts.
- Files are SHA-256 fingerprinted (src/lib/fingerprint.ts) to match File Fingerprint's hashing so records can later be anchored there.
- Member pages live under the client-only `_authenticated` layout (ssr: false) because the session is in browser storage.
- honest.money (HME) SSO reuses File Fingerprint's handshake: HMAC-SHA256 ticket verified in src/lib/honest-sso.functions.ts with HME_ECOSYSTEM + HME_SITE_CODE, single-use nonces in sso_nonces, permanent member id in hme_links (service-role only), so one HME account works across the ecosystem.
- The AI helper keeps one saved conversation per home in helper_messages (owner-only RLS, clearable) and replays the last 20 turns plus a "castle file" (facts, equipment label details, recent log) each call, because the Responses call is stateless.
- Helper/label photos upload to the owner's folder in maintenance-media and are read server-side (path must start with the caller's id) and sent as data URLs, so the bucket stays private.
- TXC billing is ported from Passage (src/lib/txc-wallet.server.ts, pure rules in src/lib/billing-rules.ts): Castle Keeper has its OWN SEED secret (m/44'/696969'/0'/0/<n>, index 0 = treasury, members from 1); spendable = on-chain balance minus unsettled charges; AI calls charge via the Bill option in ai.server.ts and are gated by assertCanUseAi; monthly per-home plan charges are unique per (home, month); a managed cron hits /api/public/billing/poll every 15 min. Why: same model as Passage/File Fingerprint, without address collisions between apps.
- Renter mode: homes.occupancy ('own'|'rent'); analyzeLease reads the uploaded lease (PDF via input_file, private bucket, caller-prefixed path) into homes.lease and inserts recurring tenant duties as tasks with lease_required + lease_clause; buildPlan never deletes lease tasks. Why: lease duties come from the document, not the AI's guesswork.
- File Fingerprint sealing uses FF's partner API (src/lib/ff-partner.server.ts, signing in src/lib/ff-sign.ts) with Castle Keeper's own FILE_FINGERPRINT_PARTNER_KEY, never HME_ECOSYSTEM; seal status lives in ff_seals (server-written, owner-read) so log_media stays append-only, and chain names use publicHomeName (no street address) because they're public forever.
- Telegram (@castlekeeper_notify_bot via connector gateway): chats link through one-time 15-min codes in telegram_link_codes (t.me ?start=code); webhook /api/public/telegram/webhook is verified by a secret derived from TELEGRAM_API_KEY and dedupes by update_id; Telegram reuses runHelper (src/lib/helper.server.ts) so the app and bot share one conversation, always scoped to the linked user's own homes; daily cron /api/public/telegram/remind dedupes via telegram_notices. Why: one Keeper, one memory, no duplicate reminders.
- Share links (home_shares) and sale hand-overs (home_transfers) are created/changed only by server functions in src/lib/share.functions.ts; the public /share/$token page reads via service role only for live tokens and signs media URLs for 1 hour. On transfer, homes/tasks/home_items move to the buyer while log_entries/log_media stay untouched (append-only) and become readable through home-owner SELECT policies; seller's AI chat, lease and lease tasks are removed. Why: proof survives a sale without rewriting records.

- Warranty details use private Warranties cabinet filings with optional files and coverage notes; filing never schedules work or alerts.
