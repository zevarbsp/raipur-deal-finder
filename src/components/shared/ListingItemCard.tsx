import { Link } from "@tanstack/react-router";
import { MapPin, Star, BadgeCheck } from "lucide-react";
import type { ListingListItem } from "@/lib/listings";
import { formatINR, priceUnitLabel } from "@/lib/listings";
import { cn } from "@/lib/utils";

export function ListingItemCard({
  item,
  detailRoute,
  className,
}: {
  item: ListingListItem;
  detailRoute: string; // e.g. "/marketplace/$slug"
  className?: string;
}) {
  const discount =
    item.original_price && item.price && Number(item.original_price) > Number(item.price)
      ? Math.round(
          ((Number(item.original_price) - Number(item.price)) /
            Number(item.original_price)) *
            100,
        )
      : 0;
  const areaName = item.area?.name ?? item.merchant?.name;

  return (
    <Link
      to={detailRoute as never}
      params={{ slug: item.slug } as never}
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md",
        className,
      )}
    >
      <div className="relative aspect-[4/3] bg-muted">
        {item.cover_image_url ? (
          <img
            src={item.cover_image_url}
            alt={`${item.title} — ${item.area?.name ?? "Raipur"}`}
            loading="lazy"
            decoding="async"
            width={600}
            height={450}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-accent/5">
            <span className="font-serif text-3xl italic text-muted-foreground/50">
              {item.title.charAt(0)}
            </span>
          </div>
        )}
        {discount > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
            -{discount}%
          </span>
        )}
        {item.is_featured && (
          <span className="absolute right-3 top-3 rounded-full bg-foreground/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-background backdrop-blur-sm">
            Featured
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-sm font-bold text-foreground">
          {item.title}
        </h3>
        {item.summary && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {item.summary}
          </p>
        )}
        <div className="mt-3 flex items-baseline gap-2">
          {item.price != null && (
            <>
              <span className="text-base font-bold text-foreground">
                {formatINR(Number(item.price))}
              </span>
              {item.price_unit && item.price_unit !== "each" && (
                <span className="text-[11px] text-muted-foreground">
                  {priceUnitLabel(item.price_unit)}
                </span>
              )}
              {item.original_price &&
                Number(item.original_price) > Number(item.price) && (
                  <span className="text-xs text-muted-foreground line-through">
                    {formatINR(Number(item.original_price))}
                  </span>
                )}
            </>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{areaName ?? "Raipur"}</span>
            {item.merchant?.is_verified && (
              <BadgeCheck
                className="ml-1 size-3 shrink-0 text-accent"
                aria-label="Verified"
              />
            )}
          </span>
          {Number(item.rating_avg) > 0 && (
            <span className="flex items-center gap-0.5 text-[11px] font-semibold text-foreground">
              <Star
                className="size-3 fill-accent stroke-accent"
                aria-hidden
              />
              {Number(item.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}