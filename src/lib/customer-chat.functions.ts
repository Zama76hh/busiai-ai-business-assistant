import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getBusinessType } from "@/lib/business-types";
import { getChatLanguage } from "@/lib/chat-languages";

const StartInput = z.object({
  slug: z.string().min(1).max(120),
  lang: z.string().min(2).max(5),
  threadId: z.string().uuid().optional(),
  token: z.string().max(100).optional(),
});

const SendInput = z.object({
  threadId: z.string().uuid(),
  token: z.string().min(16).max(100),
  lang: z.string().min(2).max(5),
  message: z.string().min(1).max(1000),
  customerName: z.string().max(60).optional(),
});

/** Create (or reuse) a chat thread for a customer visiting a shop link. */
export const startCustomerChat = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => StartInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: business, error } = await supabaseAdmin
      .from("businesses")
      .select("id, name, slug, business_type, location, is_open, ai_language")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw error;
    if (!business) throw new Error("Shop not found.");

    if (data.threadId && data.token) {
      const { data: existing } = await supabaseAdmin
        .from("chat_threads")
        .select("id")
        .eq("id", data.threadId)
        .eq("business_id", business.id)
        .eq("access_token", data.token)
        .maybeSingle();
      if (existing) {
        await supabaseAdmin.from("chat_threads").update({ lang: data.lang }).eq("id", existing.id);
        return { threadId: existing.id, token: data.token, businessId: business.id };
      }
    }

    const { data: thread, error: tErr } = await supabaseAdmin
      .from("chat_threads")
      .insert({ business_id: business.id, lang: data.lang })
      .select("id, access_token")
      .single();
    if (tErr) throw tErr;

    const greet = getChatLanguage(data.lang).greet;
    await supabaseAdmin.from("chat_messages").insert({
      thread_id: thread.id,
      business_id: business.id,
      sender: "ai",
      body: `${business.name}: ${greet}${business.is_open ? "" : " (Sivaliwe manje / We are closed right now — I can still take your order for later.)"}`,
      lang: data.lang,
    });

    return { threadId: thread.id, token: thread.access_token, businessId: business.id };
  });

/** Customer sends a message; the AI answers with the shop's own prices. */
export const sendCustomerMessage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => SendInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: thread, error: tErr } = await supabaseAdmin
      .from("chat_threads")
      .select("id, business_id, customer_name")
      .eq("id", data.threadId)
      .eq("access_token", data.token)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!thread) throw new Error("Chat not found.");

    const { data: business } = await supabaseAdmin
      .from("businesses")
      .select("*")
      .eq("id", thread.business_id)
      .single();
    if (!business) throw new Error("Shop not found.");

    await supabaseAdmin.from("chat_messages").insert({
      thread_id: thread.id,
      business_id: business.id,
      sender: "customer",
      body: data.message,
      lang: data.lang,
    });
    await supabaseAdmin
      .from("chat_threads")
      .update({
        last_message_at: new Date().toISOString(),
        lang: data.lang,
        ...(data.customerName ? { customer_name: data.customerName } : {}),
      })
      .eq("id", thread.id);

    if (business.ai_enabled === false) return { reply: null };

    const cap = business.replies_limit;
    if (cap !== null && business.replies_used >= cap) return { reply: null };

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { reply: null };

    const { data: items } = await supabaseAdmin
      .from("menu_items")
      .select("name, price_zar, detail, available")
      .eq("business_id", business.id)
      .order("created_at");

    const { data: history } = await supabaseAdmin
      .from("chat_messages")
      .select("sender, body")
      .eq("thread_id", thread.id)
      .order("created_at", { ascending: true })
      .limit(20);

    const type = getBusinessType(business.business_type);
    const list = (items ?? [])
      .map(
        (i) =>
          `- ${i.name}: R${Number(i.price_zar)}${i.detail ? ` (${i.detail})` : ""}${
            i.available === false ? " — SOLD OUT" : ""
          }`,
      )
      .join("\n");
    const isOpen = business.is_open !== false;
    const lang = getChatLanguage(data.lang);

    const system = [
      `You are the chat assistant for "${business.name}" in ${business.location ?? "South Africa"} (type of business: ${type.aiRole}).`,
      `Always call the business "${business.name}". Never call it by its business type (e.g. never "Kota shop", "spaza" or "salon").`,
      lang.instruction,
      `The business is currently ${isOpen ? "OPEN" : "CLOSED"}.`,
      isOpen
        ? "Confirm the order or booking and give a collection/arrival time."
        : "Say politely that the business is closed right now, still give prices, and offer to take the order for when it opens. Never promise service right now.",
      `Only use prices and ${type.itemNoun.toLowerCase()} from this list. If something is not on the list, say you don't have it.`,
      list ? `Price list:\n${list}` : "The owner has not added prices yet — say you will confirm with the owner.",
      "Keep replies under 45 words, warm and practical. Plain text only, no markdown.",
      "If you confirm an order, end your reply with one final line in exactly this format: ORDER: 2x Kota, 1x Coke - TOTAL R88. Use the real quantities, item names from the price list and the correct total. Add this line only when you confirm a real order — never for questions or bookings.",
    ].join("\n");

    const conversation = (history ?? [])
      .map((m) => `${m.sender === "customer" ? "Customer" : m.sender === "owner" ? "Owner" : "Assistant"}: ${m.body}`)
      .join("\n");

    let replyText = "";
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Lovable-API-Key": apiKey,
          "X-Lovable-AIG-SDK": "fetch",
        },
        body: JSON.stringify({
          model: "openai/gpt-6-astra",
          instructions: system,
          input: `Conversation so far:\n${conversation}\n\nWrite the assistant's next reply.`,
          stream: true,
          reasoning: { effort: "low", summary: "auto" },
        }),
      });
      if (!res.ok || !res.body) throw new Error(`AI error ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const evt = JSON.parse(payload) as { type?: string; delta?: string };
            if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") replyText += evt.delta;
          } catch {
            // ignore keep-alive frames
          }
        }
      }
    } catch {
      return { reply: null };
    }

    replyText = replyText.trim();

    // capture a confirmed order so it shows on the owner's Orders list
    let orderItems: string | null = null;
    let orderTotal: number | null = null;
    const om = replyText.match(/ORDER:\s*(.+?)\s*-\s*TOTAL\s*R?\s*([\d.,]+)/i);
    if (om) {
      orderItems = om[1]?.trim().slice(0, 500) || null;
      orderTotal = om[2] ? Number(om[2].replace(/,/g, ".")) : null;
      replyText = replyText.replace(om[0], "").trim();
    } else {
      const om2 = replyText.match(/ORDER:[^\n]*/i);
      if (om2) {
        orderItems = om2[0].replace(/^ORDER:\s*/i, "").trim().slice(0, 500) || null;
        replyText = replyText.replace(om2[0], "").trim();
      }
    }

    if (!replyText) return { reply: null };
    if (business.plan === "free") replyText += "\n\nPowered by busiAI Free";

    await supabaseAdmin.from("chat_messages").insert({
      thread_id: thread.id,
      business_id: business.id,
      sender: "ai",
      body: replyText,
      lang: data.lang,
    });
    await supabaseAdmin
      .from("businesses")
      .update({ replies_used: business.replies_used + 1 })
      .eq("id", business.id);

    if (orderItems) {
      // total from the shop's own prices when every item matches the list
      const wanted = orderItems
        .split(",")
        .map((s) => {
          const mm = s.trim().match(/^(\d+)\s*[x×]\s*(.+)$/i);
          return mm?.[1] && mm[2] ? { qty: Number(mm[1]), name: mm[2].trim().toLowerCase() } : null;
        })
        .filter((x): x is { qty: number; name: string } => !!x);
      let computed = 0;
      let allMatched = wanted.length > 0;
      for (const w of wanted) {
        const m = (items ?? []).find(
          (i) => i.name.toLowerCase().includes(w.name) || w.name.includes(i.name.toLowerCase()),
        );
        if (m) computed += w.qty * Number(m.price_zar);
        else allMatched = false;
      }
      let total = allMatched ? computed : orderTotal;
      if (total === null || !Number.isFinite(total) || total < 0 || total > 100000) {
        total = computed > 0 ? computed : 0;
      }
      await supabaseAdmin.from("orders").insert({
        business_id: business.id,
        items: orderItems,
        total_zar: total,
        // customers often say in chat how they'll pay — record PayShap when they say so
        payment_method: /payshap|shap|ephayishap/i.test(data.message + " " + orderItems)
          ? "payshap"
          : "cash",
        customer_name: thread.customer_name || null,
      });
    }

    return { reply: replyText };
  });

/** Customer fetches messages of their own thread (thread id acts as the secret). */
export const getCustomerMessages = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ threadId: z.string().uuid(), token: z.string().min(16).max(100) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: owned } = await supabaseAdmin
      .from("chat_threads")
      .select("id")
      .eq("id", data.threadId)
      .eq("access_token", data.token)
      .maybeSingle();
    if (!owned) return [];
    const { data: rows } = await supabaseAdmin
      .from("chat_messages")
      .select("id, sender, body, created_at")
      .eq("thread_id", data.threadId)
      .order("created_at")
      .limit(200);
    return rows ?? [];
  });

const OrderInput = z.object({
  slug: z.string().min(1).max(120),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
  paymentMethod: z.enum(["cash", "payshap"]),
  customerName: z.string().max(60).optional(),
});

/** Customer places an order; prices are taken from the shop's own list on the server. */
export const placeCustomerOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => OrderInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: business } = await supabaseAdmin
      .from("businesses")
      .select("id, name, location, whatsapp_number, payshap_id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!business) throw new Error("Shop not found.");
    const { data: menu } = await supabaseAdmin
      .from("menu_items")
      .select("id, name, price_zar, available")
      .eq("business_id", business.id)
      .in("id", data.items.map((i) => i.id));
    const lines = data.items
      .map((i) => {
        const m = menu?.find((x) => x.id === i.id && x.available !== false);
        return m ? { name: m.name, qty: i.qty, price: Number(m.price_zar) } : null;
      })
      .filter((l): l is { name: string; qty: number; price: number } => !!l);
    if (!lines.length) throw new Error("Those items are not available.");
    const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        business_id: business.id,
        items: lines.map((l) => `${l.qty}× ${l.name}`).join(", ").slice(0, 2000),
        total_zar: total,
        payment_method: data.paymentMethod,
        customer_name: data.customerName || null,
      })
      .select("id, receipt_no, created_at")
      .single();
    if (error) throw error;
    return {
      receiptNo: order.receipt_no,
      createdAt: order.created_at,
      shopName: business.name,
      location: business.location,
      payTo: data.paymentMethod === "payshap" ? business.payshap_id || business.whatsapp_number : null,
      paymentMethod: data.paymentMethod,
      lines,
      total,
    };
  });
