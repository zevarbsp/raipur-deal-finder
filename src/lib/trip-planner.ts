import type { GuideMerchant, GuidePlace } from "@/lib/raipur-guide.functions";

export const TRIP_TYPES = [
  { id: "one-day", label: "One Day Trip", icon: "🌅" },
  { id: "weekend", label: "Weekend Trip", icon: "🎡" },
  { id: "family", label: "Family Trip", icon: "👨‍👩‍👧" },
  { id: "couple", label: "Couple Trip", icon: "💑" },
  { id: "friends", label: "Friends Trip", icon: "🎉" },
  { id: "solo", label: "Solo Trip", icon: "🚶" },
  { id: "adventure", label: "Adventure Trip", icon: "🏞" },
  { id: "religious", label: "Religious Trip", icon: "🛕" },
  { id: "luxury", label: "Luxury Trip", icon: "✨" },
  { id: "budget", label: "Budget Trip", icon: "💰" },
  { id: "kids", label: "Kids Trip", icon: "🧒" },
  { id: "senior", label: "Senior Citizen Trip", icon: "🧓" },
  { id: "photography", label: "Photography Trip", icon: "📸" },
  { id: "food", label: "Food Trip", icon: "🍽" },
  { id: "shopping", label: "Shopping Trip", icon: "🛍" },
] as const;

export type TripTypeId = (typeof TRIP_TYPES)[number]["id"];

export type TripAnswers = {
  tripType: TripTypeId;
  destination: string;
  origin: string;
  budget: number;
  adults: number;
  children: number;
  durationDays: number;
  vehicle: "car" | "bike" | "public";
  tier: "budget" | "standard" | "luxury";
  cuisine?: string;
  hotelRequired: boolean;
  shopping: boolean;
  adventure: boolean;
};

export type ItineraryStopKind =
  | "morning"
  | "breakfast"
  | "fuel"
  | "sightseeing"
  | "lunch"
  | "shopping"
  | "tea"
  | "sunset"
  | "dinner"
  | "hotel"
  | "night"
  | "return";

export type ItineraryStop = {
  kind: ItineraryStopKind;
  time: string;
  title: string;
  note: string;
  place?: GuidePlace | null;
  merchant?: GuideMerchant | null;
};

export type TripCost = {
  fuel: number;
  hotel: number;
  food: number;
  entry: number;
  parking: number;
  shopping: number;
  misc: number;
  total: { budget: number; standard: number; luxury: number };
  currency: "INR";
};

export type TripWeather = {
  temperature: number | null;
  condition: string | null;
  rainChance: number | null;
  sunrise: string | null;
  sunset: string | null;
  bestTimeToLeave: string | null;
};

export type TripAlert = { level: "info" | "warn" | "danger"; message: string };

export type TripPlan = {
  id: string;
  slug: string;
  title: string;
  tripType: TripTypeId;
  destination: string;
  params: TripAnswers;
  itinerary: ItineraryStop[];
  cost: TripCost;
  weather: TripWeather | null;
  alerts: TripAlert[];
  placesCovered: GuidePlace[];
  merchantsCovered: GuideMerchant[];
  coverImageUrl: string | null;
  totalDistanceKm: number;
  createdAt: string;
};

export const DEFAULT_ANSWERS: TripAnswers = {
  tripType: "one-day",
  destination: "",
  origin: "Raipur",
  budget: 5000,
  adults: 2,
  children: 0,
  durationDays: 1,
  vehicle: "car",
  tier: "standard",
  cuisine: "any",
  hotelRequired: false,
  shopping: true,
  adventure: false,
};

export const TIER_RATES = {
  budget: { hotel: 1200, mealPerPerson: 150, fuelPerLitre: 105 },
  standard: { hotel: 3000, mealPerPerson: 400, fuelPerLitre: 105 },
  luxury: { hotel: 7000, mealPerPerson: 900, fuelPerLitre: 105 },
} as const;

export const VEHICLE_MILEAGE = { car: 15, bike: 45, public: 0 } as const;

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function estimateCost(
  answers: TripAnswers,
  distanceKm: number,
  entryFeeTotal: number,
): TripCost {
  const tier = TIER_RATES[answers.tier];
  const mileage = VEHICLE_MILEAGE[answers.vehicle] || 15;
  const fuel =
    answers.vehicle === "public"
      ? Math.round(distanceKm * 3)
      : Math.round((distanceKm * 2 * tier.fuelPerLitre) / mileage);
  const nights = Math.max(0, answers.durationDays - 1);
  const hotel = answers.hotelRequired ? nights * tier.hotel : 0;
  const heads = answers.adults + answers.children * 0.5;
  const meals = answers.durationDays * 3;
  const food = Math.round(heads * meals * tier.mealPerPerson);
  const parking = answers.vehicle === "public" ? 0 : answers.durationDays * 50;
  const shopping = answers.shopping ? Math.round(answers.budget * 0.15) : 0;
  const misc = Math.round(answers.durationDays * 200);
  const total = fuel + hotel + food + entryFeeTotal + parking + shopping + misc;

  return {
    fuel,
    hotel,
    food,
    entry: entryFeeTotal,
    parking,
    shopping,
    misc,
    currency: "INR",
    total: {
      budget: Math.round(total * 0.7),
      standard: total,
      luxury: Math.round(total * 1.6),
    },
  };
}

export function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export const STOP_META: Record<
  ItineraryStopKind,
  { label: string; emoji: string; time: string }
> = {
  morning: { label: "Morning", emoji: "🌅", time: "06:30" },
  breakfast: { label: "Breakfast", emoji: "🥐", time: "08:00" },
  fuel: { label: "Fuel Stop", emoji: "⛽", time: "09:00" },
  sightseeing: { label: "Sightseeing", emoji: "🏞", time: "10:30" },
  lunch: { label: "Lunch", emoji: "🍛", time: "13:30" },
  shopping: { label: "Shopping", emoji: "🛍", time: "15:30" },
  tea: { label: "Tea / Cafe", emoji: "☕", time: "17:00" },
  sunset: { label: "Sunset Point", emoji: "🌇", time: "18:15" },
  dinner: { label: "Dinner", emoji: "🍽", time: "20:00" },
  hotel: { label: "Hotel Check-in", emoji: "🏨", time: "21:30" },
  night: { label: "Night Activities", emoji: "🌙", time: "22:15" },
  return: { label: "Return", emoji: "🏠", time: "23:30" },
};