import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PAYSHAP, formatRand, getPlan, type PlanTier } from "@/lib/plans";

interface Props {
  tier: Exclude<PlanTier, "free"> | null;
  onOpenChange: (open: boolean) => void;
}

export function PayShapDialog({ tier, onOpenChange }: Props) {
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [shop, setShop] = useState<{ id: string; name: string } | null>(null);
  const plan = tier ? getPlan(tier) : null;
  const shapId = PAYSHAP.shapId || "ShapID coming soon";

  const loadShop = async () => {
    if (shop) return shop;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data } = await supabase.from("businesses").select("id, name").eq("owner_id", u.user.id).maybeSingle();
    if (data) setShop(data);
    return data;
  };

  const markPaid = async () => {
    if (!plan || !tier) return;
    setSaving(true);
    const s = await loadShop();
    if (!s) { setSaving(false); toast.error("Please sign in first"); return; }
    if (!file) { setSaving(false); toast.error("Please add a screenshot of your PayShap payment"); return; }
    const ref = `${s.name}-${Date.now().toString(36)}`.slice(0, 60);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    const proofPath = `${s.id}/${Date.now()}.${ext}`;
    const up = await supabase.storage.from("payment-proofs").upload(proofPath, file, { contentType: file.type });
    if (up.error) { setSaving(false); toast.error("Screenshot upload failed, try again"); return; }
    const { error } = await supabase.from("payments").insert({
      business_id: s.id, plan: tier, amount: plan.price, transaction_reference: ref, status: "pending", proof_path: proofPath,
    });
    setSaving(false);
    if (error) { toast.error("Could not save, try again"); return; }
    setDone(true);
  };

  return (
    <Dialog open={!!tier} onOpenChange={(o) => { if (!o) { setDone(false); setFile(null); } onOpenChange(o); }}>
      <DialogContent className="rounded-3xl sm:max-w-md" onOpenAutoFocus={() => void loadShop()}>
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">Pay with PayShap (Instant {PAYSHAP.bank})</DialogTitle>
          <DialogDescription>Works from Capitec, FNB, Absa, Standard Bank, Nedbank, TymeBank.</DialogDescription>
        </DialogHeader>
        {plan && !done && (
          <>
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-4 text-sm">
              <dt className="text-muted-foreground">Bank</dt><dd className="font-bold">{PAYSHAP.bank}</dd>
              <dt className="text-muted-foreground">ShapID</dt><dd className="font-bold">{shapId}</dd>
              <dt className="text-muted-foreground">Amount</dt><dd className="font-bold">{formatRand(plan.price)}</dd>
              <dt className="text-muted-foreground">Reference</dt><dd className="font-bold">{shop?.name ?? "Your shop name"}</dd>
            </dl>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              <li>Open your banking app</li>
              <li>Tap PayShap → Send → enter {shapId}</li>
              <li>Amount {formatRand(plan.price)}</li>
              <li>Reference: {shop?.name ?? "your shop name"}</li>
              <li>Approve</li>
            </ol>
            <label className="block rounded-2xl border-2 border-dashed p-4 text-sm">
              <span className="font-bold">📸 Upload your payment screenshot (required)</span>
              <input
                type="file"
                accept="image/*"
                className="mt-2 block w-full text-xs"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f && f.size > 5 * 1024 * 1024) { toast.error("Screenshot must be under 5MB"); return; }
                  setFile(f);
                }}
              />
              {file && <span className="mt-1 block text-xs text-muted-foreground">✓ {file.name}</span>}
            </label>
            <Button variant="plan-solid" size="lg" disabled={saving || !file} onClick={markPaid}>
              {saving ? "Saving…" : "✅ I have paid"}
            </Button>
          </>
        )}
        {done && (
          <p className="rounded-2xl bg-primary/15 p-4 text-sm font-semibold">
            Siyabonga! Your payment is being checked. We check your screenshot quickly — usually within 30 minutes — and your plan switches on as soon as it is approved.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
