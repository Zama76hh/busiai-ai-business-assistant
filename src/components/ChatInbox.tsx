import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Bell, Copy, ExternalLink, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { askNotifyPermission, canNotify, notify } from "@/lib/notify";

type Thread = { id: string; customer_name: string | null; lang: string; last_message_at: string };
type Msg = { id: string; thread_id: string; sender: string; body: string; created_at: string };

export function ShareShopCard({ slug }: { slug: string | null }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  if (!slug) return null;
  const url = `${origin}/s/${slug}`;
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-card sm:flex-row sm:items-center">
      <div className="rounded-2xl bg-background p-3">{origin && <QRCodeSVG value={url} size={128} />}</div>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl font-extrabold">Your shop link</h2>
        <p className="text-sm text-muted-foreground">Print the QR or share the link. Customers chat and order here.</p>
        <p className="mt-2 truncate rounded-xl bg-secondary px-3 py-2 text-sm font-semibold">{url}</p>
        <div className="mt-2 flex gap-2">
          <Button size="sm" onClick={() => navigator.clipboard.writeText(url)}><Copy /> Copy link</Button>
          <Button size="sm" variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer"><ExternalLink /> Open</a>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function ChatInbox({ businessId }: { businessId: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [unread, setUnread] = useState<Record<string, boolean>>({});
  const [text, setText] = useState("");
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => { if (canNotify()) setPerm(Notification.permission); else setPerm("unsupported"); }, []);
  const activeRef = useRef<string | null>(null);
  activeRef.current = active;

  async function loadThreads() {
    const { data } = await supabase
      .from("chat_threads")
      .select("id, customer_name, lang, last_message_at")
      .eq("business_id", businessId)
      .order("last_message_at", { ascending: false })
      .limit(50);
    if (data) setThreads(data as Thread[]);
  }

  useEffect(() => {
    loadThreads();
    const ch = supabase
      .channel(`inbox-${businessId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages", filter: `business_id=eq.${businessId}` },
        (p) => {
          const m = p.new as Msg;
          if (m.thread_id === activeRef.current) {
            setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          }
          if (m.sender === "customer") notify("New customer message 🔔", m.body.slice(0, 120));
          if (m.thread_id !== activeRef.current && m.sender === "customer") {
            setUnread((u) => ({ ...u, [m.thread_id]: true }));
          }
          loadThreads();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  useEffect(() => {
    if (!active) return;
    setUnread((u) => ({ ...u, [active]: false }));
    supabase
      .from("chat_messages")
      .select("id, thread_id, sender, body, created_at")
      .eq("thread_id", active)
      .order("created_at")
      .then(({ data }) => data && setMessages(data as Msg[]));
  }, [active]);

  async function reply(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !active) return;
    setText("");
    const { data } = await supabase
      .from("chat_messages")
      .insert({ thread_id: active, business_id: businessId, sender: "owner", body })
      .select("id, thread_id, sender, body, created_at")
      .single();
    if (data) setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data as Msg]));
  }

  const newCount = Object.values(unread).filter(Boolean).length;

  return (
    <section className="rounded-3xl bg-card p-5 shadow-card">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="font-display text-xl font-extrabold">Customer chats</h2>
        {perm !== "granted" && perm !== "unsupported" && (
          <Button size="sm" variant="outline" className="ml-auto" onClick={async () => setPerm(await askNotifyPermission())}>
            <Bell /> Turn on notifications
          </Button>
        )}
        {perm === "granted" && <span className="ml-auto text-xs font-semibold text-muted-foreground">🔔 Notifications on</span>}
        {newCount > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
            <Bell className="size-3" /> {newCount} new
          </span>
        )}
      </div>
      {!threads.length ? (
        <p className="text-sm text-muted-foreground">No chats yet. Share your shop link — new messages pop up here live.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-[220px_1fr]">
          <ul className="max-h-96 space-y-1 overflow-y-auto">
            {threads.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setActive(t.id)}
                  className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm", active === t.id ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
                >
                  <span>
                    <span className="block font-semibold">{t.customer_name || `Customer ${t.id.slice(0, 4)}`}</span>
                    <span className="text-xs opacity-70">{new Date(t.last_message_at).toLocaleString()}</span>
                  </span>
                  {unread[t.id] && <span className="size-2 rounded-full bg-destructive" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex min-h-64 flex-col rounded-2xl bg-secondary">
            {!active ? (
              <p className="m-auto text-sm text-muted-foreground">Pick a chat to read and reply.</p>
            ) : (
              <>
                <div className="max-h-80 flex-1 space-y-2 overflow-y-auto p-3">
                  {messages.map((m) => (
                    <div key={m.id} className={cn("flex", m.sender === "customer" ? "justify-start" : "justify-end")}>
                      <div className={cn("max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm", m.sender === "customer" ? "bg-card" : m.sender === "owner" ? "bg-ink text-ink-foreground" : "bg-primary text-primary-foreground")}>
                        <p className="text-[10px] font-bold uppercase opacity-60">{m.sender === "ai" ? "busiAI" : m.sender === "owner" ? "You" : "Customer"}</p>
                        {m.body}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={reply} className="flex gap-2 border-t p-2">
                  <Input placeholder="Reply as the owner…" value={text} onChange={(e) => setText(e.target.value)} />
                  <Button type="submit" size="icon" aria-label="Send reply" disabled={!text.trim()}><Send /></Button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
