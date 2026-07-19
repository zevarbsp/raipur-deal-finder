import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Navigation, Search, X } from "lucide-react";
import { useLocation } from "@/hooks/use-location";

export function LocationPermissionModal() {
  const {
    showPermissionModal,
    requestGps,
    openPicker,
    dismissPermission,
    isDetecting,
  } = useLocation();

  return (
    <AnimatePresence>
      {showPermissionModal && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center p-4 md:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={dismissPermission}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="loc-modal-title"
            initial={{ y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/40 bg-background/95 p-6 shadow-2xl backdrop-blur-xl"
          >
            <button
              onClick={dismissPermission}
              aria-label="Close"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden />
            </button>
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent">
              <MapPin className="size-7" aria-hidden />
            </div>
            <h2
              id="loc-modal-title"
              className="mt-4 text-center text-xl font-semibold tracking-tight text-foreground"
            >
              Discover Raipur around you
            </h2>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Allow your location to discover nearby businesses, exclusive
              offers, restaurants, services and deals around you.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={requestGps}
                disabled={isDetecting}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground px-4 py-3 text-sm font-semibold text-background transition hover:bg-foreground/90 disabled:opacity-60"
              >
                <Navigation className="size-4" aria-hidden />
                {isDetecting ? "Detecting…" : "Allow Location"}
              </button>
              <button
                onClick={openPicker}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
              >
                <Search className="size-4" aria-hidden />
                Choose Location Manually
              </button>
              <button
                onClick={dismissPermission}
                className="mt-1 rounded-2xl px-4 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
              >
                Not now
              </button>
            </div>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">
              We use your location only to show nearby results. You can change
              it anytime from the header.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}