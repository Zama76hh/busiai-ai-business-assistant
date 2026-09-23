import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
      <span className="grid size-8 place-items-center rounded-xl bg-ink text-primary">
        <MessageCircle className="size-4" />
      </span>
      <span>
        busi<span className="rounded-md bg-primary px-1 text-primary-foreground">AI</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link
            to={signedIn ? "/chats" : "/shops"}
            className="flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
            activeProps={{ className: "flex items-center gap-1 text-sm font-semibold text-foreground" }}
          >
            <MessageCircle className="size-4" /> {signedIn ? "Chats" : "Find a shop"}
          </Link>
          <Link
            to="/pricing"
            className="hidden text-sm font-semibold text-muted-foreground hover:text-foreground sm:inline"
            activeProps={{ className: "hidden text-sm font-semibold text-foreground sm:inline" }}
          >
            Pricing
          </Link>
          {signedIn ? (
            <>
              <Button asChild size="sm">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <Button size="sm" variant="ghost" onClick={signOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Start free
                </Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
