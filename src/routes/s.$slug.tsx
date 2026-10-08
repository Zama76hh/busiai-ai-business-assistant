import { createFileRoute, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Send, ShoppingBag, MessageCircle, Mic, PhoneOff } from "lucide-react";
import { useLiveVoice } from "@/hooks/use-live-voice";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBusinessType } from "@/lib/business-types";
import {
  CHAT_LANGUAGES,
  defaultLangForBusiness,
  getChatLanguage,
} from "@/lib/chat-languages";
import { startCustomerChat, sendCustomerMessage, getCustomerMessages, placeCustomerOrder } from "@/lib/customer-chat.functions";
import { Receipt, type ReceiptData } from "@/components/Receipt";
import { formatRand } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/s/$slug")({
  loader: async ({ params }) => {
    const { data: business, error } = await supabase
      .from("businesses")
      .select("id, slug, name, business_type, location, is_open, ai_language")
      .eq("slug", params.slug)
      .maybeSingle();
    if (error) throw error;
    if (!business) throw notFound();
    const { data: items } = await supabase
      .from("menu_items")
      .select("id, name, price_zar, detail, available")
      .eq("business_id", business.id)
      .order("created_at");
    return { business, items: items ?? [] };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.business.name ?? "Shop";
    return {
      meta: [
        { title: `${name} — order on busiAI` },
        { name: "description", content: `Chat with ${name} and order straight from your phone. Prices, availability and instant replies.` },
        { property: "og:title", content: `${name} — order on busiAI` },
        { property: "og:description", content: `Chat with ${name} and place your order.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ShopChat,
});

type Msg = { id: string; sender: string; body: string; created_at: string };

function ShopChat() {
  const { business, items } = Route.useLoaderData();
  const type = getBusinessType(business.business_type);
  const start = useServerFn(startCustomerChat);
  const send = useServerFn(sendCustomerMessage);
  const fetchMsgs = useServerFn(getCustomerMessages);
  const placeOrder = useServerFn(placeCustomerOrder);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [payMethod, setPayMethod] = useState<"cash" | "payshap">("cash");
  const [ordering, setOrdering] = useState(false);
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [showReceipt, setShowReceipt] = useState<ReceiptData | null>(null);
  const rKey = `busiai-receipts-${business.slug}`;
  useEffect(() => {
    try { setReceipts(JSON.parse(localStorage.getItem(rKey) ?? "[]")); } catch { /* ignore */ }
  }, [rKey]);
  const cartLines = items.filter((i) => cart[i.id]);
  const cartTotal = cartLines.reduce((t, i) => t + Number(i.price_zar) * (cart[i.id] ?? 0), 0);
  async function submitOrder() {
    if (!cartLines.length || ordering) return;
    setOrdering(true);
    try {
      const r = (await placeOrder({ data: { slug: business.slug!, paymentMethod: payMethod, items: cartLines.map((i) => ({ id: i.id, qty: cart[i.id] ?? 1 })) } })) as ReceiptData;
      const next = [r, ...receipts].slice(0, 20);
      setReceipts(next);
      localStorage.setItem(rKey, JSON.stringify(next));
      setCart({});
      setShowReceipt(r);
    } catch {
      alert("Could not place the order, please try again.");
    } finally {
      setOrdering(false);
    }
  }

  const [lang, setLang] = useState(defaultLangForBusiness(business.ai_language));
  const [threadId, setThreadId] = useState<string | null>(null);
  const [token, setToken] = useState<string>("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState<"chat" | "menu">("chat");
  const bottom = useRef<HTMLDivElement>(null);
  const voice = useLiveVoice({ context: business.slug ?? "" });
  const inCall = voice.status === "connecting" || voice.status === "connected";

  // language remembered on the phone
  useEffect(() => {
    const saved = localStorage.getItem("busiai-lang");
    if (saved) setLang(saved);
  }, []);

  // create / restore the thread
  useEffect(() => {
    let cancelled = false;
    const key = `busiai-thread-${business.slug}`;
    const existing = localStorage.getItem(key) ?? undefined;
    const savedToken = localStorage.getItem(`${key}-token`) ?? undefined;
    start({ data: { slug: business.slug!, lang, threadId: existing, token: savedToken } })
      .then((res) => {
        if (cancelled) return;
        localStorage.setItem(key, res.threadId);
        localStorage.setItem(`${key}-token`, res.token);
        setToken(res.token);
        setThreadId(res.threadId);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business.slug]);

  // load + live updates
  useEffect(() => {
    if (!threadId) return;
    let active = true;
    const load = () =>
      fetchMsgs({ data: { threadId, token } })
        .then((rows) => {
          if (active) setMessages(rows as Msg[]);
        })
        .catch(() => {});
    void load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [threadId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !threadId || sending) return;
    setText("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `local-${Date.now()}`, sender: "customer", body, created_at: new Date().toISOString() },
    ]);
    try {
      await send({ data: { threadId, token, lang, message: body } });
    } catch {
      // realtime / refetch will reconcile
    } finally {
      setSending(false);
      const rows = await fetchMsgs({ data: { threadId, token } }).catch(() => null);
      if (rows) setMessages(rows as Msg[]);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-secondary">
      {/* header */}
      <header className="sticky top-0 z-10 bg-ink px-4 py-3 text-ink-foreground">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-extrabold">{business.name}</p>
            <p className="text-xs text-ink-foreground/70">
              <span className={cn("mr-1 inline-block size-2 rounded-full", business.is_open ? "bg-primary" : "bg-destructive")} />
              {business.is_open ? "Open now · Sivulile" : "Closed · Sivaliwe"}
              {business.location ? ` · ${business.location}` : ""}
            </p>
          </div>
          <select
            aria-label="Language"
            className="rounded-full bg-ink-foreground/10 px-3 py-1.5 text-xs font-semibold text-ink-foreground"
            value={lang}
            onChange={(e) => {
              setLang(e.target.value);
              localStorage.setItem("busiai-lang", e.target.value);
            }}
          >
            {CHAT_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="text-foreground">
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {inCall ? (
            <Button size="sm" variant="destructive" className="rounded-full" onClick={() => voice.stop()}>
              <PhoneOff /> End voice chat
            </Button>
          ) : (
            <Button size="sm" className="rounded-full" onClick={() => void voice.start()}>
              <Mic /> Talk to {business.name}
            </Button>
          )}
          <span className="text-xs text-ink-foreground/70">
            {voice.status === "connecting" ? "Connecting…" : inCall ? "Listening — speak any language" : voice.error ?? ""}
          </span>
          {voice.playbackBlocked && (
            <button className="text-xs underline" onClick={() => void voice.resumePlayback()}>Tap to hear</button>
          )}
          <audio ref={voice.audioRef} autoPlay hidden />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-ink-foreground/10 p-1 text-sm font-semibold">
          <button
            className={cn("flex items-center justify-center gap-1 rounded-full py-1.5", tab === "chat" && "bg-primary text-primary-foreground")}
            onClick={() => setTab("chat")}
          >
            <MessageCircle className="size-4" /> Chat
          </button>
          <button
            className={cn("flex items-center justify-center gap-1 rounded-full py-1.5", tab === "menu" && "bg-primary text-primary-foreground")}
            onClick={() => setTab("menu")}
          >
            <ShoppingBag className="size-4" /> {type.itemNoun}
          </button>
        </div>
      </header>

      {tab === "menu" ? (
        <div className="flex-1 space-y-2 p-4">
          {items.map((i) => (
            <button
              key={i.id}
              className="flex w-full items-center justify-between rounded-2xl bg-card p-4 text-left shadow-card disabled:opacity-50"
              disabled={i.available === false}
              onClick={() => setCart((c) => ({ ...c, [i.id]: (c[i.id] ?? 0) + 1 }))}
            >
              <span>
                <span className="block font-semibold">{i.name}</span>
                {i.detail && <span className="text-xs text-muted-foreground">{i.detail}</span>}
                {i.available === false && <span className="text-xs text-destructive"> · sold out</span>}
              </span>
              <span className="text-right">
                <span className="block font-display text-lg font-extrabold">{formatRand(Number(i.price_zar))}</span>
                {cart[i.id] ? <span className="text-xs font-bold text-primary-foreground bg-primary rounded-full px-2">{cart[i.id]} in order</span> : <span className="text-xs text-muted-foreground">+ add</span>}
              </span>
            </button>
          ))}
          {!items.length && <p className="text-center text-sm text-muted-foreground">No prices listed yet — just ask in the chat.</p>}
          {cartLines.length > 0 && (
            <div className="space-y-3 rounded-2xl bg-card p-4 shadow-card">
              <p className="font-bold">Your order · {formatRand(cartTotal)}</p>
              {cartLines.map((i) => (
                <div key={i.id} className="flex items-center justify-between text-sm">
                  <span>{cart[i.id]}× {i.name}</span>
                  <button className="text-xs underline" onClick={() => setCart((c) => { const n = { ...c }; const q = n[i.id] ?? 0; if (q > 1) n[i.id] = q - 1; else delete n[i.id]; return n; })}>remove 1</button>
                </div>
              ))}
              <p className="text-sm font-semibold">How will you pay?</p>
              <div className="grid grid-cols-2 gap-2">
                {(["cash", "payshap"] as const).map((m) => (
                  <button key={m} className={cn("rounded-xl border-2 py-2 text-sm font-bold", payMethod === m ? "border-primary bg-primary text-primary-foreground" : "bg-background")} onClick={() => setPayMethod(m)}>
                    {m === "cash" ? "💵 Cash" : "⚡ PayShap"}
                  </button>
                ))}
              </div>
              <Button className="w-full" disabled={ordering} onClick={submitOrder}>{ordering ? "Placing…" : "Place order & get receipt"}</Button>
            </div>
          )}
          {receipts.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-sm font-bold">🧾 My receipts</p>
              {receipts.map((r) => (
                <button key={r.receiptNo} className="flex w-full justify-between rounded-xl bg-card px-3 py-2 text-left text-sm" onClick={() => setShowReceipt(r)}>
                  <span>#{r.receiptNo} · {new Date(r.createdAt).toLocaleDateString()}</span>
                  <span className="font-bold">{formatRand(r.total)}</span>
                </button>
              ))}
            </div>
          )}
          {showReceipt && (
            <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" onClick={() => setShowReceipt(null)}>
              <div className="w-full max-w-sm space-y-2" onClick={(e) => e.stopPropagation()}>
                <Receipt r={showReceipt} />
                <Button className="w-full" variant="outline" onClick={() => setShowReceipt(null)}>Close</Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-3 p-4">
          {messages.map((m) => (
            <div key={m.id} className={cn("flex", m.sender === "customer" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-card",
                  m.sender === "customer"
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-card",
                )}
              >
                {m.sender === "owner" && <p className="mb-0.5 text-[11px] font-bold text-muted-foreground">{business.name}</p>}
                {m.body}
              </div>
            </div>
          ))}
          {sending && <p className="text-xs text-muted-foreground">typing…</p>}
          <div ref={bottom} />
        </div>
      )}

      {tab === "chat" && (
        <div className="sticky bottom-[65px] flex gap-2 overflow-x-auto bg-secondary px-3 py-2">
          {[
            { label: "💰 See prices", action: () => setTab("menu") },
            { label: "🛒 Place order", text: lang === "en" ? "I want to place an order" : "Ngicela uku-oda" },
            { label: "🕒 Are you open?", text: lang === "en" ? "Are you open now?" : "Nivulile manje?" },
            { label: "🙋 Talk to owner", text: lang === "en" ? "I want to talk to the owner please" : "Ngicela ukukhuluma nomnikazi" },
          ].map((c) => (
            <button
              key={c.label}
              type="button"
              className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold"
              onClick={() => (c.action ? c.action() : setText(c.text!))}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="sticky bottom-0 flex gap-2 border-t bg-card p-3">
        <Input
          placeholder={getChatLanguage(lang).greet}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!threadId}
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={!threadId || sending || !text.trim()}>
          <Send />
        </Button>
      </form>
      <p className="bg-card pb-3 text-center text-[11px] text-muted-foreground">Powered by busiAI</p>
    </div>
  );
}
