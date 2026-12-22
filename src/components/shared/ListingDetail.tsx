import { ListingBuyButton } from "@/components/commerce/ListingBuyButton";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Phone, MessageCircle, Star, ChevronLeft } from "lucide-react";
import type { ListingDetail as ListingDetailType, VerticalConfig } from "@/lib/listings";
import { formatINR, priceUnitLabel } from "@/lib/listings";
import { SiteLayout } from "@/components/layout/SiteLayout";

const CTA_LABEL: Record<VerticalConfig["contact"], string> = {
  buy: "Buy on WhatsApp",
  call: "Call seller",
  book: "Book on WhatsApp",
  apply: "Apply on WhatsApp",
  rsvp: "RSVP on WhatsApp",
  inquire: "Enquire on WhatsApp",
};

function whatsappUrl(number: string | null | undefined, message: string) {
  if (!number) return null;
  const cleaned = number.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function ListingDetailView({
  item,
  config,
  backTo,
}: {
  item: ListingDetailType;
  config: VerticalConfig;
  backTo: string;
}) {
  const merchant = item.merchant;
  const wa = whatsappUrl(
    merchant?.whatsapp_e164 ?? merchant?.phone_e164,
    `Hi ${merchant?.name ?? ""}, I'm interested in "${item.title}" on Raipur Deal.`,
  );
  const facets = (item.facets ?? {}) as Record<string, unknown>;

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 md:px-6">
        <Link
          to={backTo as never}
          className="mb-6 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-3" aria-hidden /> Back to {config.title}
        </Link>

        <div className="grid gap-8 md:grid-cols-5">
          <div className="md:col-span-3">
            <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
              {item.cover_image_url ? (
                <img
                  src={item.cover_image_url}
                  alt={item.title}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-accent/5">
                  <span className="font-serif text-6xl italic text-muted-foreground/50">
                    {item.title.charAt(0)}
                  </span>
                </div>
              )}
            </div>

            {item.description && (
              <section className="mt-8">
                <h2 className="text-lg font-bold">About this {config.emptyLabel.replace(/s$/, "")}</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </section>
            )}

            {Object.keys(facets).length > 1 && (
              <section className="mt-8">
                <h2 className="text-lg font-bold">Details</h2>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl border border-border bg-card p-5 text-sm">
                  {Object.entries(facets)
                    .filter(([k]) => k !== "seed")
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {k.replace(/_/g, " ")}
                        </dt>
                        <dd className="mt-0.5 font-medium text-foreground">{String(v)}</dd>
                      </div>
                    ))}
                </dl>
              </section>
            )}
          </div>

          <aside className="md:col-span-2">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-3xl border border-border bg-card p-6">
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {item.category?.name ?? config.title}
                </p>
                <h1 className="text-2xl font-bold tracking-tight">{item.title}</h1>
                {item.summary && (
                  <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
                )}
                {item.price != null && (
                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">
                      {formatINR(Number(item.price))}
                    </span>
                    {item.price_unit && item.price_unit !== "each" && (
                      <span className="text-sm text-muted-foreground">
                        {priceUnitLabel(item.price_unit)}
                      </span>
                    )}
                    {item.original_price &&
                      Number(item.original_price) > Number(item.price) && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatINR(Number(item.original_price))}
                        </span>
                      )}
                  </div>
                )}
                {item.area && (
                  <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3" aria-hidden />
                    {item.area.name}, Raipur
                  </p>
                )}

                <div className="mt-6 space-y-2">
                  {item.type === "product" && <ListingBuyButton id={item.id}/>}
                  {wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/90"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      {CTA_LABEL[config.contact]}
                    </a>
                  )}
                  {merchant?.phone_e164 && (
                    <a
                      href={`tel:${merchant.phone_e164}`}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground hover:border-foreground/20"
                    >
                      <Phone className="size-4" aria-hidden /> {merchant.phone_e164}
                    </a>
                  )}
                </div>
              </div>

              {merchant && (
                <div className="rounded-3xl border border-border bg-card p-6">
                  <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Listed by
                  </p>
                  <Link
                    to="/shops/$slug"
                    params={{ slug: merchant.slug }}
                    className="flex items-center gap-3 group"
                  >
                    <div className="grid size-12 place-items-center rounded-full bg-accent/10 text-accent font-bold">
                      {merchant.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 font-semibold text-foreground group-hover:underline">
                        {merchant.name}
                        {merchant.is_verified && (
                          <BadgeCheck className="size-4 text-accent" aria-label="Verified" />
                        )}
                      </p>
                      {merchant.tagline && (
                        <p className="truncate text-xs text-muted-foreground">
                          {merchant.tagline}
                        </p>
                      )}
                      {Number(merchant.rating_avg) > 0 && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Star
                            className="size-3 fill-accent stroke-accent"
                            aria-hidden
                          />
                          {Number(merchant.rating_avg).toFixed(1)} · {merchant.rating_count} reviews
                        </p>
                      )}
                    </div>
                  </Link>
                </div>
              )}

              <p className="text-center text-[11px] text-muted-foreground">
                For online purchases use the Raipur Deal cart and verified checkout. For direct seller enquiries, transact carefully.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </SiteLayout>
  );
}