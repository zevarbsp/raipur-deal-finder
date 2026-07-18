import { Link } from "@tanstack/react-router";
import { MapPin, Star, BadgeCheck } from "lucide-react";
import type { MerchantListItem } from "@/lib/shops";
import { cn } from "@/lib/utils";

type Props = {
  merchant: MerchantListItem;
  variant?: "rail" | "list";
  className?: string;
};

export function MerchantCard({ merchant, variant = "rail", className }: Props) {
  const cover =
    merchant.cover_image_url ??
    merchant.logo_url ??
    "/placeholder.svg";

  if (variant === "list") {
    return (
      <Link
        to="/shops/$slug"
        params={{ slug: merchant.slug }}
        className={cn(
          "flex gap-4 rounded-2xl bg-card p-3 ring-1 ring-border transition-shadow hover:shadow-md",
          className,
        )}
      >
        <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
          <img
            src={cover}
            alt={merchant.name}
            loading="lazy"
            width={200}
            height={200}
            className="size-full object-cover"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center py-1">
          <p className="font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
            {merchant.category?.name ?? "Shop"} ·{" "}
            {merchant.area?.name ?? merchant.city}
          </p>
          <h3 className="mt-0.5 flex items-center gap-1 truncate text-sm font-bold text-foreground">
            <span className="truncate">{merchant.name}</span>
            {merchant.is_verified && (
              <BadgeCheck
                className="size-3.5 shrink-0 text-accent"
                aria-label="Verified"
              />
            )}
          </h3>
          {merchant.tagline && (
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              {merchant.tagline}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
            {merchant.rating_count > 0 ? (
              <span className="flex items-center gap-0.5 text-xs font-semibold text-foreground">
                <Star className="size-3 fill-accent stroke-accent" aria-hidden />
                {Number(merchant.rating_avg).toFixed(1)}
                <span className="ml-1 text-muted-foreground">
                  ({merchant.rating_count})
                </span>
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">New listing</span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to="/shops/$slug"
      params={{ slug: merchant.slug }}
      className={cn("group block min-w-[240px]", className)}
    >
      <div className="relative mb-3 aspect-video overflow-hidden rounded-2xl bg-muted">
        <img
          src={cover}
          alt={merchant.name}
          loading="lazy"
          width={600}
          height={400}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {merchant.is_verified && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-sm">
            <BadgeCheck className="size-3 text-accent" aria-hidden />
            Verified
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-bold text-foreground">
            {merchant.name}
          </h4>
          <p className="mt-0.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-tighter text-muted-foreground">
            <MapPin className="size-2.5" aria-hidden />
            {merchant.area?.name ?? merchant.city} ·{" "}
            {merchant.category?.name ?? "Shop"}
          </p>
        </div>
        {merchant.rating_count > 0 && (
          <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-foreground">
            <Star className="size-3 fill-accent stroke-accent" aria-hidden />
            {Number(merchant.rating_avg).toFixed(1)}
          </span>
        )}
      </div>
    </Link>
  );
}