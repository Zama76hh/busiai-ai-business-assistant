import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { ChatInbox, ShareShopCard } from "@/components/ChatInbox";

export const Route = createFileRoute("/_authenticated/chats")({
  head: () => ({
    meta: [
      { title: "Customer chats — busiAI" },
      { name: "description", content: "Read and reply to every customer chat for your business in one place." },
      { property: "og:title", content: "Customer chats — busiAI" },
      { property: "og:description", content: "All your customer chats in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatsPage,
});

function ChatsPage() {
  const { data: business, isLoading } = useQuery({
    queryKey: ["business"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("businesses").select("*").eq("owner_id", u.user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-secondary">
      <SiteHeader />
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <h1 className="font-display text-3xl font-extrabold">Chats</h1>
        {isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : !business ? (
          <p className="text-muted-foreground">Set up your business first to receive chats.</p>
        ) : (
          <>
            <ChatInbox businessId={business.id} />
            <ShareShopCard slug={business.slug} />
          </>
        )}
      </main>
    </div>
  );
}
