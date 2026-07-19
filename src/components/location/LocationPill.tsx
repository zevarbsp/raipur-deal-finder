import { ChevronDown, MapPin } from "lucide-react";
import { useLocation } from "@/hooks/use-location";

export function LocationPill({ compact = false }: { compact?: boolean }) {
  const { location, openPicker, hydrated } = useLocation();
  const label = location.area ? `${location.area}` : location.city;
  const sub = location.area ? location.city : location.pincode ?? "Change";

  return (
    <button
      type="button"
      onClick={openPicker}
      aria-label="Change location"
      className="group inline-flex max-w-[180px] items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-left transition hover:border-foreground/20 md:max-w-[220px]"
    >
      <MapPin className="size-4 shrink-0 text-accent" aria-hidden />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-xs font-semibold text-foreground">
          {hydrated ? label : "Raipur"}
        </span>
        {!compact && (
          <span className="block truncate text-[10px] text-muted-foreground">
            {hydrated ? sub : "Set location"}
          </span>
        )}
      </span>
      <ChevronDown className="size-3 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}