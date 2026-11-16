import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Suspense, useState } from "react";
import { RefreshCw, Search, Users, House, Wallet, Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { getAdminOverview, getAdminMember } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const overviewOptions = (search = "", page = 1, tier: "all" | "free" | "monthly" | "yearly" = "all") => queryOptions({ queryKey: ["admin-overview", search, page, tier], queryFn: () => getAdminOverview({ data: { search,page,tier } }), staleTime: 30000, retry: false });
export const Route = createFileRoute("/_authenticated/admin/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Admin overview — Castle Keeper" }, { name: "description", content: "Castle Keeper administrator member, property, membership and credit overview." }, { property: "og:title", content: "Admin overview — Castle Keeper" }, { property: "og:description", content: "Private administrator overview of members, homes and credits." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewOptions()),
  errorComponent: ({ error, reset }) => <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">Admin overview</h1><p className="my-5 text-destructive">{error instanceof Error ? error.message : "Admin records could not be loaded."}</p><Button variant="outline" onClick={reset}>Try again</Button></main>,
  component: AdminPage,
});
const money = (n: number) => n.toLocaleString("en-US",{style:"currency",currency:"USD"});
const date = (s: string | null) => s ? new Date(s).toLocaleDateString() : "—";
type Member = Awaited<ReturnType<typeof getAdminOverview>>["members"][number];

function AdminPage() {
  const [search,setSearch] = useState("");
  const [draft,setDraft] = useState("");
  const [page,setPage] = useState(1);
  const [tier,setTier] = useState<"all" | "free" | "monthly" | "yearly">("all");
  const [member,setMember] = useState<Member | null>(null);
  return <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-muted-foreground">Castle Keeper · Administration</p><h1 className="mt-1 text-3xl font-bold">Your kingdom at a glance</h1></div><Button variant="outline" asChild><Link to="/admin/billing"><Wallet className="mr-2 size-4"/>Treasury & billing</Link></Button></header>
    <form className="flex flex-wrap gap-3" onSubmit={e => { e.preventDefault(); setSearch(draft);setPage(1); }}><div className="relative min-w-0 flex-1 basis-64"><Search className="absolute left-3 top-3 size-4 text-muted-foreground"/><Input className="pl-9" aria-label="Search members" placeholder="Name, email, member ID or wallet" value={draft} onChange={e=>setDraft(e.target.value)}/></div><Button type="submit">Search</Button><Select value={tier} onValueChange={v=>{if(v==="all"||v==="free"||v==="monthly"||v==="yearly"){setTier(v);setPage(1);}}}><SelectTrigger className="w-40" aria-label="Filter by plan"><SelectValue/></SelectTrigger><SelectContent>{["all","free","monthly","yearly"].map(v=><SelectItem key={v} value={v}>{v === "all" ? "All plans" : v.charAt(0).toUpperCase()+v.slice(1)}</SelectItem>)}</SelectContent></Select></form>
    <Suspense fallback={<p className="py-12 text-muted-foreground">Checking members, homes and current wallet balances…</p>}><Overview search={search} page={page} tier={tier} setPage={setPage} select={setMember}/></Suspense>
    <Dialog open={Boolean(member)} onOpenChange={open=>{if(!open)setMember(null);}}><DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto"><DialogTitle>{member?.name || member?.email || "Member details"}</DialogTitle><DialogDescription className="break-all">{member?.id}</DialogDescription>{member && <MemberDetails member={member}/>}</DialogContent></Dialog>
  </main>;
}

function Overview({search,page,tier,setPage,select}:{search:string;page:number;tier:"all"|"free"|"monthly"|"yearly";setPage:(n:number)=>void;select:(u:Member)=>void}) {
  const { data,refetch,isFetching } = useSuspenseQuery(overviewOptions(search,page,tier));
  const t = data.totals;
  return <>
    <section className="grid grid-cols-2 gap-x-8 gap-y-6 border-y py-6 lg:grid-cols-4">{[{label:"Members",value:t.members,Icon:Users},{label:"Homes",value:t.homes,Icon:House},{label:"Wallets",value:t.wallets,Icon:Wallet},{label:"Active · 30 days",value:t.active30,Icon:Activity}].map(({label,value,Icon})=><div key={label}><div className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4"/>{label}</div><p className="mt-2 text-3xl font-semibold">{value.toLocaleString()}</p></div>)}</section>
    <section className="grid gap-5 sm:grid-cols-3"><div><h2 className="font-semibold">Memberships</h2><p className="mt-2 text-sm">{t.free} Free · {t.monthly} Monthly · {t.yearly} Yearly</p></div><div><h2 className="font-semibold">Live credit packs delivered</h2><p className="mt-2 text-xl">{money(t.deliveredUsd)}</p><p className="text-xs text-muted-foreground">Awaiting TXC payout: {money(t.awaitingUsd)}</p></div><div><h2 className="font-semibold">Recorded charges</h2><p className="mt-2 text-xl">{money(t.chargedUsd)}</p><p className="text-xs text-muted-foreground">Usage and memberships, not additional card revenue</p></div></section>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Members ({data.matched})</h2><p className="mt-1 text-xs text-muted-foreground">{t.emailEnabled} email schedules · {t.telegramLinked} Telegram connections · Checked {new Date(data.checkedAt).toLocaleTimeString()}</p></div><Button size="sm" variant="outline" disabled={isFetching} onClick={()=>refetch()}><RefreshCw className="mr-2 size-4"/>Refresh</Button></div>
    <p className="text-xs text-muted-foreground">Active = a maintenance record or a billed action in the last 30 days. Balances are checked on-chain; unavailable checks are not shown as zero. Test card purchases are excluded from totals.</p>
    <div className="overflow-x-auto"><table className="w-full min-w-[920px] text-left text-sm"><thead className="border-b text-muted-foreground"><tr>{["Member","Homes","Plan / renewal","Available TXC","Spent TXC","Live packs","Notifications",""].map((h,i)=><th className="px-3 py-3 font-medium" key={i}>{h}</th>)}</tr></thead><tbody className="divide-y">{data.members.map(u=><tr key={u.id}><td className="max-w-64 px-3 py-4"><p className="break-all font-medium">{u.name || u.email || "Unnamed member"}</p>{u.name && <p className="break-all text-xs text-muted-foreground">{u.email}</p>}<p className="text-xs text-muted-foreground">Joined {date(u.joinedAt)}{u.active ? " · Active" : ""}</p></td><td className="px-3">{u.homes}</td><td className="px-3"><span className="capitalize">{u.tier}</span><p className="text-xs text-muted-foreground">{date(u.renewal)}{u.cancelling ? " · Ends" : ""}</p></td><td className={`px-3 tabular-nums ${u.available !== null && u.available < data.lowBalanceTxc ? "text-destructive" : ""}`}>{u.available === null ? u.address ? "Unavailable" : "No wallet" : u.available.toFixed(4)}</td><td className="px-3 tabular-nums">{u.spentTxc.toFixed(4)}</td><td className="px-3">{money(u.purchasedUsd)}</td><td className="px-3 text-xs"><p>Email: {u.emailFrequency}</p><p>Telegram: {u.telegramLinked ? u.telegramChat ? "Chat on" : "Linked, chat off" : "Not linked"}</p></td><td className="px-3"><Button size="sm" variant="outline" onClick={()=>select(u)} aria-label={`View ${u.email || u.id}`}>View</Button></td></tr>)}</tbody></table>{data.members.length===0 && <p className="py-10 text-center text-muted-foreground">No matching members.</p>}</div>
    <div className="flex items-center justify-end gap-3"><Button size="icon" variant="outline" aria-label="Previous page" disabled={data.page<=1} onClick={()=>setPage(data.page-1)}><ChevronLeft className="size-4"/></Button><span className="text-sm">Page {data.page} of {data.pages}</span><Button size="icon" variant="outline" aria-label="Next page" disabled={data.page>=data.pages} onClick={()=>setPage(data.page+1)}><ChevronRight className="size-4"/></Button></div>
  </>;
}

function MemberDetails({member:u}:{member:Member}) {
  const get = useServerFn(getAdminMember);
  const {data,error} = useQuery({queryKey:["admin-member",u.id],queryFn:()=>get({data:{userId:u.id}}),retry:false});
  if(error)return <p className="text-destructive">{error.message}</p>;
  if(!data)return <p>Loading account details…</p>;
  return <div className="space-y-6 text-sm">
    <dl className="grid gap-3 sm:grid-cols-2"><div><dt className="text-muted-foreground">Plan</dt><dd className="capitalize">{u.tier} · {u.cancelling ? "Ends" : "Renewal"}: {date(u.renewal)}</dd></div><div><dt className="text-muted-foreground">Last sign-in</dt><dd>{date(u.lastSignIn)}</dd></div><div className="sm:col-span-2"><dt className="text-muted-foreground">Deposit address</dt><dd className="break-all font-mono">{u.address ?? "No wallet"}</dd></div><div><dt className="text-muted-foreground">On-chain / available TXC</dt><dd>{u.onChain?.toFixed(4) ?? "Unavailable"} / {u.available?.toFixed(4) ?? "Unavailable"}</dd></div></dl>
    <section><h3 className="mb-2 font-semibold">Owned homes ({data.homes.length})</h3>{data.homes.length ? <ul className="divide-y">{data.homes.map(h=><li className="py-2" key={h.id}>{h.address}<span className="ml-2 text-xs text-muted-foreground">{h.occupancy === "rent" ? "Renting" : "Owner"}</span></li>)}</ul> : <p className="text-muted-foreground">No owned homes.</p>}</section>
    <section><h3 className="mb-2 font-semibold">Notification preferences</h3><p>Email: {data.email ? `${data.email.frequency} · ${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][data.email.weekday]} · ${data.email.hour}:00 · ${data.email.timezone}` : "Not configured"}</p><p>Last digest: {date(data.email?.last_sent_at ?? null)}</p><p>Telegram: {data.telegram ? `Linked${data.telegram.username ? ` (@${data.telegram.username})` : ""} · chat ${data.telegram.chat_enabled ? "on" : "off"}` : "Not linked"}</p>{data.telegram && <p className="text-muted-foreground">Due: {data.telegram.notify_due ? "on" : "off"} · Overdue: {data.telegram.notify_overdue ? "on" : "off"} · Low balance: {data.telegram.notify_low_balance ? "on" : "off"}</p>}</section>
    <section><h3 className="mb-2 font-semibold">Card purchases · latest 50</h3>{data.purchases.length ? <ul className="divide-y">{data.purchases.map(p=><li key={p.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{date(p.created_at)} · {money(Number(p.usd))} · {Number(p.txc).toFixed(4)} TXC</span><span className="text-muted-foreground">{p.environment} · {p.status}</span></li>)}</ul> : <p className="text-muted-foreground">No card purchases.</p>}</section>
    <section><h3 className="mb-2 font-semibold">Credit history · latest 50</h3>{data.ledger.length ? <ul className="divide-y">{data.ledger.map(r=><li className="py-2" key={r.id}><div className="flex flex-wrap justify-between gap-2"><span>{date(r.created_at)} · {r.feature || r.kind}</span><span className="tabular-nums">{Number(r.txc).toFixed(4)} TXC{r.usd!==null ? ` · ${money(Number(r.usd))}` : ""}</span></div>{r.notes && <p className="break-words text-xs text-muted-foreground">{r.notes}</p>}</li>)}</ul> : <p className="text-muted-foreground">No recorded credit activity.</p>}</section>
  </div>;
}