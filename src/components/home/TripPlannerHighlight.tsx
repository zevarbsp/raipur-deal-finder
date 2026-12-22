import { Link } from "@tanstack/react-router";
import { Sparkles, MapPin } from "lucide-react";
import tripBg from "@/assets/trip-planner-bg.jpg";

export function TripPlannerHighlight() {
  return (
    <section className="px-4 md:px-6">
      <div
        className="relative isolate overflow-hidden rounded-[24px] p-6 text-white shadow-[0_20px_60px_-20px_rgba(79,70,229,0.55)] sm:p-8"
      >
        <img src={tripBg} alt="" aria-hidden loading="lazy" decoding="async"
          className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-indigo-600/85 via-violet-700/80 to-violet-600/85" />
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-20 -bottom-24 size-64 rounded-full bg-fuchsia-300/20 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur">
              <Sparkles className="size-3.5" aria-hidden />
              AI Trip Planner
            </div>
            <h2 className="text-balance text-2xl font-black leading-[1.15] tracking-tight sm:text-3xl">
              <span aria-hidden>🧳 </span>Plan Your Perfect Trip with AI
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/85">
              Personalized itineraries with places, food and stays around Raipur.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              to="/trip-planner"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-900/20 transition hover:bg-white/95"
            >
              <Sparkles className="size-4" aria-hidden /> Plan My Trip
            </Link>
            <Link
              to="/places"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
            >
              <MapPin className="size-4" aria-hidden /> Explore Places
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}