import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Copy, Download, Lock, MessageSquare, Plus, Power, Sparkles, TrendingUp, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { FirstVisitTutorial } from "@/components/FirstVisitTutorial";
import { PricingCards } from "@/components/PricingCards";
import { UpgradeModal } from "@/components/UpgradeModal";
import { ChatInbox, ShareShopCard } from "@/components/ChatInbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { generateCustomerReply } from "@/lib/ai-reply.functions";
import { BUSINESS_TYPES, getBusinessType } from "@/lib/business-types";
import { checkFreeLimit, formatRand, getEffectiveTier, getPlan, profitStory, trialDaysLeft, type PlanTier } from "@/lib/plans";
import { cn } from "@/lib/utils";
import type { Tables } from "@/integrations/supabase/types";


export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — busiAI" },
      { name: "description", content: "Your busiAI shop dashboard: replies, menu, orders and plan." },
      { property: "og:title", content: "Dashboard — busiAI" },
      { property: "og:description", content: "Replies, menu, orders and plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type Business = Tables<"businesses">;
type MenuItem = Tables<"menu_items">;
type Order = Tables<"orders">;

async function fetchBusiness(userId: string): Promise<Business> {
  const { data, error } = await supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle();
  if (error) throw error;
  if (data) return data;
  const { data: created, error: insErr } = await supabase
    .from("businesses")
    .insert({ owner_id: userId })
    .select("*")
    .single();
  if (insErr) throw insErr;
  return created;
}

function Dashboard() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const business = useQuery({ queryKey: ["business", user.id], queryFn: () => fetchBusiness(user.id) });
  const menu = useQuery({
    queryKey: ["menu", business.data?.id],
    enabled: !!business.data,
    queryFn: async () => {
      const { data, error } = await supabase.from("menu_items").select("*").eq("business_id", business.data!.id).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const orders = useQuery({
    queryKey: ["orders", business.data?.id],
    enabled: !!business.data,
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("business_id", business.data!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const update = useMutation({
    mutationFn: async (patch: Partial<Business>) => {
      const { error } = await supabase.from("businesses").update(patch).eq("id", business.data!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["business"] }),
  });

  const b = business.data;
  const effTier: PlanTier = b ? getEffectiveTier(b) : "free";
  const daysLeft = b ? trialDaysLeft(b) : 0;
  const limit = b ? checkFreeLimit({ plan: effTier, repliesUsed: b.replies_used, repliesLimit: b.replies_limit, afterHoursMessages: b.after_hours_messages }) : null;

  useEffect(() => {
    if (limit?.isFree && limit.limitHit && !dismissed) setShowUpgrade(true);
  }, [limit?.isFree, limit?.limitHit, dismissed]);

  // When a paid-plan trial expires, move the shop back to Free.
  useEffect(() => {
    if (b && b.subscription_status === "trial" && daysLeft === 0 && b.plan !== "free") {
      update.mutate({ plan: "free", subscription_status: "expired", replies_limit: 50 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b?.id, b?.subscription_status, daysLeft]);

  if (business.isLoading || !b) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <p className="p-8 text-center text-muted-foreground">Loading your shop…</p>
      </div>
    );
  }

  const plan = getPlan(effTier);
  const tier: PlanTier = effTier;
  const rank: Record<PlanTier, number> = { free: 0, hustler: 1, growth: 2, empire: 3 };
  const atLeast = (t: PlanTier) => rank[tier] >= rank[t];
  const used = b.replies_used;
  const cap = b.replies_limit;
  const pct = cap ? Math.min(100, (used / cap) * 100) : 0;
  const atCap = cap !== null && used >= cap;
  const story = profitStory(tier);

  async function simulateReply() {
    if (atCap) {
      if (tier === "free") setShowUpgrade(true);
      return;
    }
    const hour = new Date().getHours();
    const patch: Partial<Business> = { replies_used: used + 1 };
    if (hour >= 20 || hour < 6) patch.after_hours_messages = b!.after_hours_messages + 1;
    await update.mutateAsync(patch);
    // every 3rd reply becomes an order in this demo
    if ((used + 1) % 3 === 0 && menu.data?.length) {
      const item = menu.data[Math.floor(Math.random() * menu.data.length)]!;
      await supabase.from("orders").insert({ business_id: b!.id, items: `1× ${item.name}`, total_zar: item.price_zar, customer_phone: "07x xxx xxxx" });
      qc.invalidateQueries({ queryKey: ["orders"] });
    }
  }

  const today = new Date().toDateString();
  const todaysOrders = (orders.data ?? []).filter((o) => new Date(o.created_at).toDateString() === today);
  const sum = (list: Order[]) => list.reduce((s, o) => s + Number(o.total_zar), 0);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Howzit, sharp sharp</p>
            <h1 className="text-3xl font-extrabold">{b.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide",
                tier === "free" ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground",
              )}
            >
              {plan.name} plan · {formatRand(plan.price)}/mo
            </span>
            <FirstVisitTutorial userId={user.id} />
          </div>
        </div>

        {b.subscription_status === "trial" && daysLeft > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-primary bg-primary/10 p-4">
            <p className="text-sm font-bold">
              🎉 Free {getPlan(b.plan).name} trial — {daysLeft} day{daysLeft === 1 ? "" : "s"} left. Your shop returns to Free after the trial unless your PayShap payment is approved.
            </p>
            <Button size="sm" onClick={() => setShowUpgrade(true)}>Keep {getPlan(b.plan).name}</Button>
          </div>
        )}

        <section className="flex flex-wrap items-center gap-3 rounded-3xl border bg-card p-4">
          <label htmlFor="biz-type" className="text-sm font-bold">Type of business</label>
          <select
            id="biz-type"
            className="rounded-full border bg-background px-3 py-1.5 text-sm"
            value={b.business_type ?? ""}
            onChange={(e) => update.mutate({ business_type: e.target.value || null })}
          >
            <option value="">Choose…</option>
            {BUSINESS_TYPES.map((t) => (
              <option key={t.slug} value={t.slug}>{t.name}</option>
            ))}
          </select>
          <label htmlFor="biz-loc" className="text-sm font-bold">Location</label>
          <Input
            id="biz-loc"
            className="w-44"
            placeholder="e.g. Hibiscus Coast"
            defaultValue={b.location ?? ""}
            onBlur={(e) => { const v = e.target.value.trim(); if (v !== (b.location ?? "")) update.mutate({ location: v || null }); }}
          />
          <label htmlFor="biz-shap" className="text-sm font-bold">PayShap number</label>
          <Input
            id="biz-shap"
            className="w-40"
            inputMode="numeric"
            placeholder="e.g. 071 234 5678"
            defaultValue={b.payshap_id ?? ""}
            onBlur={(e) => { const v = e.target.value.trim(); if (v !== (b.payshap_id ?? "")) update.mutate({ payshap_id: v || null }); }}
          />
        </section>

        <PaymentReceipts businessId={b.id} />

        {/* Open / closed */}
        <section
          className={cn(
            "flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 p-5",
            b.is_open ? "border-primary bg-primary/10" : "border-foreground/30 bg-muted",
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-11 place-items-center rounded-2xl",
                b.is_open ? "bg-primary text-primary-foreground" : "bg-foreground text-background",
              )}
            >
              <Power className="size-5" />
            </span>
            <div>
              <p className="font-display text-xl font-extrabold">
                {b.is_open ? "You are OPEN — uvulile" : "You are CLOSED — uvaliwe"}
              </p>
              <p className="text-sm text-muted-foreground">
                {b.is_open
                  ? "Customers get prices and order confirmations with a collection time."
                  : "Customers still get prices, but the AI says you're closed and takes the order for later."}
              </p>
            </div>
          </div>
          <Switch
            aria-label="Open or closed"
            checked={b.is_open}
            onCheckedChange={(v) => update.mutate({ is_open: v })}
          />
        </section>


        {/* Free limit warning */}
        {tier === "free" && limit && (
          <div className={cn("rounded-2xl border p-4 text-sm", limit.limitHit ? "border-destructive/40 bg-destructive/10" : "border-accent/50 bg-accent/15")}>
            <p className="font-semibold">{limit.limitHit ? "Free replies finished." : `${cap! - used} free replies left (lifetime).`}</p>
            <p className="mt-1 text-muted-foreground">{limit.lostMoneyText}</p>
            <Button size="sm" className="mt-3" onClick={() => setShowUpgrade(true)}>
              See upgrade options
            </Button>
          </div>
        )}

        {/* Top cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <section className="rounded-3xl border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold"><MessageSquare className="size-4 text-ink" /> Replies</h2>
              <span className="text-xs text-muted-foreground">{tier === "free" ? "lifetime" : "this month"}</span>
            </div>
            <p className="mt-3 font-display text-4xl font-extrabold">
              {used}
              <span className="text-lg text-muted-foreground"> / {cap ?? "∞"}</span>
            </p>
            {cap !== null && <Progress value={pct} className="mt-3 h-2" />}
            <Button className="mt-4 w-full" variant={atCap ? "plan-free" : "default"} onClick={simulateReply} disabled={update.isPending}>
              {atCap ? "Limit reached" : "Simulate a customer reply"}
            </Button>
            {tier === "free" && (
              <p className="mt-3 rounded-xl bg-muted p-2 text-center text-[11px] text-muted-foreground">
                Every reply ends with: “Powered by busiAI Free”
              </p>
            )}
          </section>

          <section className="rounded-3xl border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-bold"><Sparkles className="size-4 text-ink" /> AI auto-replies</h2>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary p-3">
              <span className="text-sm font-semibold">{b.ai_enabled ? "ON — replying 24/7" : "OFF — you reply manually"}</span>
              <Switch
                checked={b.ai_enabled}
                disabled={!atLeast("growth")}
                onCheckedChange={(v) => update.mutate({ ai_enabled: v })}
              />
            </div>
            {!atLeast("growth") && (
              <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> ON/OFF toggle unlocks on Growth (R199)</p>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Phone: {b.whatsapp_number ?? "not set"} · {plan.whatsappNumbers} number{plan.whatsappNumbers > 1 ? "s" : ""} on your plan
            </p>
          </section>

          <section className="rounded-3xl bg-ink p-5 text-ink-foreground">
            <h2 className="flex items-center gap-2 font-bold"><TrendingUp className="size-4 text-accent" /> Your profit math</h2>
            <p className="mt-3 text-sm text-ink-foreground/85">{story.text}</p>
            {tier === "free" && (
              <p className="mt-3 text-xs text-ink-foreground/60">On Hustler: {profitStory("hustler").text}</p>
            )}
          </section>
        </div>

        <ShareShopCard slug={b.slug ?? null} />
        <ChatInbox businessId={b.id} />

        <AiReplyCard business={b} />

        {/* Menu + Orders */}
        <div className="grid gap-4 lg:grid-cols-2">
          <MenuSection business={b} items={menu.data ?? []} limit={plan.menuItemsLimit} onUpgrade={() => setShowUpgrade(true)} />


          <section className="relative overflow-hidden rounded-3xl border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Orders</h2>
              {atLeast("empire") && (
                <Button size="sm" variant="outline" onClick={() => exportCsv(orders.data ?? [])}>
                  <Download /> Excel
                </Button>
              )}
            </div>
            <div className={cn("mt-4 space-y-2", tier === "free" && "pointer-events-none select-none blur-sm")}>
              {(tier === "free" ? demoOrders : (orders.data ?? [])).slice(0, atLeast("growth") ? 20 : 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-2 rounded-xl bg-secondary px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate">{o.items}</span>
                    {o.customer_name && <span className="block truncate text-xs text-muted-foreground">{o.customer_name}</span>}
                    <span className="text-xs text-muted-foreground">
                      {"receipt_no" in o && o.receipt_no ? `#${o.receipt_no} · ` : ""}
                      {"payment_method" in o && o.payment_method === "payshap" ? "⚡ PayShap" : "💵 Cash"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="font-semibold">{formatRand(Number(o.total_zar))}</span>
                    {"paid" in o && tier !== "free" && (
                      <button
                        className={cn("rounded-full px-2 py-0.5 text-xs font-bold", o.paid ? "bg-primary text-primary-foreground" : "border")}
                        onClick={async () => { await supabase.from("orders").update({ paid: !o.paid }).eq("id", o.id); qc.invalidateQueries({ queryKey: ["orders"] }); }}
                      >
                        {o.paid ? "Paid ✓" : "Mark paid"}
                      </button>
                    )}
                  </span>
                </div>
              ))}
              {tier !== "free" && !orders.data?.length && (
                <p className="text-sm text-muted-foreground">No orders yet. Simulate a few replies.</p>
              )}
            </div>
            {tier === "free" && (
              <div className="absolute inset-0 grid place-items-center bg-background/40">
                <div className="rounded-2xl border bg-card p-4 text-center shadow-card">
                  <Lock className="mx-auto size-5 text-muted-foreground" />
                  <p className="mt-2 text-sm font-semibold">Orders page is on paid plans</p>
                  <Button size="sm" className="mt-3" onClick={() => setShowUpgrade(true)}>Unlock from R100</Button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Stats */}
        {tier !== "free" && (
          <section className="rounded-3xl border bg-card p-5 shadow-card">
            <h2 className="font-bold">Stats {tier === "hustler" && <span className="text-xs font-normal text-muted-foreground">· today only on Hustler</span>}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Stat label="Orders today" value={String(todaysOrders.length)} />
              <Stat label="Sales today" value={formatRand(sum(todaysOrders))} />
              {atLeast("growth") ? (
                <Stat label="All-time sales" value={formatRand(sum(orders.data ?? []))} />
              ) : (
                <div className="rounded-2xl bg-muted p-4 text-xs text-muted-foreground"><Lock className="mb-1 size-3" /> Weekly & all-time stats on Growth</div>
              )}
            </div>
          </section>
        )}

        {/* Plans */}
        <section className="pt-6">
          <h2 className="text-2xl font-extrabold">Change plan</h2>
          <p className="mb-10 text-sm text-muted-foreground">Pay instantly with PayShap from any banking app.</p>
          <div className="lg:px-6"><PricingCards currentPlan={tier} checkout /></div>
        </section>
      </main>

      <UpgradeModal
        open={showUpgrade}
        onOpenChange={(o) => { setShowUpgrade(o); if (!o) setDismissed(true); }}
        lostMoneyText={limit?.lostMoneyText ?? ""}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-secondary p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-extrabold">{value}</p>
    </div>
  );
}

const demoOrders: Order[] = [1, 2, 3, 4].map((i) => ({
  id: String(i), business_id: "", customer_phone: null, items: "1× Kota", total_zar: 35, status: "new", created_at: new Date().toISOString(),
  customer_name: null, paid: false, payment_method: "cash", receipt_no: i,
}));

function exportCsv(list: Order[]) {
  const rows = [["Date", "Items", "Total (R)", "Status"], ...list.map((o) => [o.created_at, o.items, String(o.total_zar), o.status])];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "busiai-orders.csv";
  a.click();
}

function MenuSection({ business, items, limit, onUpgrade }: { business: Business; items: MenuItem[]; limit: number | null; onUpgrade: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const full = limit !== null && items.length >= limit;

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("menu_items").insert({ business_id: business.id, name, price_zar: Number(price) || 0 });
      if (error) throw error;
    },
    onSuccess: () => { setName(""); setPrice(""); qc.invalidateQueries({ queryKey: ["menu"] }); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("menu_items").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menu"] }),
  });

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Menu</h2>
        <span className="text-xs text-muted-foreground">{items.length} / {limit ?? "∞"} items</span>
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); if (full) return onUpgrade(); if (name.trim()) add.mutate(); }}
      >
        <Input placeholder="Kota with polony" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="R" className="w-20" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        <Button type="submit" size="icon" variant={full ? "plan-free" : "default"} aria-label="Add item"><Plus /></Button>
      </form>
      {full && <p className="mt-2 text-xs text-muted-foreground">Menu full for your plan — upgrade for more items.</p>}
      <ul className="mt-4 divide-y">
        {items.map((m) => (
          <li key={m.id} className="flex items-center justify-between py-2 text-sm">
            <span>{m.name}</span>
            <span className="flex items-center gap-3">
              <span className="font-semibold">{formatRand(Number(m.price_zar))}</span>
              <button className="text-xs text-muted-foreground hover:text-destructive" onClick={() => remove.mutate(m.id)}>remove</button>
            </span>
          </li>
        ))}
        {!items.length && <li className="py-2 text-sm text-muted-foreground">Add your first item so the AI knows what you sell.</li>}
      </ul>
    </section>
  );
}

function AiReplyCard({ business }: { business: Business }) {
  const type = getBusinessType(business.business_type);
  const generate = useServerFn(generateCustomerReply);
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState(false);

  const ask = useMutation({
    mutationFn: async (q: string) => generate({ data: { question: q } }),
    onSuccess: (res) => setReply(res.reply),
  });

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card">
      <h2 className="flex items-center gap-2 font-bold">
        <Wand2 className="size-4 text-ink" /> Write a reply for me
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Paste what the customer asked. busiAI answers using your own {type.itemNoun.toLowerCase()}, prices and your
        open/closed status.
      </p>

      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const q = question.trim();
          if (!q) return;
          setReply("");
          setCopied(false);
          ask.mutate(q);
        }}
      >
        <Textarea
          rows={3}
          placeholder={type.demoQuestion}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={ask.isPending || !question.trim()}>
            {ask.isPending ? "Thinking…" : "Generate reply"}
          </Button>
          <Button type="button" variant="outline" onClick={() => setQuestion(type.demoQuestion)}>
            Use an example
          </Button>
        </div>
      </form>

      {ask.isError && (
        <p className="mt-3 text-sm text-destructive">{(ask.error as Error).message}</p>
      )}

      {reply && (
        <div className="mt-4 rounded-2xl bg-secondary p-4">
          <p className="whitespace-pre-wrap text-sm">{reply}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => {
              navigator.clipboard.writeText(reply);
              setCopied(true);
            }}
          >
            <Copy /> {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      )}
    </section>
  );
}

function PaymentReceipts({ businessId }: { businessId: string }) {
  const q = useQuery({
    queryKey: ["my-payments", businessId],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, plan, amount, transaction_reference, status, created_at, approved_at")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });
  if (!q.data?.length) return null;
  const label = (s: string) => (s === "complete" ? "✅ Paid" : s === "cancelled" ? "❌ Rejected" : "⏳ Checking");
  return (
    <section className="rounded-3xl border bg-card p-5">
      <h2 className="text-xl font-extrabold">PayShap receipts</h2>
      <ul className="mt-3 divide-y">
        {q.data.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block font-semibold">{getPlan(p.plan).name} · {formatRand(Number(p.amount))}</span>
              <span className="block truncate text-xs text-muted-foreground">Ref {p.transaction_reference} · {new Date(p.created_at).toLocaleDateString()}</span>
            </span>
            <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-bold">{label(p.status)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
