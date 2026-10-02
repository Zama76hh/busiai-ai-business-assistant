import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, MessageCircle, ShoppingBag, Wallet } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { PricingCards } from "@/components/PricingCards";
import { Button } from "@/components/ui/button";
import { profitStory } from "@/lib/plans";
import heroImg from "@/assets/hero-kota-busiai.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "busiAI — AI customer replies for spaza & kota shops, from R100/month" },
      { name: "description", content: "busiAI answers your customers in your own busiAI chat 24/7, takes orders and tracks sales. Free to start, Hustler R100, Growth R199, Empire R399." },
      { property: "og:title", content: "busiAI — your shop never misses an order" },
      { property: "og:description", content: "AI replies for township shops. Free to start, first paid plan only R100/month." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const hustler = profitStory("hustler");
  return (
    <div className="bg-hero min-h-screen">
      <SiteHeader />

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 lg:grid-cols-2 lg:pt-20">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-ink">
            <MessageCircle className="size-3" /> New: Hustler plan, only R100/month
          </span>
          <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] sm:text-6xl">
            Your shop never misses a <span className="text-gradient-green">customer order</span> again.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            busiAI replies to customers 24/7, takes kota and chip orders, and shows you what you sold — even after 8pm when you've locked up.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="xl" variant="plan-solid">
              <Link to="/auth" search={{ mode: "signup" }}>Start free — 50 replies</Link>
            </Button>
            <Button asChild size="xl" variant="outline">
              <Link to="/pricing">See plans</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">1 chip sale covers the R100 plan. No card needed to start.</p>
        </div>
        <div className="animate-rise relative" style={{ animationDelay: "150ms" }}>
          <img
            src={heroImg}
            alt="Kota shop owner showing the busiAI chat on her phone"
            width={1280}
            height={960}
            className="aspect-[4/3] w-full rounded-3xl object-cover shadow-card"
          />
          <div className="absolute -bottom-5 left-4 rounded-2xl border bg-card p-3 text-sm shadow-card sm:left-8">
            <p className="text-xs text-muted-foreground">20:47 · customer</p>
            <p className="font-semibold">"Still open? 2 kota special pls"</p>
            <p className="mt-1 text-xs text-ink">busiAI: Yebo! 2× Special = R60. Collect in 15 min?</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Clock, title: "Replies after hours", body: "Customers message at night. busiAI answers, you cash in tomorrow." },
            { icon: ShoppingBag, title: "Orders in one place", body: "Every chat order lands on your orders page — no scrolling chats." },
            { icon: Wallet, title: "Know your money", body: "Sales today, this week, all-time. Simple numbers, no spreadsheets." },
          ].map((f) => (
            <div key={f.title} className="rounded-3xl border bg-card p-6 shadow-card">
              <f.icon className="size-6 text-ink" />
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-ink">Pricing</p>
          <h2 className="mt-2 text-4xl font-extrabold">Priced for the smallest spaza.</h2>
          <p className="mt-3 text-muted-foreground">{hustler.text}</p>
        </div>
        <div className="mt-16 lg:px-6">
          <PricingCards />
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        busiAI · Made for Hibiscus Coast hustlers · Payments by PayShap
        <p className="mt-2 text-sm font-semibold text-foreground">Need help? Call or SMS <a href="tel:0711765807" className="underline">071 176 5807</a></p>
      </footer>
    </div>
  );
}
