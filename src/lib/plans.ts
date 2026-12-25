export type PlanTier = "free" | "hustler" | "growth" | "empire";

export interface Plan {
  tier: PlanTier;
  name: string;
  price: number; // ZAR per month
  tagline: string;
  repliesLimit: number | null; // null = unlimited
  menuItemsLimit: number | null;
  whatsappNumbers: number;
  staffLogins: number;
  features: string[];
  cta: string;
  button: "plan-free" | "plan-outline" | "plan-solid" | "plan-dark";
  popular?: boolean;
}

export const PLANS: Plan[] = [
  {
    tier: "free",
    name: "Free",
    price: 0,
    tagline: "Forever, but limited",
    repliesLimit: 50,
    menuItemsLimit: 10,
    whatsappNumbers: 1,
    staffLogins: 0,
    features: [
      "50 replies total (lifetime)",
      "10 menu items max",
      "1 business phone number",
      '"Powered by busiAI Free" watermark on replies',
      "No orders page",
    ],
    cta: "Start free",
    button: "plan-free",
  },
  {
    tier: "hustler",
    name: "Hustler",
    price: 100,
    tagline: "For the spaza or kota shop making R500/day",
    repliesLimit: 400,
    menuItemsLimit: 50,
    whatsappNumbers: 1,
    staffLogins: 0,
    features: [
      "400 replies / month",
      "50 menu items",
      "1 business phone number",
      "No watermark",
      "Basic orders page",
      "Stats: today only",
    ],
    cta: "Start R100 plan",
    button: "plan-outline",
  },
  {
    tier: "growth",
    name: "Growth",
    price: 199,
    tagline: "Busy shop? This is the one.",
    repliesLimit: 1200,
    menuItemsLimit: null,
    whatsappNumbers: 2,
    staffLogins: 0,
    features: [
      "1,200 replies / month",
      "Unlimited menu items",
      "2 business phone numbers",
      "Full orders page + stats",
      "AI ON / OFF toggle",
    ],
    cta: "Start R199 plan",
    button: "plan-solid",
    popular: true,
  },
  {
    tier: "empire",
    name: "Empire",
    price: 399,
    tagline: "Many shops, many hands",
    repliesLimit: 4000,
    menuItemsLimit: null,
    whatsappNumbers: 5,
    staffLogins: 3,
    features: [
      "4,000 replies / month",
      "5 numbers + 3 staff logins",
      "Export orders to Excel",
      "Priority support",
    ],
    cta: "Start R399 plan",
    button: "plan-dark",
  },
];

export const getPlan = (tier: PlanTier): Plan =>
  PLANS.find((p) => p.tier === tier) ?? (PLANS[0] as Plan);

export const TRIAL_DAYS = 30;

/** Paid subscriptions get one free month; Free is already no-cost. */
export function getTrialDaysForTier(tier: PlanTier): number {
  return tier === "free" ? 0 : TRIAL_DAYS;
}

/** Days left on a paid-plan free trial (0 when expired or not on trial). */
export function trialDaysLeft(b: { subscription_status: string; subscription_expiry: string | null }): number {
  if (b.subscription_status !== "trial" || !b.subscription_expiry) return 0;
  const ms = new Date(b.subscription_expiry + "T23:59:59").getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/** The plan a shop actually gets right now — an expired trial falls back to Free. */
export function getEffectiveTier(b: { plan: PlanTier; subscription_status: string; subscription_expiry: string | null }): PlanTier {
  if (b.subscription_status === "trial" && trialDaysLeft(b) === 0) return "free";
  return b.plan;
}

export const formatRand = (n: number) =>
  `R${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}`;


/** PayShap (FNB) details — owners pay instantly from any banking app. */
export const PAYSHAP = {
  shapId: "071 176 5807",
  bank: "FNB",
};

export const KOTA_PRICE = 35;
export const AVG_ORDER_VALUE = 35;

/** Profit story for a plan: 1 extra kota per day covers it many times over. */
export function profitStory(tier: PlanTier) {
  const plan = getPlan(tier);
  const monthly = KOTA_PRICE * 30; // R1050
  const profit = monthly - plan.price;
  return {
    monthly,
    profit,
    text:
      plan.price === 0
        ? `If AI gets you 1 extra Kota per day (R${KOTA_PRICE}), that's ${formatRand(monthly)}/month — for free.`
        : `If AI gets you 1 extra Kota per day (R${KOTA_PRICE}), you make ${formatRand(monthly)}/month — you pay ${formatRand(plan.price)}, profit ${formatRand(profit)}.`,
  };
}

/**
 * checkFreeLimit: has the free plan hit its lifetime cap, and how much money
 * did after-hours messages likely cost the shop?
 */
export function checkFreeLimit(input: {
  plan: PlanTier;
  repliesUsed: number;
  repliesLimit: number | null;
  afterHoursMessages: number;
}) {
  const limitHit =
    input.repliesLimit !== null && input.repliesUsed >= input.repliesLimit;
  const lost = input.afterHoursMessages * AVG_ORDER_VALUE;
  const lostMoneyText =
    input.afterHoursMessages > 0
      ? `You had ${input.afterHoursMessages} customer${input.afterHoursMessages === 1 ? "" : "s"} message after 8pm — est. lost ${formatRand(lost)}. R100 plan would have captured them.`
      : "Customers who message after 8pm get no reply on Free. R100 plan would capture them.";
  return { limitHit, isFree: input.plan === "free", lost, lostMoneyText };
}
