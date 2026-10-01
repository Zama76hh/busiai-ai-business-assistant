import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PayShapDialog } from "@/components/PayShapDialog";
import { PLANS, formatRand, type Plan, type PlanTier } from "@/lib/plans";
import { cn } from "@/lib/utils";

interface Props {
  currentPlan?: PlanTier;
  /** When set, paid buttons open the PayShap popup instead of routing to /auth */
  checkout?: boolean;
}

export function PricingCards({ currentPlan, checkout }: Props) {
  const [paying, setPaying] = useState<Exclude<PlanTier, "free"> | null>(null);
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 lg:items-center">
      {PLANS.map((plan, i) => (
        <PlanCard
          key={plan.tier}
          plan={plan}
          index={i}
          current={currentPlan === plan.tier}
          checkout={checkout}
          onPay={setPaying}
        />
      ))}
      <PayShapDialog tier={paying} onOpenChange={(o) => !o && setPaying(null)} />
    </div>
  );
}

function PlanCard({
  plan,
  index,
  current,
  checkout,
  onPay,
}: {
  plan: Plan;
  index: number;
  current: boolean;
  checkout?: boolean | undefined;
  onPay: (t: Exclude<PlanTier, "free">) => void;
}) {
  const popular = plan.popular;
  const tier = plan.tier;

  const cta = current ? (
    <Button variant="plan-free" className="w-full" disabled>
      Your current plan
    </Button>
  ) : checkout && tier !== "free" ? (
    <Button variant={plan.button} size={popular ? "lg" : "default"} className="w-full" onClick={() => onPay(tier)}>
      {plan.cta}
    </Button>
  ) : (
    <Button asChild variant={plan.button} size={popular ? "lg" : "default"} className="w-full">
      <Link to="/auth" search={{ plan: plan.tier }}>
        {plan.cta}
      </Link>
    </Button>
  );

  return (
    <article
      style={{ animationDelay: `${index * 80}ms` }}
      className={cn(
        "animate-rise relative flex flex-col rounded-3xl border bg-card p-6 shadow-card",
        popular &&
          "animate-pulse-border z-10 border-2 border-primary p-7 lg:scale-[1.2] lg:origin-center",
      )}
    >
      {popular && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground shadow-glow">
          Most Popular
        </span>
      )}
      <header>
        <h3 className="font-display text-xl font-bold">{plan.name}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{plan.tagline}</p>
        <div className="mt-4 flex items-end gap-1">
          <span className={cn("font-display font-extrabold leading-none", popular ? "text-5xl" : "text-4xl")}>
            {formatRand(plan.price)}
          </span>
          <span className="pb-1 text-sm text-muted-foreground">/month</span>
        </div>
        {popular && (
          <p className="mt-2 text-xs font-semibold text-ink">
            3× the replies of Hustler for only R99 more
          </p>
        )}
      </header>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className={cn("mt-0.5 size-4 shrink-0", popular ? "text-ink" : "text-muted-foreground")} />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6">{cta}</div>
    </article>
  );
}
