import {
  Store,
  Scissors,
  Shirt,
  Home,
  UtensilsCrossed,
  Hammer,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type BusinessTypeSlug =
  | "spaza"
  | "salon"
  | "laundry"
  | "property"
  | "food"
  | "hardware"
  | "custom";

export interface BusinessType {
  slug: BusinessTypeSlug;
  name: string;
  nameZu: string;
  icon: LucideIcon;
  /** What the owner calls the things they sell */
  itemNoun: string;
  itemNounSingular: string;
  /** Label + placeholder for the third "detail" field */
  detailLabel: string;
  detailPlaceholder: string;
  namePlaceholder: string;
  pricePlaceholder: string;
  samples: { name: string; price: number; detail: string }[];
  /** What the AI is told it is */
  aiRole: string;
  /** What a customer request looks like */
  demoQuestion: string;
  demoAnswer: string;
}

export const BUSINESS_TYPES: BusinessType[] = [
  {
    slug: "spaza",
    name: "Spaza / Kota Shop",
    nameZu: "Isitolo / Kota",
    icon: Store,
    itemNoun: "Products",
    itemNounSingular: "product",
    detailLabel: "Stock note",
    detailPlaceholder: "In stock",
    namePlaceholder: "Bread",
    pricePlaceholder: "18",
    samples: [
      { name: "Bread", price: 18, detail: "In stock" },
      { name: "Paraffin 1L", price: 30, detail: "In stock" },
      { name: "Kota Special", price: 35, detail: "In stock" },
    ],
    aiRole: "spaza / kota shop",
    demoQuestion: "Still open? 2 kota special pls",
    demoAnswer: "Yebo! 2× Special = R60. Collect in 15 min?",
  },
  {
    slug: "salon",
    name: "Salon / Barber",
    nameZu: "Isalon / Umgundi",
    icon: Scissors,
    itemNoun: "Services",
    itemNounSingular: "service",
    detailLabel: "How long it takes",
    detailPlaceholder: "30 min",
    namePlaceholder: "Haircut",
    pricePlaceholder: "80",
    samples: [
      { name: "Haircut", price: 80, detail: "30 min" },
      { name: "Braids", price: 250, detail: "2 hrs" },
      { name: "Wash & blow", price: 120, detail: "45 min" },
    ],
    aiRole: "salon / barber shop",
    demoQuestion: "Ninayo i-slot for braids tomorrow?",
    demoAnswer: "Yebo! Braids R250 (2 hrs). 09:00, 12:00 or 15:00?",
  },
  {
    slug: "laundry",
    name: "Dry Cleaning / Laundry",
    nameZu: "Ukuwasha izingubo",
    icon: Shirt,
    itemNoun: "Items",
    itemNounSingular: "item",
    detailLabel: "Turnaround",
    detailPlaceholder: "2 days",
    namePlaceholder: "Shirt",
    pricePlaceholder: "35",
    samples: [
      { name: "Shirt", price: 35, detail: "2 days" },
      { name: "Suit", price: 120, detail: "3 days" },
      { name: "Blanket", price: 80, detail: "3 days" },
    ],
    aiRole: "dry cleaning and laundry business",
    demoQuestion: "How much for a suit, and ready when?",
    demoAnswer: "Suit R120, ready in 3 days. Drop off today?",
  },
  {
    slug: "property",
    name: "Property / Rentals",
    nameZu: "Izindlu / Iqashwa",
    icon: Home,
    itemNoun: "Listings",
    itemNounSingular: "listing",
    detailLabel: "Deposit & location",
    detailPlaceholder: "Deposit R3500 · Port Shepstone",
    namePlaceholder: "2 bedroom flat",
    pricePlaceholder: "3500",
    samples: [
      { name: "Bachelor flat", price: 2500, detail: "Deposit R2500 · Margate" },
      { name: "2 bedroom flat", price: 3500, detail: "Deposit R3500 · Port Shepstone" },
      { name: "Room with own entrance", price: 1800, detail: "Deposit R1800 · Hibberdene" },
    ],
    aiRole: "property rental agency",
    demoQuestion: "Any 2 bedroom available?",
    demoAnswer: "Yebo — 2 bed in Port Shepstone, R3500 + deposit. Viewing Sat 10:00?",
  },
  {
    slug: "food",
    name: "Fast Food / Restaurant",
    nameZu: "Ukudla okusheshayo",
    icon: UtensilsCrossed,
    itemNoun: "Dishes",
    itemNounSingular: "dish",
    detailLabel: "Extras",
    detailPlaceholder: "+ chips R15",
    namePlaceholder: "Quarter chicken",
    pricePlaceholder: "65",
    samples: [
      { name: "Quarter chicken & chips", price: 65, detail: "+ extra chips R15" },
      { name: "Burger", price: 55, detail: "+ cheese R8" },
      { name: "Full house kota", price: 45, detail: "+ russian R12" },
    ],
    aiRole: "fast food restaurant",
    demoQuestion: "Do you deliver? Burger please",
    demoAnswer: "Burger R55. Collect in 20 min or delivery in Shelly Beach R20?",
  },
  {
    slug: "hardware",
    name: "Hardware / General Store",
    nameZu: "Isitolo sezimpahla",
    icon: Hammer,
    itemNoun: "Items",
    itemNounSingular: "item",
    detailLabel: "Stock note",
    detailPlaceholder: "12 left",
    namePlaceholder: "Cement 50kg",
    pricePlaceholder: "120",
    samples: [
      { name: "Cement 50kg", price: 120, detail: "20 bags in stock" },
      { name: "Paint 5L white", price: 320, detail: "In stock" },
      { name: "Wheelbarrow", price: 650, detail: "3 left" },
    ],
    aiRole: "hardware and general store",
    demoQuestion: "Nina ne cement? How much?",
    demoAnswer: "Yebo, 50kg cement R120, 20 bags in stock. How many?",
  },
  {
    slug: "custom",
    name: "Custom Business",
    nameZu: "Ibhizinisi lakho",
    icon: Sparkles,
    itemNoun: "Products & services",
    itemNounSingular: "item",
    detailLabel: "Extra detail",
    detailPlaceholder: "Anything the customer should know",
    namePlaceholder: "What you sell",
    pricePlaceholder: "100",
    samples: [],
    aiRole: "small business",
    demoQuestion: "Hi, are you open? How much?",
    demoAnswer: "Yebo! Here's our price list — what do you need?",
  },
];

export const DEFAULT_TYPE = BUSINESS_TYPES[0] as BusinessType;

export function getBusinessType(slug: string | null | undefined): BusinessType {
  return BUSINESS_TYPES.find((t) => t.slug === slug) ?? DEFAULT_TYPE;
}

export type AiLanguage = "zu" | "en" | "both";

export const AI_LANGUAGES: { value: AiLanguage; label: string; sub: string }[] = [
  { value: "zu", label: "IsiZulu only", sub: "Iphendula ngesiZulu kuphela" },
  { value: "en", label: "English only", sub: "Replies in English only" },
  { value: "both", label: "Both (recommended)", sub: "Zulu + English mix, like real customers talk" },
];
