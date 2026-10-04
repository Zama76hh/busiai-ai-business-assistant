import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { formatRand, getPlan } from "@/lib/plans";

export const Route = createFileRoute("/_authenticated/admin/payments")({
  head: () => ({
    meta: [
      { title: "Approve PayShap payments — busiAI" },
      { name: "description", content: "Approve or reject PayShap payments and switch shop plans on." },
      { property: "og:title", content: "Approve PayShap payments — busiAI" },
      { property: "og:description", content: "busiAI payment approvals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPayments,
});

function AdminPayments() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const isAdmin = useQuery({
    queryKey: ["is-admin", user.id],
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return !!data;
    },
  });
  const payments = useQuery({
    queryKey: ["admin-payments"],
    enabled: isAdmin.data === true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, plan, amount, transaction_reference, status, created_at, proof_path, businesses(name)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (isAdmin.data !== true) return;
    const ch = supabase
      .channel("admin-payments")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "payments" }, () => {
        toast.success("New PayShap payment to check!");
        qc.invalidateQueries({ queryKey: ["admin-payments"] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [isAdmin.data, qc]);

  async function openProof(path: string) {
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 300);
    if (error || !data) { toast.error("Could not open screenshot"); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function review(id: string, approve: boolean) {
    const { error } = await supabase.rpc("review_payment", { _payment_id: id, _approve: approve });
    if (error) { toast.error(error.message); return; }
    toast.success(approve ? "Approved — plan switched on" : "Rejected");
    qc.invalidateQueries({ queryKey: ["admin-payments"] });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-3xl font-extrabold">PayShap approvals</h1>
        <p className="mt-1 text-sm text-muted-foreground">Check your FNB app for the money, then approve.</p>
        {isAdmin.data === false && <p className="mt-6 text-destructive">Only the busiAI admin can see this page.</p>}
        <ul className="mt-6 space-y-3">
          {payments.data?.map((p) => (
            <li key={p.id} className="rounded-2xl border bg-card p-4 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-bold">{(p.businesses as { name: string } | null)?.name ?? "Shop"}</p>
                  <p className="text-sm text-muted-foreground">
                    {getPlan(p.plan).name} · {formatRand(Number(p.amount))} · Ref {p.transaction_reference}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
                  {p.proof_path ? (
                    <button className="mt-1 text-xs font-bold underline" onClick={() => openProof(p.proof_path!)}>📸 View screenshot</button>
                  ) : (
                    <p className="mt-1 text-xs text-destructive">No screenshot</p>
                  )}
                </div>
                {p.status === "pending" ? (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" onClick={() => review(p.id, true)}>Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => review(p.id, false)}>Reject</Button>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-bold">
                    {p.status === "complete" ? "Approved" : "Rejected"}
                  </span>
                )}
              </div>
            </li>
          ))}
          {payments.data && !payments.data.length && <p className="text-muted-foreground">No payments yet.</p>}
        </ul>
      </main>
    </div>
  );
}
