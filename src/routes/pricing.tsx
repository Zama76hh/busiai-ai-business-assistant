import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { PricingCards } from "@/components/PricingCards";
import { profitStory } from "@/lib/plans";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — busiAI | From R0 to R399/month" },
      { name: "description", content: "Free forever, Hustler R100, Growth R199 (most popular) and Empire R399. AI customer replies priced for spaza and kota shops." },
      { property: "og:title", content: "busiAI pricing — R100 entry plan" },
      { property: "og:description", content: "Free, Hustler R100, Growth R199, Empire R399. One chip sale covers it." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <div className="bg-hero min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-ink">Responsible pricing</p>
          <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">
            Even the smallest spaza in Hibiscus Coast can afford it.
          </h1>
          <p className="mt-4 text-muted-foreground">
            1 chip sale = covered. Pick the plan that matches how busy your shop chat gets.
          </p>
          <p className="mt-3 inline-block rounded-full bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground">
            🎉 Every paid plan includes a 30-day free trial. No payment is needed to start.
          </p>
        </div>
        <div className="mt-16 lg:px-6">
          <PricingCards />
        </div>
        <div className="mx-auto mt-20 max-w-3xl rounded-3xl bg-ink p-8 text-ink-foreground">
          <h2 className="text-2xl font-bold">Does R100 actually pay for itself?</h2>
          <p className="mt-3 text-ink-foreground/80">{profitStory("hustler").text}</p>
          <p className="mt-2 text-ink-foreground/80">
            On Growth: {profitStory("growth").text}
          </p>
        </div>
      </main>
    </div>
  );
}
