import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPlan, getTrialDaysForTier, formatRand } from "@/lib/plans";
import { SiteHeader } from "@/components/SiteHeader";
import { BUSINESS_TYPES } from "@/lib/business-types";

const searchSchema = z.object({
  plan: z.enum(["free", "hustler", "growth", "empire"]).optional().catch(undefined),
  mode: z.enum(["signin", "signup"]).optional().catch(undefined),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Sign in — busiAI" },
      { name: "description", content: "Sign in or create your busiAI account and put your customer replies on autopilot." },
      { property: "og:title", content: "Sign in — busiAI" },
      { property: "og:description", content: "Sign in or create your busiAI account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { plan, mode: modeParam } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(modeParam ?? (plan ? "signup" : "signin"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [bizType, setBizType] = useState("");
  const [location, setLocation] = useState("");
  const [shapId, setShapId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const chosen = plan ? getPlan(plan) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    if (mode === "signup") {
      if (!bizType) { setLoading(false); return setError("Please choose your type of business"); }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { business_name: shopName || "My Shop", whatsapp_number: whatsapp || null, business_type: bizType, location: location.trim() || null, payshap_id: shapId.trim() || null, plan: plan ?? "free" },
        },
      });
      setLoading(false);
      if (error) return setError(error.message);
      if (data.session) navigate({ to: "/dashboard", replace: true });
      else setCheckEmail(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      navigate({ to: "/dashboard", replace: true });
    }
  }

  return (
    <div className="bg-hero min-h-screen">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-12">
        {chosen && chosen.tier !== "free" && (
          <div className="mb-6 rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm">
            You picked <strong>{chosen.name}</strong> — {formatRand(chosen.price)}/month. Your first {getTrialDaysForTier(chosen.tier)} days are free. After that, your shop returns to Free unless your PayShap payment is approved.
          </div>
        )}
        <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-extrabold">
            {mode === "signup" ? "Open your shop on busiAI" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup"
              ? chosen && chosen.tier !== "free"
                ? `Your ${getTrialDaysForTier(chosen.tier)}-day ${chosen.name} trial starts when you create your account. No payment is needed now.`
                : "Free to start. 50 replies on the house."
              : "Sign in to see today's orders and replies."}
          </p>

          {checkEmail ? (
            <div className="mt-6 rounded-2xl bg-secondary p-4 text-sm">
              Check your email — we sent a link to confirm your account. Once confirmed, sign in
              here.
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="shop">Shop name</Label>
                    <Input id="shop" placeholder="Mama Thandi's Shop" value={shopName} onChange={(e) => setShopName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="btype">Type of business</Label>
                    <select id="btype" required value={bizType} onChange={(e) => setBizType(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Choose…</option>
                      {BUSINESS_TYPES.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wa">Phone number</Label>
                    <Input id="wa" placeholder="071 234 5678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="loc">Where is your business?</Label>
                    <Input id="loc" required placeholder="e.g. Hibiscus Coast" value={location} onChange={(e) => setLocation(e.target.value)} />
                    <p className="text-xs text-muted-foreground">Customers use this to find you on Find a shop.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shap">Your PayShap number (optional)</Label>
                    <Input id="shap" inputMode="numeric" placeholder="e.g. 071 234 5678" value={shapId} onChange={(e) => setShapId(e.target.value)} />
                    <p className="text-xs text-muted-foreground">Customers paying your orders with PayShap send money here.</p>
                  </div>
                </>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pw">Password</Label>
                <Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "One sec…" : mode === "signup" ? "Create my account" : "Sign in"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signup" ? "Already have an account? " : "New here? "}
            <button
              type="button"
              className="font-semibold text-ink underline-offset-4 hover:underline"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            >
              {mode === "signup" ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/pricing" className="underline-offset-4 hover:underline">
            Compare plans
          </Link>
        </p>
      </main>
    </div>
  );
}
