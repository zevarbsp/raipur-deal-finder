import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Navigation, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "@/hooks/use-location";

const CITIES = ["Raipur", "Bhilai", "Durg", "Naya Raipur", "Bilaspur"] as const;

export function LocationPicker() {
  const {
    showPicker,
    closePicker,
    location,
    setManualLocation,
    requestGps,
    isDetecting,
  } = useLocation();
  const [city, setCity] = useState<string>(location.city || "Raipur");
  const [q, setQ] = useState("");
  const [pincode, setPincode] = useState(location.pincode ?? "");

  useEffect(() => {
    if (showPicker) {
      setCity(location.city || "Raipur");
      setPincode(location.pincode ?? "");
      setQ("");
    }
  }, [showPicker, location.city, location.pincode]);

  const { data: areas = [] } = useQuery({
    queryKey: ["areas", city],
    enabled: showPicker,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("areas")
        .select("slug, name, city")
        .eq("is_active", true)
        .eq("city", city)
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return areas;
    return areas.filter((a) => a.name.toLowerCase().includes(term));
  }, [areas, q]);

  return (
    <AnimatePresence>
      {showPicker && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center md:items-center md:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={closePicker}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="loc-picker-title"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/40 bg-background/95 shadow-2xl backdrop-blur-xl md:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2
                  id="loc-picker-title"
                  className="text-base font-semibold text-foreground"
                >
                  Choose your location
                </h2>
                <p className="text-xs text-muted-foreground">
                  Search by city, area or pincode
                </p>
              </div>
              <button
                onClick={closePicker}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="space-y-3 border-b border-border p-5">
              <button
                onClick={requestGps}
                disabled={isDetecting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-accent/10 px-4 py-3 text-sm font-semibold text-accent transition hover:bg-accent/15 disabled:opacity-60"
              >
                <Navigation className="size-4" aria-hidden />
                {isDetecting ? "Detecting…" : "Use my current location"}
              </button>

              <div className="flex flex-wrap gap-2">
                {CITIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCity(c)}
                    className={
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition " +
                      (city === c
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:text-foreground")
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Search areas in ${city}`}
                  className="w-full rounded-2xl border border-border bg-card py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
                />
              </div>

              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Pincode (optional)"
                inputMode="numeric"
                className="w-full rounded-2xl border border-border bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/30"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <button
                onClick={() => setManualLocation({ city, pincode: pincode || undefined })}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-muted"
              >
                <MapPin className="size-4 text-accent" aria-hidden />
                <div className="flex-1">
                  <div className="text-sm font-semibold">All of {city}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Show results across the whole city
                  </div>
                </div>
              </button>
              {filtered.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                  No areas match "{q}"
                </div>
              ) : (
                filtered.map((a) => (
                  <button
                    key={a.slug}
                    onClick={() =>
                      setManualLocation({
                        city,
                        area: a.name,
                        pincode: pincode || undefined,
                      })
                    }
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-muted"
                  >
                    <MapPin
                      className="size-4 text-muted-foreground"
                      aria-hidden
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium">{a.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {a.city}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}