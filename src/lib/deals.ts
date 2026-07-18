import heroCafe from "@/assets/hero-cafe.jpg";
import dealSpa from "@/assets/deal-spa.jpg";
import dealBurger from "@/assets/deal-burger.jpg";
import dealSalon from "@/assets/deal-salon.jpg";
import dealGym from "@/assets/deal-gym.jpg";
import dealPizza from "@/assets/deal-pizza.jpg";

export type Deal = {
  slug: string;
  merchant: string;
  category: "Food & Drink" | "Wellness" | "Fitness" | "Shopping";
  neighborhood: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  headline: string;
  offerPct: number;
  priceNow: number;
  priceWas: number;
  image: string;
  editorsChoice?: boolean;
  perks: string[];
  terms: string[];
  address: string;
  hours: string;
};

export const CATEGORIES = [
  "All Deals",
  "Food & Drink",
  "Wellness",
  "Fitness",
  "Shopping",
] as const;

export const DEALS: Deal[] = [
  {
    slug: "the-local-brew",
    merchant: "The Local Brew",
    category: "Food & Drink",
    neighborhood: "Shankar Nagar",
    distanceKm: 1.4,
    rating: 4.9,
    reviewCount: 842,
    headline: "Flat 25% off total bill",
    offerPct: 25,
    priceNow: 600,
    priceWas: 800,
    image: heroCafe,
    editorsChoice: true,
    perks: [
      "Valid on food & non-alcoholic beverages",
      "Dine-in and takeaway both eligible",
      "Complimentary filter coffee refill",
    ],
    terms: [
      "Not valid on public holidays",
      "Cannot be combined with other offers",
      "One coupon per table per visit",
    ],
    address: "1st Floor, Ravi Bhawan, Shankar Nagar, Raipur",
    hours: "9:00 AM – 11:00 PM",
  },
  {
    slug: "aura-day-spa",
    merchant: "Aura Day Spa",
    category: "Wellness",
    neighborhood: "Civil Lines",
    distanceKm: 1.2,
    rating: 4.8,
    reviewCount: 314,
    headline: "40% off full-body Abhyangam",
    offerPct: 40,
    priceNow: 1440,
    priceWas: 2400,
    image: dealSpa,
    perks: [
      "60-minute Ayurvedic oil massage",
      "Complimentary herbal steam (15 min)",
      "Fresh linens and disposable innerwear",
    ],
    terms: [
      "Appointment mandatory",
      "Valid all days except Sunday",
      "Redeem within 30 days of claiming",
    ],
    address: "3rd Floor, Magneto Mall, Civil Lines, Raipur",
    hours: "10:00 AM – 9:00 PM",
  },
  {
    slug: "the-patty-shop",
    merchant: "The Patty Shop",
    category: "Food & Drink",
    neighborhood: "Telibandha",
    distanceKm: 0.8,
    rating: 4.6,
    reviewCount: 512,
    headline: "15% off — Smash burger combos",
    offerPct: 15,
    priceNow: 722,
    priceWas: 850,
    image: dealBurger,
    perks: [
      "Any combo: burger + fries + drink",
      "Free upgrade to loaded fries",
    ],
    terms: ["Dine-in only", "Not valid on delivery aggregators"],
    address: "Ground Floor, VIP Road, Telibandha, Raipur",
    hours: "12:00 PM – 12:00 AM",
  },
  {
    slug: "grooming-studio",
    merchant: "The Grooming Studio",
    category: "Wellness",
    neighborhood: "Shankar Nagar",
    distanceKm: 2.4,
    rating: 4.7,
    reviewCount: 421,
    headline: "Flat ₹299 signature haircut",
    offerPct: 30,
    priceNow: 299,
    priceWas: 449,
    image: dealSalon,
    perks: ["Consultation + wash + cut + style", "Neck & shoulder massage"],
    terms: ["Prior appointment required", "Weekdays only"],
    address: "2nd Floor, VIP Estate, Shankar Nagar, Raipur",
    hours: "10:00 AM – 8:30 PM",
  },
  {
    slug: "iron-works-fitness",
    merchant: "Iron Works Fitness",
    category: "Fitness",
    neighborhood: "Telibandha",
    distanceKm: 0.8,
    rating: 4.5,
    reviewCount: 189,
    headline: "Monthly pass at ₹1,999",
    offerPct: 20,
    priceNow: 1999,
    priceWas: 2499,
    image: dealGym,
    perks: [
      "Unlimited access, all equipment",
      "1 complimentary PT session",
      "Locker + towel included",
    ],
    terms: ["First-time members only", "Valid ID mandatory"],
    address: "Pandri Main Road, Telibandha, Raipur",
    hours: "5:00 AM – 11:00 PM",
  },
  {
    slug: "crust-foundry",
    merchant: "The Crust Foundry",
    category: "Food & Drink",
    neighborhood: "Pandri",
    distanceKm: 2.5,
    rating: 4.5,
    reviewCount: 267,
    headline: "Buy 1 get 1 on all pizzas",
    offerPct: 50,
    priceNow: 499,
    priceWas: 998,
    image: dealPizza,
    perks: ["Any medium pizza, any topping", "Free garlic bread on orders ₹800+"],
    terms: ["Dine-in only", "Valid Mon–Thu"],
    address: "Pandri Market, Raipur",
    hours: "12:00 PM – 11:00 PM",
  },
];

export const NEIGHBORHOODS = [
  { name: "Civil Lines", count: 124 },
  { name: "Shankar Nagar", count: 89 },
  { name: "Telibandha", count: 56 },
  { name: "Pandri", count: 42 },
  { name: "VIP Road", count: 38 },
  { name: "Kabir Nagar", count: 21 },
];

export function getDealBySlug(slug: string): Deal | undefined {
  return DEALS.find((d) => d.slug === slug);
}

export function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}