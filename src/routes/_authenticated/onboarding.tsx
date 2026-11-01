import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  AI_LANGUAGES,
  BUSINESS_TYPES,
  getBusinessType,
  type AiLanguage,
  type BusinessTypeSlug,
} from "@/lib/business-types";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your business — busiAI" },
      { name: "description", content: "Tell busiAI what your business does so the AI can answer your customers correctly." },
      { property: "og:title", content: "Set up your business — busiAI" },
      { property: "og:description", content: "Pick your business type, add your prices, choose your language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});

interface DraftItem {
  name: string;
  price: string;
  detail: string;
}

function Onboarding() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const business = useQuery({
    queryKey: ["business", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("businesses").select("*").eq("owner_id", user.id).maybeSingle();
      if (error) throw error;
      if (data) return data;
      const { data: created, error: insErr } = await supabase
        .from("businesses")
        .insert({ owner_id: user.id })
        .select("*")
        .single();
      if (insErr) throw insErr;
      return created;
    },
  });

  const [step, setStep] = useState(1);
  const [type, setType] = useState<BusinessTypeSlug | null>(null);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [location, setLocation] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [draft, setDraft] = useState<DraftItem>({ name: "", price: "", detail: "" });
  const [language, setLanguage] = useState<AiLanguage>("both");
  const [shapId, setShapId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // prefill from what the owner entered at sign-up
  useEffect(() => {
    const bd = business.data;
    if (!bd) return;
    setName((v) => v || bd.name || "");
    setOwner((v) => v || bd.owner_name || "");
    setLocation((v) => v || bd.location || "");
    setWhatsapp((v) => v || bd.whatsapp_number || "");
    setShapId((v) => v || bd.payshap_id || "");
  }, [business.data]);

  const t = getBusinessType(type);

  function chooseType(slug: BusinessTypeSlug) {
    setType(slug);
    const picked = getBusinessType(slug);
    setItems(picked.samples.map((s) => ({ name: s.name, price: String(s.price), detail: s.detail })));
    setStep(2);
  }

  function addItem() {
    if (!draft.name.trim()) return;
    setItems((list) => [...list, draft]);
    setDraft({ name: "", price: "", detail: "" });
  }

  async function finish() {
    if (!business.data) return;
    setSaving(true);
    setError(null);
    const { error: upErr } = await supabase
      .from("businesses")
      .update({
        business_type: type,
        name: name.trim() || "My Business",
        owner_name: owner.trim() || null,
        location: location.trim() || null,
        whatsapp_number: whatsapp.trim() || null,
        payshap_id: shapId.trim() || null,
        ai_language: language,
        onboarded_at: new Date().toISOString(),
      })
      .eq("id", business.data.id);
    if (upErr) {
      setSaving(false);
      return setError(upErr.message);
    }
    const rows = items
      .filter((i) => i.name.trim())
      .map((i) => ({
        business_id: business.data!.id,
        name: i.name.trim(),
        price_zar: Number(i.price) || 0,
        detail: i.detail.trim() || null,
      }));
    if (rows.length) {
      const { error: insErr } = await supabase.from("menu_items").insert(rows);
      if (insErr) {
        setSaving(false);
        return setError(insErr.message);
      }
    }
    await qc.invalidateQueries();
    setSaving(false);
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="bg-hero min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="text-muted-foreground hover:text-foreground" aria-label="Back">
              <ArrowLeft className="size-5" />
            </button>
          )}
          <div className="flex flex-1 gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <span key={s} className={cn("h-1.5 flex-1 rounded-full", s <= step ? "bg-primary" : "bg-muted")} />
            ))}
          </div>
          <span className="text-xs font-semibold text-muted-foreground">{step} / 4</span>
        </div>

        {step === 1 && (
          <section>
            <h1 className="text-3xl font-extrabold">What kind of business do you run?</h1>
            <p className="mt-1 text-sm text-muted-foreground">Uhlobo luni lwebhizinisi? busiAI will talk to your customers the right way.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {BUSINESS_TYPES.map((bt) => (
                <button
                  key={bt.slug}
                  type="button"
                  onClick={() => chooseType(bt.slug)}
                  className="flex flex-col items-start gap-3 rounded-3xl border-2 border-border bg-card p-4 text-left transition-colors hover:border-primary"
                >
                  <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
                    <bt.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-bold leading-tight">{bt.name}</span>
                    <span className="block text-xs text-muted-foreground">{bt.nameZu}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-3xl border bg-card p-6 shadow-card">
            <h1 className="text-3xl font-extrabold">Your business details</h1>
            <p className="mt-1 text-sm text-muted-foreground">Imininingwane yebhizinisi lakho.</p>
            <div className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="bname">Business name</Label>
                <Input id="bname" placeholder="Mama Thandi's Kota" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="oname">Your name</Label>
                <Input id="oname" placeholder="Thandi" value={owner} onChange={(e) => setOwner(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="loc">Where are you?</Label>
                <Input id="loc" placeholder="Hibiscus Coast" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa">Phone number</Label>
                <Input id="wa" placeholder="071 234 5678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shap">Your PayShap number (optional)</Label>
                <Input id="shap" inputMode="numeric" placeholder="e.g. 071 234 5678" value={shapId} onChange={(e) => setShapId(e.target.value)} />
                <p className="text-xs text-muted-foreground">Customers paying your orders with PayShap send money here.</p>
              </div>
            </div>
            <Button size="xl" className="mt-6 w-full" onClick={() => setStep(3)} disabled={!name.trim()}>
              Next
            </Button>
          </section>
        )}

        {step === 3 && (
          <section className="rounded-3xl border bg-card p-6 shadow-card">
            <h1 className="text-3xl font-extrabold">Your {t.itemNoun.toLowerCase()} and prices</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              The AI can only answer about what's on this list. You can change it any time.
            </p>

            <div className="mt-5 space-y-2">
              {items.map((it, i) => (
                <div key={`${it.name}-${i}`} className="flex items-center gap-3 rounded-2xl bg-secondary px-3 py-2 text-sm">
                  <span className="flex-1">
                    <span className="font-semibold">{it.name}</span>
                    {it.detail && <span className="block text-xs text-muted-foreground">{it.detail}</span>}
                  </span>
                  <span className="font-bold">R{it.price || 0}</span>
                  <button onClick={() => setItems(items.filter((_, x) => x !== i))} aria-label="Remove">
                    <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
              {!items.length && <p className="text-sm text-muted-foreground">Nothing added yet.</p>}
            </div>

            <div className="mt-5 grid gap-2 rounded-2xl border p-3 sm:grid-cols-[1fr_5rem_1fr_auto]">
              <Input placeholder={t.namePlaceholder} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <Input placeholder={`R${t.pricePlaceholder}`} inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
              <Input placeholder={t.detailPlaceholder} value={draft.detail} onChange={(e) => setDraft({ ...draft, detail: e.target.value })} />
              <Button type="button" size="icon" onClick={addItem} aria-label={`Add ${t.itemNounSingular}`}>
                <Plus />
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Third box: {t.detailLabel.toLowerCase()}</p>

            <Button size="xl" className="mt-6 w-full" onClick={() => setStep(4)}>
              Next
            </Button>
          </section>
        )}

        {step === 4 && (
          <section className="rounded-3xl border bg-card p-6 shadow-card">
            <h1 className="text-3xl font-extrabold">How should the AI speak?</h1>
            <p className="mt-1 text-sm text-muted-foreground">Ikhuluma kanjani? Most shops pick both.</p>
            <div className="mt-6 space-y-3">
              {AI_LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => setLanguage(l.value)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-2xl border-2 p-4 text-left",
                    language === l.value ? "border-primary bg-primary/10" : "border-border hover:border-primary/40",
                  )}
                >
                  <span>
                    <span className="block font-bold">{l.label}</span>
                    <span className="block text-xs text-muted-foreground">{l.sub}</span>
                  </span>
                  {language === l.value && <Check className="size-5" />}
                </button>
              ))}
            </div>
            {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
            <Button size="xl" className="mt-6 w-full" onClick={finish} disabled={saving || !business.data}>
              {saving ? "Saving…" : "Open my business"}
            </Button>
          </section>
        )}
      </main>
    </div>
  );
}
