import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Search, ChevronRight, Star, ShieldCheck, Phone,
  MessageCircle, Clock, Heart, ShoppingBag, Eye, Briefcase,
  Calendar, ArrowRight, Sparkles, Flame, TicketPercent, Timer,
  Smartphone, Apple, PlayCircle, Utensils, Home as HomeIcon,
  Wrench, ShoppingCart, Shirt, Gem, Pill, Sofa, Building2, KeyRound,
} from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { DEALS, formatINR } from "@/lib/deals";
import { BlurImage } from "@/components/shared/BlurImage";
import { RotatingMerchants } from "@/components/home/RotatingMerchants";
import { HomeSearchBar } from "@/components/home/HomeSearchBar";
import { TripPlannerHighlight } from "@/components/home/TripPlannerHighlight";
import { useRotationWindow } from "@/hooks/use-rotation-window";
import { rotate } from "@/lib/rotation";

// Client-interactive deck — heavy framer-motion + gesture code. Split off.
const SwipeDeals = lazy(() =>
  import("@/components/shared/SwipeDeals").then((m) => ({ default: m.SwipeDeals })),
);

/** Deterministically shuffle a static list every 30 min. */
function useRotated<T>(items: readonly T[], scope: string, take?: number): T[] {
  const windowKey = useRotationWindow();
  return useMemo(() => rotate(items, scope, windowKey, take), [items, scope, windowKey, take]);
}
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
      { title: "Raipur Deal — Local Marketplace for Shopping, Services & Deals" },
      {
        name: "description",
        content:
          "Raipur's premium local marketplace. Discover verified shops, services, restaurants, property, jobs, events and today's best deals — all in one place.",
      },
      { property: "og:title", content: "Raipur Deal — Local Marketplace" },
      {
        property: "og:description",
        content:
          "Discover verified businesses, best offers and everyday essentials across Raipur.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: "/" },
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

// -------- Demo content (curated, Indian) --------

type Banner = {
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  to: "/directory" | "/vendor" | "/deals" | "/marketplace";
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
    title: "Discover the Best of Raipur",
    subtitle:
      "Shop smarter with verified businesses, exclusive offers and local services.",
    cta: "Shop Online",
    to: "/marketplace",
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
    title: "List Your Shop Free",
    subtitle:
      "Reach 100k+ Raipur locals. Free vendor onboarding this launch month.",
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

const FEATURED_BUSINESSES = [
  { name: "Kesari Jewellers", category: "Jewellery", area: "Malviya Road", rating: 4.8, reviews: 1240, verified: true, open: true, initials: "KJ" },
  { name: "Sahu Kirana Mart", category: "Grocery", area: "Shankar Nagar", rating: 4.6, reviews: 812, verified: true, open: true, initials: "SK" },
  { name: "Chhattisgarh Handloom", category: "Clothing", area: "Pandri", rating: 4.7, reviews: 456, verified: true, open: false, initials: "CH" },
  { name: "Verma Electronics", category: "Electronics", area: "GE Road", rating: 4.5, reviews: 331, verified: true, open: true, initials: "VE" },
];

const POPULAR_PRODUCTS = [
  { name: "Kosa Silk Kurta Set", price: 2499, mrp: 3999, rating: 4.7, brand: "CG Handloom" },
  { name: "Bluetooth Speaker — 20W", price: 1299, mrp: 2499, rating: 4.5, brand: "Verma Electronics" },
  { name: "Brass Diya (Set of 6)", price: 499, mrp: 799, rating: 4.8, brand: "Kesari Home" },
  { name: "Cotton Bedsheet — King", price: 899, mrp: 1499, rating: 4.4, brand: "Home Decor Co." },
  { name: "Yoga Mat 6mm", price: 649, mrp: 999, rating: 4.6, brand: "Iron Works" },
  { name: "Steel Water Bottle 1L", price: 349, mrp: 599, rating: 4.7, brand: "Sahu Home" },
];

const POPULAR_SERVICES = [
  { name: "AC Service & Repair", provider: "CoolCare Pros", start: 499, rating: 4.8, jobs: "3.2k" },
  { name: "Home Deep Cleaning", provider: "SparkleHome", start: 1299, rating: 4.7, jobs: "1.8k" },
  { name: "Salon at Home — Women", provider: "Glow Studio", start: 799, rating: 4.9, jobs: "2.4k" },
  { name: "Pest Control", provider: "SafeNest", start: 999, rating: 4.6, jobs: "980" },
];

const RESTAURANTS = [
  { name: "The Local Brew", cuisine: "Café · Continental", rating: 4.6, delivery: "28 min", price: "₹300 for two" },
  { name: "Crust Foundry", cuisine: "Pizza · Italian", rating: 4.4, delivery: "35 min", price: "₹500 for two" },
  { name: "Patty Shop", cuisine: "Burgers · Fast Food", rating: 4.5, delivery: "22 min", price: "₹250 for two" },
  { name: "Bombay Chowpatty", cuisine: "Street · North Indian", rating: 4.7, delivery: "30 min", price: "₹200 for two" },
];

const PROPERTIES = [
  { title: "2 BHK Apartment", area: "1,120 sqft", price: "₹48 L", locality: "Shankar Nagar", type: "For Sale" },
  { title: "3 BHK Villa", area: "2,400 sqft", price: "₹1.2 Cr", locality: "New Rajendra Nagar", type: "For Sale" },
  { title: "1 BHK Flat", area: "620 sqft", price: "₹12,000/mo", locality: "Kabir Nagar", type: "For Rent" },
  { title: "Commercial Shop", area: "480 sqft", price: "₹35,000/mo", locality: "GE Road", type: "For Rent" },
];

const CLASSIFIEDS = [
  { title: "Royal Enfield Classic 350 (2022)", price: "₹1,45,000", area: "Telibandha", tag: "Bikes" },
  { title: "iPhone 13 — 128GB, Blue", price: "₹42,500", area: "Civil Lines", tag: "Mobiles" },
  { title: "Godrej Wardrobe — 3 door", price: "₹8,900", area: "Pandri", tag: "Furniture" },
  { title: "PS5 with 2 controllers", price: "₹38,000", area: "Shankar Nagar", tag: "Gaming" },
];

const RENTALS = [
  { title: "DSLR Camera — Canon 200D", price: "₹599/day", area: "Civil Lines", tag: "Cameras" },
  { title: "Party Sound System", price: "₹1,499/day", area: "Pandri", tag: "Events" },
  { title: "Bike on Rent — Activa", price: "₹399/day", area: "GE Road", tag: "Vehicles" },
  { title: "Camping Tent (4-person)", price: "₹299/day", area: "Kabir Nagar", tag: "Outdoors" },
];

const JOBS = [
  { title: "React Developer", company: "Nova Tech", salary: "₹35k – ₹55k", exp: "1–3 yrs", type: "Full-time" },
  { title: "Store Manager", company: "Kesari Jewellers", salary: "₹22k – ₹28k", exp: "2+ yrs", type: "Full-time" },
  { title: "Delivery Partner", company: "QuickMart", salary: "₹18k + incentives", exp: "Fresher", type: "Full-time" },
  { title: "Content Writer", company: "Raipur Media", salary: "₹20k – ₹30k", exp: "1+ yr", type: "Remote" },
];

const EVENTS = [
  { title: "Raipur Startup Meetup", date: "Sat, 22 Nov", venue: "Marine Drive", price: "Free" },
  { title: "Chhattisgarh Food Festival", date: "Sun, 30 Nov", venue: "Nagar Nigam Ground", price: "₹99" },
  { title: "Live Music — Indie Night", date: "Fri, 5 Dec", venue: "The Local Brew", price: "₹499" },
  { title: "Marathon 2026", date: "Sun, 18 Jan", venue: "Purkhouti Muktangan", price: "₹299" },
];

const COUPONS = [
  { code: "DIWALI50", desc: "Flat ₹50 off on orders above ₹499", tag: "Grocery" },
  { code: "SPA200", desc: "₹200 off on all spa bookings", tag: "Wellness" },
  { code: "FIRSTRIDE", desc: "50% off on your first rental", tag: "Rentals" },
  { code: "EATOUT30", desc: "30% off — dine-in Mon–Thu", tag: "Restaurants" },
];

const BLOGS = [
  { title: "10 Best Cafés in Raipur You Must Try in 2026", category: "Food", read: "6 min" },
  { title: "Buying Kosa Silk: A Local's Complete Guide", category: "Shopping", read: "8 min" },
  { title: "Weekend Getaways Under 200km from Raipur", category: "Travel", read: "10 min" },
  { title: "How to Pick the Right Coaching in Raipur", category: "Education", read: "5 min" },
];

// -------- Component --------

function Home() {
  return (
    <SiteLayout>
      <div className="space-y-16 pb-20">
        <section className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#135b51] p-5 text-white md:mx-0">
          <div><h2 className="text-xl font-extrabold">Shop local, delivered to your door</h2><p className="mt-1 text-sm text-emerald-50">Browse real stock from participating Raipur shops.</p></div>
          <Link to="/marketplace" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#135b51]"><ShoppingCart className="size-4" /> Start shopping <ChevronRight className="size-4" /></Link>
        </section>
        <Hero />
        <TripPlannerHighlight />
        <Suspense fallback={<div className="h-64" aria-hidden />}>
          <SwipeDeals />
        </Suspense>
        <QuickCategories />
        <FeaturedCategories />
        <FeaturedBusinesses />
        <RotatingMerchants
          mode="trending"
          eyebrow="Loved this week"
          title="Trending Businesses"
          limit={4}
        />
        <PopularProducts />
        <PopularServices />
        <Restaurants />
        <Property />
        <TwoColumn />
        <Jobs />
        <RotatingMerchants
          mode="recent"
          eyebrow="Fresh on Raipur Deal"
          title="Recently Added Businesses"
          limit={4}
        />
        <Events />
        <Offers />
        <Blogs />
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

function FeaturedBusinesses() {
  return (
    <Section eyebrow="Trusted locally" title="Featured Businesses" cta="See all" ctaTo="/shops">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURED_BUSINESSES.map((b) => (
          <li
            key={b.name}
            className="flex flex-col rounded-3xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
          >
            <div className="mb-3 flex items-start gap-3">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-foreground font-bold text-background">
                {b.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-sm font-bold text-foreground">
                    {b.name}
                  </h3>
                  {b.verified && (
                    <ShieldCheck className="size-4 shrink-0 text-accent" aria-label="Verified" />
                  )}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {b.category} · {b.area}
                </p>
              </div>
            </div>
            <div className="mb-4 flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 font-semibold text-foreground">
                <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                {b.rating}
                <span className="font-normal text-muted-foreground">
                  ({b.reviews})
                </span>
              </span>
              <span
                className={
                  b.open
                    ? "rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600"
                    : "rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground"
                }
              >
                {b.open ? "Open now" : "Closed"}
              </span>
            </div>
            <div className="mt-auto grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-label={`Call ${b.name}`}
                className="grid place-items-center rounded-xl border border-border bg-background py-2 text-foreground hover:border-foreground/20"
              >
                <Phone className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                aria-label={`WhatsApp ${b.name}`}
                className="grid place-items-center rounded-xl bg-emerald-500 py-2 text-white hover:opacity-90"
              >
                <MessageCircle className="size-4" aria-hidden />
              </button>
              <Link
                to="/shops"
                className="grid place-items-center rounded-xl bg-foreground py-2 text-xs font-bold text-background hover:opacity-90"
              >
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ProductThumb({ name }: { name: string }) {
  // Deterministic soft gradient thumbnail
  const hue = Math.abs(name.split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % 360;
  return (
    <div
      aria-hidden
      className="grid aspect-square place-items-center rounded-2xl"
      style={{
        background: `linear-gradient(135deg, oklch(0.94 0.05 ${hue}), oklch(0.88 0.07 ${(hue + 40) % 360}))`,
      }}
    >
      <ShoppingBag className="size-8 text-foreground/40" />
    </div>
  );
}

function PopularProducts() {
  const items = useRotated(POPULAR_PRODUCTS, "popular-products");
  return (
    <Section eyebrow="Trending in Raipur" title="Popular Products" cta="Shop all" ctaTo="/marketplace">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((p) => {
          const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
          return (
            <li
              key={p.name}
              className="group flex flex-col rounded-2xl border border-border bg-card p-3 transition-shadow hover:shadow-md"
            >
              <div className="relative mb-3">
                <ProductThumb name={p.name} />
                <button
                  type="button"
                  aria-label="Add to wishlist"
                  className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-background/90 text-foreground shadow-sm hover:text-accent"
                >
                  <Heart className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Quick view"
                  className="absolute left-2 top-2 grid size-8 place-items-center rounded-full bg-background/90 text-foreground shadow-sm opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Eye className="size-3.5" aria-hidden />
                </button>
                <span className="absolute bottom-2 left-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                  {off}% OFF
                </span>
              </div>
              <p className="mb-0.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {p.brand}
              </p>
              <h3 className="mb-1 line-clamp-2 text-xs font-semibold text-foreground">
                {p.name}
              </h3>
              <div className="mb-2 flex items-center gap-1 text-[11px]">
                <Star className="size-3 fill-accent text-accent" aria-hidden />
                <span className="font-semibold">{p.rating}</span>
              </div>
              <div className="mb-3 flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-foreground">
                  {formatINR(p.price)}
                </span>
                <span className="text-[11px] text-muted-foreground line-through">
                  {formatINR(p.mrp)}
                </span>
              </div>
              <button
                type="button"
                className="mt-auto flex items-center justify-center gap-1.5 rounded-full bg-foreground py-2 text-[11px] font-bold text-background hover:opacity-90"
              >
                <ShoppingCart className="size-3.5" aria-hidden />
                Add
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function PopularServices() {
  const items = useRotated(POPULAR_SERVICES, "popular-services");
  return (
    <Section eyebrow="Book in minutes" title="Popular Services" cta="All services" ctaTo="/services">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((s) => (
          <li
            key={s.name}
            className="flex flex-col rounded-3xl border border-border bg-card p-5 hover:shadow-md"
          >
            <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-accent/10 text-accent">
              <Wrench className="size-5" aria-hidden />
            </div>
            <h3 className="text-sm font-bold text-foreground">{s.name}</h3>
            <p className="mb-3 text-xs text-muted-foreground">by {s.provider}</p>
            <div className="mb-4 flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 font-semibold">
                <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                {s.rating}
              </span>
              <span className="text-muted-foreground">{s.jobs} booked</span>
            </div>
            <div className="mt-auto flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  Starts at
                </p>
                <p className="text-base font-bold text-foreground">
                  {formatINR(s.start)}
                </p>
              </div>
              <Link
                to="/services"
                className="rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90"
              >
                Book now
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Restaurants() {
  const items = useRotated(RESTAURANTS, "restaurants");
  return (
    <Section eyebrow="Hungry?" title="Restaurants near you" cta="Explore" ctaTo="/restaurants">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((r, idx) => (
          <li
            key={r.name}
            className="overflow-hidden rounded-3xl border border-border bg-card hover:shadow-md"
          >
            <div
              aria-hidden
              className="relative aspect-[16/10]"
              style={{
                background: `linear-gradient(135deg, oklch(0.72 0.13 ${(idx * 60) % 360}), oklch(0.55 0.15 ${(idx * 60 + 40) % 360}))`,
              }}
            >
              <Utensils className="absolute right-4 top-4 size-6 text-white/80" />
              <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-foreground">
                {r.price}
              </span>
            </div>
            <div className="p-4">
              <h3 className="mb-0.5 text-sm font-bold text-foreground">{r.name}</h3>
              <p className="mb-3 text-xs text-muted-foreground">{r.cuisine}</p>
              <div className="mb-3 flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-600">
                  <Star className="size-3 fill-emerald-600 text-emerald-600" aria-hidden />
                  {r.rating}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="size-3" aria-hidden />
                  {r.delivery}
                </span>
              </div>
              <Link
                to="/restaurants"
                className="block w-full rounded-full border border-border bg-background py-2 text-center text-xs font-bold text-foreground hover:border-foreground/20"
              >
                View menu
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Property() {
  const items = useRotated(PROPERTIES, "property");
  return (
    <Section eyebrow="Real estate" title="Property in Raipur" cta="All listings" ctaTo="/property">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p, i) => (
          <li
            key={p.title + i}
            className="overflow-hidden rounded-3xl border border-border bg-card hover:shadow-md"
          >
            <div
              aria-hidden
              className="relative aspect-[16/10]"
              style={{
                background: `linear-gradient(135deg, oklch(0.78 0.06 ${(i * 80 + 200) % 360}), oklch(0.62 0.08 ${(i * 80 + 240) % 360}))`,
              }}
            >
              <Building2 className="absolute right-4 top-4 size-6 text-white/80" />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-foreground">
                {p.type}
              </span>
            </div>
            <div className="p-4">
              <h3 className="text-sm font-bold text-foreground">{p.title}</h3>
              <p className="mb-2 text-xs text-muted-foreground">{p.locality}</p>
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-mono text-muted-foreground">{p.area}</span>
                <span className="text-base font-bold text-foreground">{p.price}</span>
              </div>
              <Link
                to="/property"
                className="block w-full rounded-full bg-foreground py-2 text-center text-xs font-bold text-background hover:opacity-90"
              >
                View details
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ListRow({
  items, tag,
}: {
  items: { title: string; price: string; area: string; tag: string }[];
  tag: string;
}) {
  return (
    <ul className="divide-y divide-border">
      {items.map((it) => (
        <li key={it.title} className="flex items-center gap-3 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            {tag === "sell" ? <ShoppingBag className="size-4" /> : <KeyRound className="size-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{it.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {it.tag} · {it.area}
            </p>
          </div>
          <span className="shrink-0 text-sm font-bold text-foreground">{it.price}</span>
        </li>
      ))}
    </ul>
  );
}

function TwoColumn() {
  const classifieds = useRotated(CLASSIFIEDS, "buy-sell");
  const rentals = useRotated(RENTALS, "rentals");
  return (
    <section className="grid gap-6 px-4 md:px-6 lg:grid-cols-2">
      <div className="rounded-3xl border border-border bg-card p-6">
        <header className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-foreground">Buy &amp; Sell</h2>
          <Link to="/buy-sell" className="text-xs font-bold uppercase tracking-wide text-accent">
            See all
          </Link>
        </header>
        <p className="mb-3 text-xs text-muted-foreground">
          Fresh classifieds posted in Raipur.
        </p>
        <ListRow items={classifieds} tag="sell" />
      </div>
      <div className="rounded-3xl border border-border bg-card p-6">
        <header className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-foreground">Rentals</h2>
          <Link to="/rentals" className="text-xs font-bold uppercase tracking-wide text-accent">
            See all
          </Link>
        </header>
        <p className="mb-3 text-xs text-muted-foreground">
          Rent equipment, vehicles &amp; more.
        </p>
        <ListRow items={rentals} tag="rent" />
      </div>
    </section>
  );
}

function Jobs() {
  const items = useRotated(JOBS, "jobs");
  return (
    <Section eyebrow="Careers in Raipur" title="Latest Jobs" cta="All jobs" ctaTo="/jobs">
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((j) => (
          <li
            key={j.title}
            className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 hover:shadow-md"
          >
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-foreground text-background">
              <Briefcase className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-bold text-foreground">{j.title}</h3>
              <p className="truncate text-xs text-muted-foreground">
                {j.company} · {j.type}
              </p>
              <div className="mt-1 flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">{j.salary}</span>
                <span>·</span>
                <span>{j.exp}</span>
              </div>
            </div>
            <Link
              to="/jobs"
              className="shrink-0 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background hover:opacity-90"
            >
              Apply
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Events() {
  const items = useRotated(EVENTS, "events");
  return (
    <Section eyebrow="What's on" title="Upcoming Events" cta="All events" ctaTo="/events">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((e, i) => (
          <li
            key={e.title}
            className="overflow-hidden rounded-3xl border border-border bg-card hover:shadow-md"
          >
            <div
              aria-hidden
              className="relative aspect-[16/10]"
              style={{
                background: `linear-gradient(135deg, oklch(0.6 0.15 ${(i * 90) % 360}), oklch(0.4 0.17 ${(i * 90 + 60) % 360}))`,
              }}
            >
              <Calendar className="absolute right-4 top-4 size-6 text-white/80" />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-foreground">
                {e.price}
              </span>
            </div>
            <div className="p-4">
              <h3 className="mb-1 text-sm font-bold text-foreground">{e.title}</h3>
              <p className="mb-3 text-xs text-muted-foreground">
                {e.date} · {e.venue}
              </p>
              <Link
                to="/events"
                className="block w-full rounded-full bg-foreground py-2 text-center text-xs font-bold text-background hover:opacity-90"
              >
                Register
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Offers() {
  const today = DEALS.slice(0, 2);
  return (
    <Section eyebrow="Save more" title="Offers & Coupons" cta="All offers" ctaTo="/deals">
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Today's deals — hero card */}
        <div className="rounded-3xl bg-foreground p-6 text-background lg:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="size-4 text-accent" aria-hidden />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              Today's deals
            </p>
          </div>
          <ul className="space-y-3">
            {today.map((d) => (
              <li key={d.slug}>
                <Link
                  to="/deals/$slug"
                  params={{ slug: d.slug }}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-background/10 p-3 hover:bg-background/20"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-background">
                      {d.merchant}
                    </p>
                    <p className="truncate text-[11px] text-background/70">
                      {d.headline}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent px-2 py-1 font-mono text-[10px] font-bold text-accent-foreground">
                    {d.offerPct}% OFF
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to="/deals"
            className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-accent"
          >
            View all <ArrowRight className="size-3" aria-hidden />
          </Link>
        </div>

        {/* Festival banner */}
        <div className="rounded-3xl bg-gradient-to-br from-[oklch(0.55_0.19_28)] to-[oklch(0.4_0.17_18)] p-6 text-white lg:col-span-1">
          <Sparkles className="mb-3 size-5" aria-hidden />
          <h3 className="mb-1 text-xl font-bold">Diwali Special</h3>
          <p className="mb-4 text-sm text-white/85">
            Extra 10% off across 40+ stores. Ends 5 Nov.
          </p>
          <div className="mb-3 flex items-center gap-2 text-xs text-white/85">
            <Timer className="size-4" aria-hidden />
            Limited time offer
          </div>
          <Link
            to="/deals"
            className="inline-block rounded-full bg-white px-4 py-2 text-xs font-bold text-foreground"
          >
            Grab now
          </Link>
        </div>

        {/* Coupons */}
        <div className="rounded-3xl border border-border bg-card p-6 lg:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <TicketPercent className="size-4 text-accent" aria-hidden />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              Coupons
            </p>
          </div>
          <ul className="space-y-2">
            {COUPONS.map((c) => (
              <li
                key={c.code}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {c.desc}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {c.tag}
                  </p>
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded-lg bg-foreground px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-tighter text-background hover:opacity-90"
                >
                  {c.code}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function Blogs() {
  const items = useRotated(BLOGS, "blogs");
  return (
    <Section eyebrow="Editorial" title="Latest from the Blog" cta="Read more" ctaTo="/blog">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((b, i) => (
          <li
            key={b.title}
            className="overflow-hidden rounded-3xl border border-border bg-card hover:shadow-md"
          >
            <div
              aria-hidden
              className="aspect-[16/10]"
              style={{
                background: `linear-gradient(135deg, oklch(0.85 0.06 ${(i * 70 + 20) % 360}), oklch(0.72 0.09 ${(i * 70 + 60) % 360}))`,
              }}
            />
            <div className="p-4">
              <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                {b.category} · {b.read}
              </p>
              <h3 className="mb-3 line-clamp-2 text-sm font-bold text-foreground">
                {b.title}
              </h3>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-accent"
              >
                Read more <ArrowRight className="size-3" aria-hidden />
              </Link>
            </div>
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
