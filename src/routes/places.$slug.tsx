import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft, MapPin, Clock, IndianRupee, Star, Share2, Heart, Navigation as NavIcon,
  Camera, Users, Baby, Heart as HeartIcon, Dog, Car, Info, ShieldCheck, Sparkles,
  Video, BookOpen, Utensils, Hotel as HotelIcon, ShoppingBag,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type { PlaceCard } from "@/lib/places.functions";
import {
  getPlaceBySlug,
  enrichPlaceAi,
  togglePlaceSave,
} from "@/lib/places.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/places/$slug")({
  loader: async ({ params }) => {
    const data = await getPlaceBySlug({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Place not found — Raipur Deal" }, { name: "robots", content: "noindex" }] };
    const { place, cover } = loaderData;
    const title = place.meta_title || `${place.name} — Places to Visit near Raipur | Raipur Deal`;
    const desc =
      place.meta_description ||
      (place.description ? place.description.slice(0, 155) : `Visit ${place.name} near Raipur. Timings, entry fee, directions, tips and nearby stays.`);
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `https://raipurdeal.com/places/${place.slug}` },
    ];
    if (cover) {
      meta.push({ property: "og:image", content: cover });
      meta.push({ name: "twitter:image", content: cover });
    }
    // JSON-LD TouristAttraction
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "TouristAttraction",
      name: place.name,
      description: desc,
      image: cover ? [cover] : undefined,
      address: place.address ?? undefined,
      geo: place.lat && place.lng ? { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng } : undefined,
    };
    return {
      meta,
      links: [{ rel: "canonical", href: `https://raipurdeal.com/places/${place.slug}` }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(jsonLd) },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://raipurdeal.com/" },
              { "@type": "ListItem", position: 2, name: "Places", item: "https://raipurdeal.com/places" },
              { "@type": "ListItem", position: 3, name: place.name, item: `https://raipurdeal.com/places/${place.slug}` },
            ],
          }),
        },
      ],
    };
  },
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return (
      <AppShell>
        <div className="p-6">
          <p className="text-sm text-muted-foreground">Could not load this place.</p>
          <button
            className="mt-3 rounded-full border px-4 py-1.5 text-sm"
            onClick={() => { reset(); router.invalidate(); }}
          >Retry</button>
        </div>
      </AppShell>
    );
  },
  notFoundComponent: () => (
    <AppShell>
      <div className="p-6">
        <h1 className="text-lg font-semibold">Place not found</h1>
        <Link to="/places" className="text-sm text-primary">Back to Places</Link>
      </div>
    </AppShell>
  ),
  component: PlaceDetail,
});

function PlaceDetail() {
  const { place, similar, merchants, cover } = Route.useLoaderData();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const enrich = useServerFn(enrichPlaceAi);
  const toggleSave = useServerFn(togglePlaceSave);

  const gallery: string[] = [
    ...(place.gallery ?? []),
    ...(place.images ?? []),
  ].filter(Boolean);

  const mapsHref =
    place.google_maps_url ||
    (place.lat && place.lng
      ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + " Raipur")}`);

  // Auto-trigger AI enrichment if missing
  useEffect(() => {
    if (!place.travel_guide_md || !Array.isArray(place.faqs) || place.faqs.length === 0) {
      setEnriching(true);
      enrich({ data: { slug: place.slug } })
        .then((r) => {
          if (r.ok) router.invalidate();
        })
        .catch(() => {})
        .finally(() => setEnriching(false));
    }
    // check saved state
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("saved_places")
        .select("id")
        .eq("place_id", place.id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) setSaved(true);
    })();
     
  }, [place.id]);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast("Sign in to save places");
      return;
    }
    try {
      const r = await toggleSave({ data: { placeId: place.id } });
      setSaved(r.saved);
      toast(r.saved ? "Saved to your places" : "Removed");
    } catch { toast("Could not update"); }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try { await navigator.share({ title: place.name, url }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch {}
  };

  return (
    <AppShell>
      {/* Hero */}
      <div className="relative">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          {cover ? (
            <img src={cover} alt={place.name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/30" />
          )}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 to-transparent" />
        </div>
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-4 text-white">
          <button
            onClick={() => router.history.back()}
            className="grid h-9 w-9 place-items-center rounded-full bg-black/40 backdrop-blur"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex gap-2">
            <button onClick={handleShare} className="grid h-9 w-9 place-items-center rounded-full bg-black/40 backdrop-blur" aria-label="Share">
              <Share2 className="h-4 w-4" />
            </button>
            <button onClick={handleSave} className="grid h-9 w-9 place-items-center rounded-full bg-black/40 backdrop-blur" aria-label="Save">
              <Heart className={`h-4 w-4 ${saved ? "fill-red-500 text-red-500" : ""}`} />
            </button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-4 text-white">
          <span className="inline-flex rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium backdrop-blur">
            {place.category}
          </span>
          <h1 className="mt-2 text-2xl font-semibold leading-tight">{place.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/90">
            {place.distance_km != null && (
              <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {place.distance_km} km from Raipur</span>
            )}
            {place.travel_time && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {place.travel_time}</span>}
            {place.rating_avg > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {Number(place.rating_avg).toFixed(1)}</span>}
          </div>
        </div>
      </div>

      {/* Primary CTAs */}
      <div className="grid grid-cols-3 gap-2 border-b bg-background p-3 text-xs font-medium">
        <a href={mapsHref} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-xl border bg-card p-2.5">
          <NavIcon className="h-4 w-4 text-primary" /> Directions
        </a>
        <a href="#nearby-eat" className="flex flex-col items-center gap-1 rounded-xl border bg-card p-2.5">
          <Utensils className="h-4 w-4 text-primary" /> Nearby
        </a>
        <button onClick={handleSave} className="flex flex-col items-center gap-1 rounded-xl border bg-card p-2.5">
          <Heart className={`h-4 w-4 ${saved ? "fill-red-500 text-red-500" : "text-primary"}`} /> {saved ? "Saved" : "Save"}
        </button>
      </div>

      {/* Quick facts */}
      <section className="grid grid-cols-2 gap-2 p-4 text-xs">
        <Fact icon={Clock} label="Timings" value={place.opening_hours || "Open daily"} />
        <Fact icon={IndianRupee} label="Entry" value={place.entry_fee || "Free"} />
        <Fact icon={Sparkles} label="Best time" value={place.best_time_to_visit || "Oct – Feb"} />
        <Fact icon={Clock} label="Duration" value={place.recommended_duration || "2–3 hours"} />
        <Fact icon={IndianRupee} label="Budget" value={place.average_budget || "₹500 – ₹1500"} />
        <Fact icon={Car} label="Parking" value={place.parking_available ? "Available" : "Roadside"} />
      </section>

      {/* Amenity chips */}
      <section className="flex flex-wrap gap-1.5 px-4 pb-4 text-[11px]">
        <Amenity ok={place.family_friendly} icon={Users} label="Family" />
        <Amenity ok={place.couple_friendly} icon={HeartIcon} label="Couple" />
        <Amenity ok={place.kids_friendly} icon={Baby} label="Kids" />
        <Amenity ok={place.pet_friendly} icon={Dog} label="Pets" />
        <Amenity ok={place.photography_allowed} icon={Camera} label="Photos" />
        <Amenity ok={place.drone_allowed} icon={Video} label="Drone" />
        <Amenity ok={place.washroom_available} icon={Info} label="Washroom" />
      </section>

      {/* Description */}
      {place.description && (
        <section className="px-5 pb-4">
          <h2 className="text-sm font-semibold">About</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{place.description}</p>
        </section>
      )}

      {/* Highlights */}
      {Array.isArray(place.highlights) && place.highlights.length > 0 && (
        <section className="px-5 pb-4">
          <h2 className="text-sm font-semibold">Highlights</h2>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 text-sm">
            {place.highlights.map((h: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-muted-foreground">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 text-primary" /> {h}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* AI travel guide */}
      {place.travel_guide_md ? (
        <section className="px-5 pb-4">
          <h2 className="text-sm font-semibold flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Travel Guide</h2>
          <div className="prose prose-sm mt-2 max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {place.travel_guide_md}
          </div>
        </section>
      ) : enriching ? (
        <section className="px-5 pb-4 text-xs text-muted-foreground">Generating travel guide…</section>
      ) : null}

      {/* Itinerary */}
      {place.itinerary?.stops && Array.isArray(place.itinerary.stops) && (
        <section className="px-5 pb-4">
          <h2 className="text-sm font-semibold">{place.itinerary.title || "One-day itinerary"}</h2>
          <ol className="mt-2 space-y-2 border-l pl-4">
            {place.itinerary.stops.map((s: any, i: number) => (
              <li key={i} className="relative">
                <span className="absolute -left-[21px] top-1 grid h-3 w-3 place-items-center rounded-full bg-primary text-[10px] text-primary-foreground" />
                <div className="text-xs font-semibold">{s.time} · {s.title}</div>
                <div className="text-xs text-muted-foreground">{s.description}</div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Travel tips */}
      {Array.isArray(place.travel_tips) && place.travel_tips.length > 0 && (
        <TipsBlock title="Travel Tips" icon={Info} items={place.travel_tips} />
      )}

      {/* Safety */}
      {Array.isArray(place.safety_tips) && place.safety_tips.length > 0 && (
        <TipsBlock title="Safety Tips" icon={ShieldCheck} items={place.safety_tips} />
      )}

      {/* Gallery */}
      {gallery.length > 1 && (
        <section className="px-5 pb-4">
          <h2 className="mb-2 text-sm font-semibold">Gallery</h2>
          <div className="scrollbar-hide -mx-5 flex gap-2 overflow-x-auto px-5">
            {gallery.map((g, i) => (
              <img key={i} src={g} alt={`${place.name} ${i + 1}`} loading="lazy" className="h-40 w-56 shrink-0 rounded-xl object-cover" />
            ))}
          </div>
        </section>
      )}

      {/* Nearby businesses */}
      {merchants.length > 0 && (
        <section id="nearby-eat" className="border-t bg-muted/30 py-5">
          <div className="mb-2 flex items-center justify-between px-5">
            <h2 className="text-sm font-semibold">Nearby on Raipur Deal</h2>
          </div>
          <div className="scrollbar-hide -mx-5 flex gap-3 overflow-x-auto px-5">
            {merchants.map((m: any) => (
              <Link key={m.id} to="/shops/$slug" params={{ slug: m.slug }} className="w-52 shrink-0 overflow-hidden rounded-xl border bg-card">
                <div className="aspect-[4/3] bg-muted">
                  {m.cover_image_url && <img src={m.cover_image_url} alt={m.name} loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <div className="p-2.5">
                  <div className="line-clamp-1 text-xs font-semibold">{m.name}</div>
                  <div className="line-clamp-1 text-[11px] text-muted-foreground">{m.category?.name || m.tagline}</div>
                  {m.rating_avg > 0 && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px]"><Star className="h-3 w-3 fill-amber-400 text-amber-500" /> {Number(m.rating_avg).toFixed(1)}</div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Nearby helpers */}
      <NearbyGrid title="Nearby Amenities" items={[
        { label: "Restaurants", icon: Utensils, items: place.nearby_restaurants },
        { label: "Cafes", icon: Utensils, items: place.nearby_cafes },
        { label: "Hotels", icon: HotelIcon, items: place.nearby_hotels },
        { label: "Shopping", icon: ShoppingBag, items: place.nearby_shopping },
        { label: "Petrol", icon: Car, items: place.nearby_petrol_pump },
        { label: "ATM", icon: IndianRupee, items: place.nearby_atm },
        { label: "Hospitals", icon: ShieldCheck, items: place.nearby_hospitals },
      ]} />

      {/* FAQs */}
      {Array.isArray(place.faqs) && place.faqs.length > 0 && (
        <section className="px-5 pb-6">
          <h2 className="mb-2 text-sm font-semibold">FAQs</h2>
          <div className="divide-y rounded-2xl border">
            {place.faqs.map((f: any, i: number) => (
              <details key={i} className="group px-4 py-3">
                <summary className="cursor-pointer list-none text-sm font-medium">{f.q}</summary>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Similar */}
      {similar.length > 0 && (
        <section className="border-t bg-background py-5">
          <h2 className="mb-2 px-5 text-sm font-semibold">Similar places</h2>
          <div className="scrollbar-hide -mx-5 flex gap-3 overflow-x-auto px-5">
            {(similar as PlaceCard[]).map((s) => (
              <Link key={s.id} to="/places/$slug" params={{ slug: s.slug }} className="w-56 shrink-0 overflow-hidden rounded-xl border bg-card">
                <div className="aspect-[4/3] bg-muted">
                  {(s.cover_image || s.images?.[0]) && (
                    <img src={s.cover_image || s.images[0]} alt={s.name} loading="lazy" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="p-2.5">
                  <div className="line-clamp-1 text-xs font-semibold">{s.name}</div>
                  <div className="line-clamp-1 text-[11px] text-muted-foreground">{s.category} · {s.distance_km ?? "?"} km</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function Fact({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 text-xs font-medium">{value}</div>
    </div>
  );
}

function Amenity({ ok, icon: Icon, label }: { ok: boolean; icon: any; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${ok ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
      <Icon className="h-3 w-3" /> {label}{ok ? "" : " ✕"}
    </span>
  );
}

function TipsBlock({ title, icon: Icon, items }: { title: string; icon: any; items: string[] }) {
  return (
    <section className="px-5 pb-4">
      <h2 className="text-sm font-semibold flex items-center gap-1.5"><Icon className="h-4 w-4" /> {title}</h2>
      <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
        {items.map((t, i) => <li key={i} className="flex gap-2"><span className="text-primary">•</span> {t}</li>)}
      </ul>
    </section>
  );
}

function NearbyGrid({ title, items }: { title: string; items: { label: string; icon: any; items: string[] }[] }) {
  const has = items.some((s) => Array.isArray(s.items) && s.items.length > 0);
  if (!has) return null;
  return (
    <section className="px-5 pb-6">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.filter((s) => s.items?.length).map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
              <s.icon className="h-3.5 w-3.5 text-primary" /> {s.label}
            </div>
            <ul className="space-y-0.5 text-xs text-muted-foreground">
              {s.items.slice(0, 5).map((it, i) => <li key={i}>· {it}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
