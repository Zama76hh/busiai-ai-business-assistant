import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";

export function SplashScreen() {
  const [phase, setPhase] = useState<"shown" | "leaving" | "hidden">("shown");

  useEffect(() => {
    const leaveTimer = setTimeout(() => setPhase("leaving"), 1700);
    const hideTimer = setTimeout(() => setPhase("hidden"), 2300);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      aria-hidden
      className={`splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink ${
        phase === "leaving" ? "splash-leave" : "splash-enter"
      }`}
    >
      <div className="flex animate-splash-pop flex-col items-center">
        <span className="grid size-20 place-items-center rounded-3xl bg-primary shadow-glow">
          <MessageCircle className="size-10 text-primary-foreground" />
        </span>
        <p className="mt-6 font-display text-4xl font-extrabold text-white">
          busi
          <span className="rounded-lg bg-primary px-1.5 text-primary-foreground">AI</span>
        </p>
        <p className="mt-2 text-sm font-medium text-white/60">
          Your shop never misses an order
        </p>
      </div>
      <div className="absolute bottom-10 flex flex-col items-center gap-1 animate-splash-fade">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/40">
          Made by
        </p>
        <p className="text-sm font-bold text-white/80">
          NFJ STUDIOS <span className="text-primary">×</span> Lovable AI
        </p>
      </div>
    </div>
  );
}
