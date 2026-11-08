import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteAllAccounts } from "@/lib/account-cleanup.functions";

export const Route = createFileRoute("/_authenticated/account-cleanup")({
  head: () => ({
    meta: [
      { title: "Account cleanup — busiAI" },
      { name: "description", content: "Remove all accounts and associated shop data." },
      { property: "og:title", content: "Account cleanup — busiAI" },
      { property: "og:description", content: "Remove all accounts and associated shop data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountCleanup,
});

function AccountCleanup() {
  const runCleanup = useServerFn(deleteAllAccounts);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function removeAll() {
    setBusy(true);
    try {
      const summary = await runCleanup({ data: { confirmation: "DELETE ALL ACCOUNTS" } });
      setResult(`Removed ${summary.deletedAccounts} accounts and ${summary.deletedShops} shops.`);
    } catch {
      setResult("Cleanup could not be completed. No further action was taken.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">Remove all accounts</h1>
      <p className="mt-4 text-muted-foreground">
        This permanently deletes every account, shop, menu item, order, payment record, and customer chat.
      </p>
      <p className="mt-2 font-semibold">This cannot be undone, and includes the administrator account.</p>
      <Button className="mt-6" variant="destructive" disabled={busy || !!result} onClick={removeAll}>
        {busy ? "Removing…" : "Permanently remove everything"}
      </Button>
      {result && <p className="mt-4 font-semibold" role="status">{result}</p>}
    </main>
  );
}