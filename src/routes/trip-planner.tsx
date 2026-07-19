import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Sparkles, MapPin, Wand2, Route as RouteIcon, PartyPopper, Star } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export const Route = createFileRoute("/trip-planner")({
  head: () => ({
    meta: [
      { title: "AI Trip Planner — Raipur Deal" },
      {
        name: "description",
        content:
          "Plan your perfect trip in and around Raipur with AI. Get personalized itineraries with places, hotels, restaurants, shopping and offers in one tap.",
      },
      { property: "og:title", content: "AI Trip Planner — Raipur Deal" },
      {
        property: "og:description",
        content:
          "Personalized AI-powered itineraries for Raipur: places, food, stays and hidden gems tailored to your trip type.",
      },
    ],
  }),
  errorComponent: () => (
    <AppShell>
      <div className="p-6 text-sm text-muted-foreground">Could not load Trip Planner. Please retry.</div>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell>
      <div className="p-6">Not found</div>
    </AppShell>
  ),
  component: TripPlannerPage,
});

const TRIP_CHIPS = [
  { emoji: "❤️", label: "Couple Trip" },
  { emoji: "👨‍👩‍👧", label: "Family Trip" },
  { emoji: "👨", label: "Friends Trip" },
  { emoji: "🌿", label: "Nature" },
  { emoji: "⛩", label: "Temple Tour" },
  { emoji: "🍽", label: "Food Tour" },
  { emoji: "🛍", label: "Shopping" },
  { emoji: "📸", label: "Photography" },
  { emoji: "🎢", label: "Adventure" },
  { emoji: "🏕", label: "Weekend Getaway" },
] as const;

const STEPS = [
  { icon: Wand2, title: "Choose your trip type", copy: "Family, couple, adventure, temple, food & more." },
  { icon: Sparkles, title: "AI creates your itinerary", copy: "Hand-picked places, hotels, food & offers around you." },
  { icon: RouteIcon, title: "Explore, book & enjoy", copy: "Call, WhatsApp or open Maps — all in one tap." },
];

const AI_FEATURES = [
  "Places", "Hotels", "Restaurants", "Shopping", "Cafes",
  "Fuel Stations", "Parking", "Nearby Businesses", "Current Offers",
  "Weather", "Estimated Budget", "Maps",
];

function openTripPlanner() {
  window.dispatchEvent(new CustomEvent("rd:guide:open", { detail: { trip: true } }));
}

function TripPlannerPage() {
  return (
    <AppShell>
      <div className="space-y-6 px-4 pt-6 md:px-6">
        <div
          className="relative isolate overflow-hidden rounded-[24px] p-6 text-white shadow-[0_20px_60px_-20px_rgba(79,70,229,0.55)] sm:p-10"
          style={{ background: "linear-gradient(135deg,#4F46E5 0%,#6D28D9 55%,#7C3AED 100%)" }}
        >
          <Skyline />
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-white/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -right-20 top-10 size-72 rounded-full bg-fuchsia-300/20 blur-3xl" />

          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur">
                <Sparkles className="size-3.5" aria-hidden />
                AI Trip Planner
              </div>
              <h1 className="text-balance text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl md:text-5xl">
                <span aria-hidden>🧳 </span>Plan Your Perfect Trip with AI
              </h1>
              <p className="mt-3 max-w-xl text-sm text-white/85 sm:text-base">
                Discover the best places, restaurants, hotels, shopping and hidden gems in Raipur
                with your personal AI travel planner.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={openTripPlanner}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-900/20 transition hover:bg-white/95 sm:text-base"
                >
                  <Sparkles className="size-4" aria-hidden /> Plan My Trip
                </motion.button>
                <Link
                  to="/places"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-base"
                >
                  <MapPin className="size-4" aria-hidden /> Explore Places
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                {TRIP_CHIPS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={openTripPlanner}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:text-sm"
                  >
                    <span aria-hidden>{c.emoji}</span>
                    {c.label}
                  </button>
                ))}
              </div>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/85 sm:text-sm">
                {[
                  "Thousands of places to explore",
                  "Verified local businesses",
                  "Smart AI recommendations",
                ].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <Star className="size-3.5 fill-amber-300 text-amber-300" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <div className="rounded-3xl border border-white/25 bg-white/12 p-5 backdrop-blur-xl sm:p-6">
                <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">
                  <PartyPopper className="size-3.5" aria-hidden /> How it works
                </div>
                <ol className="space-y-3">
                  {STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-3 rounded-2xl border border-white/15 bg-white/10 p-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm">
                        <s.icon className="size-4" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-white/70">
                          Step {i + 1}
                        </p>
                        <p className="text-sm font-semibold text-white">{s.title}</p>
                        <p className="text-xs text-white/75">{s.copy}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 border-t border-white/15 pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
                    AI recommends automatically
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {AI_FEATURES.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white/95"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Skyline() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 220"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-25 sm:h-48"
    >
      <defs>
        <linearGradient id="rd-tp-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g fill="url(#rd-tp-sky)">
        <path d="M120 220 L120 150 L150 110 L180 150 L180 220 Z" />
        <circle cx="150" cy="100" r="8" />
        <path d="M300 220 L300 90 L340 60 L380 90 L380 220 Z" />
        <circle cx="340" cy="120" r="14" />
        <path d="M460 220 L460 140 L520 140 L520 100 L580 100 L580 220 Z" />
        <path d="M600 220 L600 120 L660 120 L660 90 L720 90 L720 220 Z" />
        <path d="M760 220 L760 150 Q820 90 880 150 L880 220 Z" />
        <path d="M920 220 L920 170 Q1000 110 1080 170 L1080 220 Z" />
        <circle cx="1140" cy="150" r="18" />
        <rect x="1136" y="150" width="8" height="70" />
      </g>
    </svg>
  );
}