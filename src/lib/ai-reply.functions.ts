import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getBusinessType, type AiLanguage } from "@/lib/business-types";

const Input = z.object({ question: z.string().min(1).max(1000) });

const LANGUAGE_RULE: Record<AiLanguage, string> = {
  zu: "Reply in isiZulu only.",
  en: "Reply in English only.",
  both: "Reply in the language the customer used; a natural isiZulu/English township mix is fine.",
};

export const generateCustomerReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured yet.");

    const { supabase, userId } = context;
    const { data: business, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("owner_id", userId)
      .maybeSingle();
    if (error) throw error;
    if (!business) throw new Error("No business found for this account.");

    const { data: items } = await supabase
      .from("menu_items")
      .select("name, price_zar, detail, available")
      .eq("business_id", business.id)
      .order("created_at");

    const type = getBusinessType(business.business_type);
    const list = (items ?? [])
      .map(
        (i) =>
          `- ${i.name}: R${Number(i.price_zar)}${i.detail ? ` (${i.detail})` : ""}${
            i.available === false ? " — SOLD OUT / unavailable" : ""
          }`,
      )
      .join("\n");

    const language = (business.ai_language ?? "both") as AiLanguage;
    const isOpen = business.is_open !== false;

    const system = [
      `You are the customer chat assistant for "${business.name}", a ${type.aiRole} in ${business.location ?? "South Africa"}.`,
      business.owner_name ? `The owner is ${business.owner_name}.` : "",
      LANGUAGE_RULE[language],
      "If the customer writes in any other language (any language in the world), reply in that same language.",
      `The business is currently ${isOpen ? "OPEN" : "CLOSED"}.`,
      isOpen
        ? "Confirm the order or booking and give a collection/arrival time."
        : "Politely say the business is closed right now, still give prices, and offer to take the order for when it opens again. Never promise service right now.",
      `Only use prices and ${type.itemNoun.toLowerCase()} from this list. If something is not on the list, say you don't have it.`,
      list ? `Price list:\n${list}` : "The owner has not added any prices yet — say you will confirm with the owner.",
      "Keep the reply under 45 words, warm, friendly and practical. No emoji spam, no markdown, plain text only.",
    ]
      .filter(Boolean)
      .join("\n");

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
        input: `Customer message: ${data.question}`,
        stream: true,
        reasoning: { effort: "low", summary: "auto" },
      }),
    });

    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => "");
      if (res.status === 429) throw new Error("Too many requests right now — try again in a moment.");
      if (res.status === 402) throw new Error("AI credits are used up. Add credits to keep replying.");
      throw new Error(`AI could not reply (${res.status}). ${detail.slice(0, 200)}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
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
          if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") {
            text += evt.delta;
          }
        } catch {
          // ignore keep-alive / partial frames
        }
      }
    }

    return { reply: text.trim(), isOpen };
  });
