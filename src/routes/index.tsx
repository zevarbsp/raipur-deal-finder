import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Briefcase, Calendar, ArrowRight, Sparkles, TicketPercent, Smartphone, Apple, PlayCircle, Utensils, Home as HomeIcon, Wrench, ShoppingCart, Shirt, Gem, Pill, Sofa, Building2, KeyRound } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";

import { BlurImage } from "@/components/shared/BlurImage";
import { RotatingMerchants } from "@/components/home/RotatingMerchants";
import { HomeSearchBar } from "@/components/home/HomeSearchBar";
import { TripPlannerHighlight } from "@/components/home/TripPlannerHighlight";


import bannerResort640 from "@/assets/banner-resort-640.webp";
import bannerResort960 from "@/assets/banner-resort-960.webp";
import bannerResort1200 from "@/assets/banner-resort-1200.webp";
import heroShop640 from "@/assets/hero-shop-640w.webp";
import heroShop960 from "@/assets/hero-shop-960w.webp";
import heroShop1200 from "@/assets/hero-shop-1200w.webp";
import heroVendor640 from "@/assets/hero-vendor-640w.webp";
import heroVendor960 from "@/assets/hero-vendor-960w.webp";
import heroVendor1200 from "@/assets/hero-vendor-1200w.webp";
import { AnimatePresence, motion, wrap } from "framer-motion";

const BANNER_RESORT_BLUR =
  "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAADQAwCdASoYABAAPu1kqU2ppaQiMAgBMB2JagC06Bt1lJtdmA6DkQAA/rXzOrYWBNLvtdpx1/OAfnDbYe8wgIVdb/tAbfo3QOudRwDKbpjT316VqkYHuNivBDrIdNX3FN/cxigLHB3IFRsAAAA=";
const BANNER_RESORT_SRCSET =
  `${bannerResort640} 640w, ${bannerResort960} 960w, ${bannerResort1200} 1200w`;
const HERO_SHOP_BLUR =
  "data:image/webp;base64,UklGRgIBAABXRUJQVlA4IPYAAAAQBQCdASoYABAAPu1iqU2ppaOiMAgBMB2JbACdMoGv/2R0RFgrS8qSrLp/liPHEJqMAP7UxakrP7AmwYmmwGSv5dj5+jw9jNjIS6f3mXkYSfEJKXxbBk6+ghg9w5QchQcRa1SJMQYWx2McT83NADFejRtDr6JKjVL2yHRCkO7vcwQn9r7Hducl1sXaRLDWMDvVCYBQ4UKdLxuH81i8gxDD83Siy3XfiKARmXvxGdl3TrNwmNtX6CHhzOj+JKDq15VV0QTQ1o//a/b9RTvpVxDoo50o127oH+jb9nYPnfBHd8PAOhakMAvRSzZH4Tt+b/ss26YNgAA=";
const HERO_SHOP_SRCSET =
  `${heroShop640} 640w, ${heroShop960} 960w, ${heroShop1200} 1200w`;
const HERO_VENDOR_BLUR =
  "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoIAAYAAUAmJZQCdAEO/gjJgAD+7aG4/xUpUlBQMj2wZjLLdN0hj9O77TeAAA==";
const HERO_VENDOR_SRCSET =
  `${heroVendor640} 640w, ${heroVendor960} 960w, ${heroVendor1200} 1200w`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Raipur Deal | Local Shops & Online Shopping in Raipur" },
      {
        name: "description",
        content:
          "Find local shops, products, restaurants and services in Raipur, Chhattisgarh. Browse businesses by neighbourhood and category.",
      },
      { property: "og:title", content: "Raipur Deal | Local Shops & Online Shopping in Raipur" },
      {
        property: "og:description",
        content:
          "Discover local shops, products and services across Raipur, Chhattisgarh.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://raipurdeal.com/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: "https://raipurdeal.com/" },
      // Preload LCP hero image (mobile 640w variant covers most first paints).
      {
        rel: "preload",
        as: "image",
        href: heroShop640,
        imageSrcset: HERO_SHOP_SRCSET,
        imageSizes: "(min-width: 1024px) 960px, 100vw",
        fetchPriority: "high",
      } as unknown as { rel: string; as: string; href: string },
    ],
  }),
  component: Home,
});

// -------- Local navigation and hero assets --------

type Banner = {
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  to: "/directory" | "/vendor" | "/deals";
  ctaSecondary?: string;
  toSecondary?: "/deals" | "/directory";
  image: string;
  srcSet: string;
  blur: string;
};

// All banners share identical dimensions (1200×800, 3:2) and structure.
const BANNERS: Banner[] = [
  {
    eyebrow: "Local Marketplace",
    title: "Shop local in Raipur",
    subtitle:
      "Discover local shops, products and services in Raipur, Chhattisgarh.",
    cta: "Find Nearby",
    to: "/directory",
    ctaSecondary: "Explore Deals",
    toSecondary: "/deals",
    image: heroShop1200,
    srcSet: HERO_SHOP_SRCSET,
    blur: HERO_SHOP_BLUR,
  },
  {
    eyebrow: "New in Raipur",
    title: "Best Resort in Raipur",
    subtitle:
      "Luxury stays, poolside dining and weekend getaways — handpicked for you.",
    cta: "Explore Resorts",
    to: "/directory",
    image: bannerResort1200,
    srcSet: BANNER_RESORT_SRCSET,
    blur: BANNER_RESORT_BLUR,
  },
  {
    eyebrow: "For Business",
    title: "List Your Local Shop",
    subtitle:
      "Help Raipur customers discover your shop and services.",
    cta: "Become a Vendor",
    to: "/vendor",
    image: heroVendor1200,
    srcSet: HERO_VENDOR_SRCSET,
    blur: HERO_VENDOR_BLUR,
  },
];

const QUICK_CATS = [
  { label: "Grocery", to: "/marketplace", icon: ShoppingCart },
  { label: "Restaurants", to: "/restaurants", icon: Utensils },
  { label: "Services", to: "/services", icon: Wrench },
  { label: "Property", to: "/property", icon: HomeIcon },
  { label: "Rentals", to: "/rentals", icon: KeyRound },
  { label: "Jobs", to: "/jobs", icon: Briefcase },
  { label: "Events", to: "/events", icon: Calendar },
  { label: "Deals", to: "/deals", icon: TicketPercent },
] as const;

const FEATURED_CATS = [
  { label: "Jewellery", to: "/marketplace", icon: Gem, hue: "oklch(0.9 0.05 60)" },
  { label: "Clothing", to: "/marketplace", icon: Shirt, hue: "oklch(0.9 0.05 30)" },
  { label: "Grocery", to: "/marketplace", icon: ShoppingCart, hue: "oklch(0.9 0.06 140)" },
  { label: "Electronics", to: "/marketplace", icon: Smartphone, hue: "oklch(0.9 0.05 240)" },
  { label: "Furniture", to: "/marketplace", icon: Sofa, hue: "oklch(0.9 0.05 90)" },
  { label: "Pharmacy", to: "/marketplace", icon: Pill, hue: "oklch(0.9 0.06 350)" },
  { label: "Restaurants", to: "/restaurants", icon: Utensils, hue: "oklch(0.9 0.05 50)" },
  { label: "Services", to: "/services", icon: Wrench, hue: "oklch(0.9 0.05 200)" },
  { label: "Property", to: "/property", icon: Building2, hue: "oklch(0.9 0.05 160)" },
  { label: "Rentals", to: "/rentals", icon: KeyRound, hue: "oklch(0.9 0.05 100)" },
  { label: "Jobs", to: "/jobs", icon: Briefcase, hue: "oklch(0.9 0.05 260)" },
  { label: "Events", to: "/events", icon: Calendar, hue: "oklch(0.9 0.06 320)" },
] as const;


// -------- Component --------

function Home() {
  return (
    <SiteLayout>
      <div className="space-y-16 pb-20">
        <Hero />
        <section className="px-4 md:px-6" aria-labelledby="raipur-local-heading">
          <h2 id="raipur-local-heading" className="text-xl font-bold tracking-tight">Find local shops and services in Raipur</h2>
          <p className="mt-2 text-sm text-muted-foreground">Browse shops and businesses in Raipur, Chhattisgarh, by neighbourhood and category. Confirm product availability and delivery options with the seller.</p>
          <nav aria-label="Explore Raipur businesses" className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link to="/directory" className="rounded-full border border-border px-4 py-2">Businesses by area</Link>
            <Link to="/shops" className="rounded-full border border-border px-4 py-2">Local shops in Raipur</Link>
            <Link to="/marketplace" className="rounded-full border border-border px-4 py-2">Shopping & products</Link>
            <Link to="/services" className="rounded-full border border-border px-4 py-2">Home & local services</Link>
            <Link to="/restaurants" className="rounded-full border border-border px-4 py-2">Restaurants & cafes</Link>
          </nav>
        </section>
        <TripPlannerHighlight />
        <QuickCategories />
        <FeaturedCategories />
        <RotatingMerchants
          mode="trending"
          eyebrow="Discover local stores"
          title="Explore Local Businesses"
          limit={4}
        />
        <RotatingMerchants
          mode="recent"
          eyebrow="Fresh on Raipur Deal"
          title="Recently Added Businesses"
          limit={4}
        />
        <DownloadApp />
        <Newsletter />
      </div>
    </SiteLayout>
  );
}

// -------- Sections --------

function Section({
  eyebrow, title, cta, ctaTo, children,
}: {
  eyebrow?: string;
  title: string;
  cta?: string;
  ctaTo?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="px-4 md:px-6">
      <header className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <h2 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h2>
        </div>
        {cta && ctaTo && (
          <Link
            to={ctaTo}
            className="shrink-0 text-xs font-bold uppercase tracking-wide text-accent hover:opacity-80"
          >
            {cta} <ArrowRight className="ml-0.5 inline size-3" aria-hidden />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

// Slide transition — horizontal swap with fade. No layout shift.
const SLIDE_VARIANTS = {
  enter: (dir: number) => ({ x: dir > 0 ? "6%" : "-6%", opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? "-6%" : "6%", opacity: 0 }),
};
const SLIDE_TRANSITION = { type: "spring" as const, stiffness: 260, damping: 32, mass: 0.7 };
const SWIPE_THRESHOLD = 60; // px

function HeroSlide({ b, isFirst }: { b: Banner; isFirst: boolean }) {
  return (
    <>
      {/* Background image — same size, same object-cover, no CLS */}
      <div aria-hidden className="absolute inset-0">
        <BlurImage
          src={b.image}
          srcSet={b.srcSet}
          sizes="(min-width: 1024px) 960px, 100vw"
          blur={b.blur}
          width={1200}
          height={800}
          alt=""
          className="h-full w-full object-cover"
          loading={isFirst ? "eager" : "lazy"}
          fetchPriority={isFirst ? "high" : "auto"}
        />
      </div>
      {/* Uniform dark overlay across all slides */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/20"
      />
      {/* Text block — same safe area on every slide */}
      <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white sm:justify-center sm:p-10 md:p-12">
        <div className="max-w-[520px]">
          <p className="mb-2 line-clamp-1 font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-white/75">
            {b.eyebrow}
          </p>
          <h1 className="mb-3 line-clamp-2 text-2xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
            {b.title}
          </h1>
          <p className="mb-5 line-clamp-2 max-w-md text-sm text-white/85 sm:mb-6 sm:text-base">
            {b.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={b.to}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-foreground shadow-lg hover:opacity-90"
            >
              {b.cta} <ChevronRight className="size-4" aria-hidden />
            </Link>
            {b.ctaSecondary && b.toSecondary && (
              <Link
                to={b.toSecondary}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur hover:bg-white/20"
              >
                {b.ctaSecondary}
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Hero() {
  const [[i, dir], setSlide] = useState<[number, number]>([0, 0]);
  const [paused, setPaused] = useState(false);
  const idx = wrap(0, BANNERS.length, i);
  const b = BANNERS[idx];

  const go = (delta: number) => setSlide(([cur]) => [cur + delta, delta]);
  const jump = (target: number) => setSlide(([cur]) => [target, target > wrap(0, BANNERS.length, cur) ? 1 : -1]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSlide(([cur]) => [cur + 1, 1]), 5000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <section className="px-4 pt-4 md:px-6 md:pt-6">
      {/* Search */}
      <div className="mb-4">
        <HomeSearchBar />
      </div>

      {/* Standardized banner — fixed aspect ratio for zero CLS. */}
      <div
        className="relative select-none overflow-hidden rounded-3xl bg-foreground shadow-lg"
        style={{ touchAction: "pan-y" }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured offers"
      >
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/9] md:aspect-[21/9]">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={idx}
              custom={dir}
              variants={SLIDE_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              transition={SLIDE_TRANSITION}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragStart={() => setPaused(true)}
              onDragEnd={(_, info) => {
                setPaused(false);
                if (info.offset.x < -SWIPE_THRESHOLD) go(1);
                else if (info.offset.x > SWIPE_THRESHOLD) go(-1);
              }}
              className="absolute inset-0 will-change-transform"
            >
              <HeroSlide b={b} isFirst={idx === 0} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indicators — bottom center, smooth animated pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center gap-2 sm:bottom-4">
          {BANNERS.map((_, k) => {
            const active = k === idx;
            return (
              <button
                key={k}
                type="button"
                onClick={() => jump(k)}
                aria-label={`Go to slide ${k + 1}`}
                aria-current={active ? "true" : undefined}
                className={
                  "pointer-events-auto h-1.5 rounded-full transition-all duration-300 " +
                  (active ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80")
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function QuickCategories() {
  return (
    <section className="px-4 md:px-6">
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
        {QUICK_CATS.map(({ label, to, icon: Icon }) => (
          <Link
            key={label}
            to={to}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 text-center hover:border-foreground/20 hover:shadow-sm"
          >
            <span className="grid size-11 place-items-center rounded-full bg-accent/10 text-accent transition-transform group-hover:scale-110">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="truncate text-[11px] font-semibold text-foreground">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedCategories() {
  return (
    <Section eyebrow="Explore" title="Featured Categories" cta="View all" ctaTo="/marketplace">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {FEATURED_CATS.map(({ label, to, icon: Icon, hue }) => (
          <li key={label}>
            <Link
              to={to}
              className="group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center hover:border-foreground/20 hover:shadow-sm"
            >
              <span
                className="grid size-12 place-items-center rounded-2xl text-foreground/80 transition-transform group-hover:scale-105"
                style={{ backgroundColor: hue }}
              >
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="text-xs font-semibold text-foreground">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}


function DownloadApp() {
  return (
    <section className="px-4 md:px-6">
      <div className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-foreground to-[oklch(0.2_0.02_260)] p-8 text-background sm:p-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-accent">
            Download the app
          </p>
          <h2 className="mb-3 text-2xl font-bold sm:text-3xl">
            Raipur, in your pocket.
          </h2>
          <p className="mb-6 max-w-md text-sm text-background/80">
            Deals, orders, service bookings and chat with vendors — everything in one app.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 text-foreground hover:opacity-90"
            >
              <PlayCircle className="size-6" aria-hidden />
              <div className="text-left">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Get it on
                </p>
                <p className="text-sm font-bold">Google Play</p>
              </div>
            </button>
            <button
              type="button"
              className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 text-foreground hover:opacity-90"
            >
              <Apple className="size-6" aria-hidden />
              <div className="text-left">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Download on the
                </p>
                <p className="text-sm font-bold">App Store</p>
              </div>
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center gap-6">
          <div
            aria-hidden
            className="grid size-36 place-items-center rounded-3xl bg-white p-4 shadow-2xl"
          >
            {/* Faux QR grid */}
            <div className="grid size-full grid-cols-8 grid-rows-8 gap-[2px]">
              {Array.from({ length: 64 }).map((_, i) => {
                const filled = (i * 7 + (i % 5) * 3) % 3 !== 0;
                const corner =
                  (i < 3) || (i > 4 && i < 8) ||
                  (i >= 56 && i < 59) || i === 0;
                return (
                  <span
                    key={i}
                    className={filled || corner ? "rounded-[2px] bg-foreground" : "bg-transparent"}
                  />
                );
              })}
            </div>
          </div>
          <div className="hidden text-xs text-background/70 sm:block">
            <p className="mb-2 font-bold text-background">Scan to install</p>
            <p>iOS &amp; Android</p>
            <p>Free · 12 MB</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Newsletter() {
  return (
    <section className="px-4 md:px-6">
      <div className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
        <Sparkles className="mx-auto mb-3 size-5 text-accent" aria-hidden />
        <h2 className="mb-2 text-2xl font-bold tracking-tight text-foreground">
          The best of Raipur, weekly.
        </h2>
        <p className="mx-auto mb-6 max-w-lg text-sm text-muted-foreground">
          Handpicked deals, new openings and city events. Straight to your inbox.
          No spam, ever.
        </p>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="mx-auto flex max-w-md flex-col gap-2 sm:flex-row"
        >
          <label className="flex-1">
            <span className="sr-only">Email address</span>
            <input
              type="email"
              required
              placeholder="you@email.com"
              className="w-full rounded-full border border-border bg-background px-5 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background hover:opacity-90"
          >
            Subscribe
          </button>
        </form>
      </div>
    </section>
  );
}

