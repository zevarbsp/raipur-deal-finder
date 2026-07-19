import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  Cloud, MapPin, AlertTriangle, Share2, Save, IndianRupee,
  Fuel, UtensilsCrossed, BedDouble, Ticket, ShoppingBag, Car,
  Phone, MessageCircle, Navigation, CheckCircle2, Loader2,
} from "lucide-react";
import { STOP_META, formatINR, type TripPlan } from "@/lib/trip-planner";
import { saveTripPlan } from "@/lib/trip-planner.functions";
import { cn } from "@/lib/utils";

type BuiltPlan = Omit<TripPlan, "id" | "slug" | "createdAt">;

export function TripPlanCard({ plan }: { plan: BuiltPlan }) {
  const [saved, setSaved] = useState<{ slug: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const save = useServerFn(saveTripPlan);

  async function handleSave() {
    if (saving || saved) return;
    setSaving(true);
    try {
      const r = await save({
        data: {
          title: plan.title,
          tripType: plan.tripType,
          destination: plan.destination,
          params: plan.params as unknown as Record<string, unknown>,
          itinerary: plan.itinerary as unknown as Array<Record<string, unknown>>,
          cost: plan.cost as unknown as Record<string, unknown>,
          weather: plan.weather as unknown as Record<string, unknown> | null,
          alerts: plan.alerts as unknown as Array<Record<string, unknown>>,
          placesCovered: plan.placesCovered as unknown as Array<Record<string, unknown>>,
          merchantsCovered: plan.merchantsCovered as unknown as Array<Record<string, unknown>>,
          coverImageUrl: plan.coverImageUrl,
          totalDistanceKm: plan.totalDistanceKm,
          isPublic: true,
        },
      });
      setSaved({ slug: r.slug });
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    if (!saved) await handleSave();
    const slug = saved?.slug;
    const url = slug ? `${window.location.origin}/trip/${slug}` : window.location.origin;
    const shareData = { title: plan.title, text: `Check out my Raipur trip plan: ${plan.title}`, url };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(url);
        alert("Link copied!");
      }
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm dark:border-indigo-900/40 dark:bg-neutral-900">
      {plan.coverImageUrl && (
        <div className="relative h-32 w-full overflow-hidden">
          <img src={plan.coverImageUrl} alt={plan.destination} className="h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-2 left-3 right-3 text-white">
            <div className="text-[10px] font-semibold uppercase tracking-wider opacity-90">Trip Plan</div>
            <div className="text-sm font-bold leading-tight">{plan.title}</div>
          </div>
        </div>
      )}
      <div className="space-y-3 p-3">
        {!plan.coverImageUrl && (
          <div className="text-sm font-bold text-foreground">{plan.title}</div>
        )}
        {/* summary */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat icon={<Navigation className="size-3.5" />} label="Distance" value={`${plan.totalDistanceKm} km`} />
          <Stat icon={<IndianRupee className="size-3.5" />} label="Est. Cost" value={formatINR(plan.cost.total.standard)} />
          <Stat icon={<MapPin className="size-3.5" />} label="Places" value={String(plan.placesCovered.length)} />
        </div>

        {/* weather */}
        {plan.weather && (
          <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
            <Cloud className="size-4" />
            <span>
              {plan.weather.temperature != null && `${Math.round(plan.weather.temperature)}°C · `}
              {plan.weather.condition ?? "Weather"}
              {plan.weather.bestTimeToLeave && ` · Best time to leave: ${plan.weather.bestTimeToLeave}`}
            </span>
          </div>
        )}

        {/* alerts */}
        {plan.alerts.length > 0 && (
          <div className="space-y-1">
            {plan.alerts.map((a, i) => (
              <div key={i} className={cn("flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[11px]",
                a.level === "danger" ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" :
                a.level === "warn" ? "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" :
                "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300")}>
                <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                <span>{a.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* itinerary timeline */}
        <div>
          <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Itinerary
          </div>
          <ol className="relative space-y-2 border-l border-dashed border-indigo-200 pl-3 dark:border-indigo-900/60">
            {plan.itinerary.map((s, i) => {
              const meta = STOP_META[s.kind];
              return (
                <li key={i} className="relative">
                  <span className="absolute -left-[17px] top-1 grid size-4 place-items-center rounded-full bg-white text-[10px] shadow ring-2 ring-indigo-500 dark:bg-neutral-900">
                    {meta.emoji}
                  </span>
                  <div className="rounded-lg border border-black/5 bg-neutral-50 p-2 dark:border-white/10 dark:bg-neutral-800">
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] font-semibold text-indigo-600">{s.time} · {meta.label}</div>
                    </div>
                    <div className="text-xs font-semibold text-foreground">{s.title}</div>
                    <div className="text-[11px] text-muted-foreground">{s.note}</div>
                    {s.merchant && (
                      <MerchantActions m={s.merchant} />
                    )}
                    {s.place && (
                      <div className="mt-1.5 flex gap-1.5 text-[11px]">
                        <Link to="/places/$slug" params={{ slug: s.place.slug }}
                          className="rounded-full bg-white px-2.5 py-1 font-medium text-indigo-700 shadow-sm dark:bg-neutral-900">
                          View place
                        </Link>
                        {s.place.google_maps_url && (
                          <a href={s.place.google_maps_url} target="_blank" rel="noreferrer"
                            className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-neutral-700 shadow-sm dark:bg-neutral-900 dark:text-neutral-200">
                            <Navigation className="size-3" /> Maps
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* cost breakdown */}
        <div>
          <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Estimated cost
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <CostRow icon={<Fuel className="size-3" />} label="Fuel" value={plan.cost.fuel} />
            <CostRow icon={<BedDouble className="size-3" />} label="Hotel" value={plan.cost.hotel} />
            <CostRow icon={<UtensilsCrossed className="size-3" />} label="Food" value={plan.cost.food} />
            <CostRow icon={<Ticket className="size-3" />} label="Entry" value={plan.cost.entry} />
            <CostRow icon={<Car className="size-3" />} label="Parking" value={plan.cost.parking} />
            <CostRow icon={<ShoppingBag className="size-3" />} label="Shopping" value={plan.cost.shopping} />
          </div>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-indigo-50 px-3 py-2 text-xs dark:bg-indigo-500/10">
            <span className="font-medium text-indigo-900 dark:text-indigo-200">Total ({plan.params.tier})</span>
            <span className="font-bold text-indigo-700 dark:text-indigo-200">{formatINR(plan.cost.total.standard)}</span>
          </div>
        </div>

        {/* actions */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button onClick={handleSave} disabled={saving || !!saved}
            className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-indigo-700 shadow-sm ring-1 ring-indigo-200 dark:bg-neutral-900 dark:ring-indigo-800">
            {saved ? <><CheckCircle2 className="size-3" /> Saved</> :
              saving ? <><Loader2 className="size-3 animate-spin" /> Saving</> :
              <><Save className="size-3" /> Save</>}
          </button>
          <button onClick={handleShare}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm"
            style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
            <Share2 className="size-3" /> Share
          </button>
          {saved && (
            <Link to="/trip/$slug" params={{ slug: saved.slug }}
              className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-neutral-700 shadow-sm ring-1 ring-black/10 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-white/10">
              Open page
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-black/5 bg-neutral-50 p-2 dark:border-white/10 dark:bg-neutral-800">
      <div className="mx-auto mb-0.5 flex items-center justify-center gap-1 text-indigo-600">{icon}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="text-xs font-bold text-foreground">{value}</div>
    </div>
  );
}

function CostRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-2 py-1 dark:bg-neutral-800">
      <span className="flex items-center gap-1 text-muted-foreground">{icon} {label}</span>
      <span className="font-semibold text-foreground">{formatINR(value)}</span>
    </div>
  );
}

function MerchantActions({ m }: { m: NonNullable<TripPlan["itinerary"][number]["merchant"]> }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
      <Link to="/shops/$slug" params={{ slug: m.slug }}
        className="rounded-full bg-white px-2.5 py-1 font-medium text-indigo-700 shadow-sm dark:bg-neutral-900">
        View
      </Link>
      {m.phone_e164 && (
        <a href={`tel:${m.phone_e164}`} className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-emerald-700 shadow-sm dark:bg-neutral-900">
          <Phone className="size-3" /> Call
        </a>
      )}
      {m.whatsapp_e164 && (
        <a href={`https://wa.me/${m.whatsapp_e164.replace(/^\+/, "")}`} target="_blank" rel="noreferrer"
          className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-emerald-700 shadow-sm dark:bg-neutral-900">
          <MessageCircle className="size-3" /> WhatsApp
        </a>
      )}
      {m.lat && m.lng && (
        <a href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`} target="_blank" rel="noreferrer"
          className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-neutral-700 shadow-sm dark:bg-neutral-900 dark:text-neutral-200">
          <Navigation className="size-3" /> Maps
        </a>
      )}
    </div>
  );
}
