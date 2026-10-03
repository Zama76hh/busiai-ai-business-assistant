import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LocateFixed, MessageCircle, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { Input } from "@/components/ui/input";
import { getBusinessType } from "@/lib/business-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shops")({
  head: () => ({
    meta: [
      { title: "Find a shop to chat with — busiAI" },
      { name: "description", content: "Search spazas, salons, laundries and more near you, then chat and order straight from your phone." },
      { property: "og:title", content: "Find a shop to chat with — busiAI" },
      { property: "og:description", content: "Search local businesses and chat to order on busiAI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShopsPage,
});

type Shop = { id: string; slug: string | null; name: string; business_type: string | null; location: string | null; is_open: boolean };

function ShopsPage() {
  const [q, setQ] = useState("");
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [area, setArea] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocError("Your phone does not support location. Type your area instead.");
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=14`,
            { headers: { Accept: "application/json" } },
          );
          const json = await res.json();
          const a = json.address ?? {};
          const detected: string =
            a.town ?? a.village ?? a.city ?? a.municipality ?? a.suburb ?? a.neighbourhood ?? a.county ?? "";
          if (detected) {
            setArea(detected);
            setQ(detected);
          } else {
            setLocError("Could not find your area name. Type your area instead.");
          }
        } catch {
          setLocError("Could not find your area. Type your area instead.");
        }
        setLocating(false);
      },
      () => {
        setLocError("Location was blocked. Allow location or type your area.");
        setLocating(false);
      },
      { timeout: 10000 },
    );
  };

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const base = () =>
        supabase
          .from("businesses")
          .select("id, slug, name, business_type, location, is_open")
          .not("slug", "is", null)
          .order("name")
          .limit(50);
      const term = q.trim().replace(/[%,()]/g, "");
      let query = base();
      if (term) query = query.or(`name.ilike.%${term}%,location.ilike.%${term}%`);
      let { data } = await query;
      // If a detected area matched nothing, show all shops instead of an empty list
      if (area && !data?.length) {
        const all = await base();
        data = all.data;
      }
      setShops((data as Shop[]) ?? []);
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q, area]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-3xl font-extrabold">Find a shop</h1>
        <p className="mt-1 text-muted-foreground">Thola isitolo — search by name or area, then tap to chat.</p>
        <div className="relative mt-5">
          <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-14 rounded-2xl pl-12 text-base" placeholder="e.g. shop name or Port Shepstone" value={q} onChange={(e) => { setQ(e.target.value); setArea(null); }} />
        </div>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="mt-3 flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold hover:bg-secondary/70 disabled:opacity-60"
        >
          <LocateFixed className={cn("size-4", locating && "animate-spin")} />
          {locating ? "Finding your area…" : area ? `Showing shops near ${area}` : "Use my location"}
        </button>
        {locError && <p className="mt-2 text-sm text-destructive">{locError}</p>}
        {area && !loading && shops.length > 0 && !shops.some((s) => s.location?.toLowerCase().includes(area.toLowerCase())) && (
          <p className="mt-4 text-sm text-muted-foreground">No shops in {area} yet — here are all shops on busiAI.</p>
        )}
        <ul className="mt-5 space-y-2">
          {shops.map((s) => (
            <li key={s.id}>
              <Link to="/s/$slug" params={{ slug: s.slug! }} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-card hover:bg-secondary">
                <span className="min-w-0">
                  <span className="block truncate font-display text-lg font-extrabold">{s.name}</span>
                  <span className="text-sm text-muted-foreground">
                    <span className={cn("mr-1 inline-block size-2 rounded-full", s.is_open ? "bg-success" : "bg-destructive")} />
                    {s.is_open ? "Open" : "Closed"} · {s.business_type ? getBusinessType(s.business_type).name : "Business"}
                    {s.location ? ` · ${s.location}` : ""}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-2 text-sm font-bold text-primary-foreground">
                  <MessageCircle className="size-4" /> Chat
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {!loading && !shops.length && <p className="mt-8 text-center text-muted-foreground">No shops found. Try another name or area.</p>}
      </main>
    </div>
  );
}
