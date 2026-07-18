import { Link } from "@tanstack/react-router";
import { Heart, MapPin, Star } from "lucide-react";
import type { Deal } from "@/lib/deals";
import { formatINR } from "@/lib/deals";
import { cn } from "@/lib/utils";

type Props = {
  deal: Deal;
  variant?: "rail" | "list";
  className?: string;
};

export function ListingCard({ deal, variant = "rail", className }: Props) {
  if (variant === "list") {
    return (
      <Link
        to="/deals/$slug"
        params={{ slug: deal.slug }}
        className={cn(
          "flex gap-4 rounded-2xl bg-card p-3 ring-1 ring-border transition-shadow hover:shadow-md",
          className,
        )}
      >
        <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
          <img
            src={deal.image}
            alt={deal.merchant}
            loading="lazy"
            width={200}
            height={200}
            className="size-full object-cover"
          />
          <span className="absolute left-1.5 top-1.5 rounded-md bg-accent px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent-foreground">
            -{deal.offerPct}%
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center py-1">
          <p className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
            {deal.neighborhood} · {deal.distanceKm} km
          </p>
          <h3 className="mt-0.5 truncate text-sm font-bold text-foreground">
            {deal.merchant}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {deal.headline}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-sm font-bold text-foreground">
              {formatINR(deal.priceNow)}
            </span>
            <span className="text-xs text-muted-foreground line-through">
              {formatINR(deal.priceWas)}
            </span>
            <span className="ml-auto flex items-center gap-0.5 text-xs font-semibold text-foreground">
              <Star className="size-3 fill-accent stroke-accent" aria-hidden />
              {deal.rating}
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to="/deals/$slug"
      params={{ slug: deal.slug }}
      className={cn("group block min-w-[240px]", className)}
    >
      <div className="relative mb-3 aspect-video overflow-hidden rounded-2xl bg-muted">
        <img
          src={deal.image}
          alt={deal.merchant}
          loading="lazy"
          width={600}
          height={400}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          aria-label={`Save ${deal.merchant}`}
          onClick={(e) => {
            e.preventDefault();
          }}
          className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-background/90 backdrop-blur-sm transition-colors hover:bg-background"
        >
          <Heart className="size-4 text-foreground" aria-hidden />
        </button>
      </div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-bold text-foreground">
            {deal.merchant}
          </h4>
          <p className="mt-0.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
            <MapPin className="size-2.5" aria-hidden />
            {deal.neighborhood} · {deal.distanceKm} km
          </p>
        </div>
        <div className="text-right">
          <p className="font-bold text-accent">-{deal.offerPct}%</p>
          <p className="text-[10px] text-muted-foreground line-through">
            {formatINR(deal.priceWas)}
          </p>
        </div>
      </div>
    </Link>
  );
}