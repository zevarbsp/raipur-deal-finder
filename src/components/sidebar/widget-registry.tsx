import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sparkles, Flame, Star, ShoppingBag, Wrench, Home, Briefcase,
  Calendar, BookOpen, Smartphone, Megaphone, Store, Headphones,
  MessageCircle, Mail, Award, Zap, TrendingUp,
} from "lucide-react";
import { DEALS, formatINR } from "@/lib/deals";
import type { SidebarWidget } from "@/lib/widgets.functions";

type ShellProps = {
  widget: SidebarWidget;
  icon: ReactNode;
  accent?: boolean;
  children: ReactNode;
};

function Shell({ widget, icon, accent, children }: ShellProps) {
  return (
    <section
      aria-labelledby={`w-${widget.id}`}
      className={
        accent
          ? "rounded-3xl bg-foreground p-5 text-background"
          : "rounded-3xl border border-border bg-card p-5"
      }
    >
      <header className="mb-3 flex items-center gap-2">
        <span
          className={
            accent
              ? "grid size-8 place-items-center rounded-full bg-background/10 text-accent"
              : "grid size-8 place-items-center rounded-full bg-accent/10 text-accent"
          }
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h4
            id={`w-${widget.id}`}
            className={
              accent
                ? "truncate text-sm font-bold text-background"
                : "truncate text-sm font-bold text-foreground"
            }
          >
            {widget.title}
          </h4>
          {widget.subtitle && (
            <p
              className={
                accent
                  ? "truncate text-[11px] text-background/70"
                  : "truncate text-[11px] text-muted-foreground"
              }
            >
              {widget.subtitle}
            </p>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

function DealList({ items }: { items: typeof DEALS }) {
  return (
    <ul className="space-y-2">
      {items.map((d) => (
        <li key={d.slug}>
          <Link
            to="/deals/$slug"
            params={{ slug: d.slug }}
            className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-xs transition-colors hover:bg-background"
          >
            <span className="min-w-0 truncate font-semibold text-foreground">
              {d.merchant}
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-tighter text-accent">
              {formatINR(d.priceNow)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Renderer = (w: SidebarWidget) => ReactNode;

export const WIDGET_REGISTRY: Record<string, Renderer> = {
  featured_offers: (w) => (
    <Shell widget={w} icon={<Sparkles className="size-4" />}>
      <DealList items={DEALS.slice(0, 3)} />
      <Link to="/deals" className="mt-3 block text-[11px] font-bold uppercase tracking-wide text-accent">
        See all →
      </Link>
    </Shell>
  ),
  todays_deals: (w) => (
    <Shell widget={w} icon={<Zap className="size-4" />}>
      <DealList items={DEALS.slice(1, 4)} />
    </Shell>
  ),
  festival_deals: (w) => (
    <Shell widget={w} icon={<Flame className="size-4" />}>
      <DealList items={DEALS.slice(0, 3)} />
    </Shell>
  ),
  trending_products: (w) => (
    <Shell widget={w} icon={<TrendingUp className="size-4" />}>
      <ul className="grid grid-cols-2 gap-2">
        {["Kurta Set", "Bluetooth Speaker", "Ethnic Diya", "Yoga Mat"].map((p) => (
          <li key={p}>
            <Link
              to="/marketplace"
              className="block truncate rounded-xl border border-border bg-background px-3 py-2 text-[11px] font-semibold text-foreground hover:border-foreground/20"
            >
              {p}
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  ),
  popular_services: (w) => (
    <Shell widget={w} icon={<Wrench className="size-4" />}>
      <ul className="space-y-1.5 text-xs">
        {["AC Servicing", "Home Deep Clean", "Salon at Home", "Pest Control"].map((s) => (
          <li key={s}>
            <Link to="/services" className="block truncate text-foreground hover:text-accent">
              · {s}
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  ),
  top_rated: (w) => (
    <Shell widget={w} icon={<Award className="size-4" />}>
      <ul className="space-y-2 text-xs">
        {DEALS.slice(0, 3).map((d) => (
          <li key={d.slug} className="flex items-center justify-between gap-3">
            <Link to="/shops" className="min-w-0 truncate font-semibold text-foreground hover:text-accent">
              {d.merchant}
            </Link>
            <span className="shrink-0 font-mono text-[10px] text-accent">{d.rating} ★</span>
          </li>
        ))}
      </ul>
    </Shell>
  ),
  sponsored: (w) => (
    <Shell widget={w} icon={<Star className="size-4" />}>
      <p className="text-xs text-muted-foreground">Verified partner spotlight rotates daily.</p>
      <Link to="/shops" className="mt-3 block text-[11px] font-bold uppercase tracking-wide text-accent">
        Browse partners →
      </Link>
    </Shell>
  ),
  featured_vendors: (w) => (
    <Shell widget={w} icon={<Store className="size-4" />}>
      <ul className="space-y-1.5 text-xs">
        {DEALS.slice(0, 4).map((d) => (
          <li key={d.slug}>
            <Link to="/shops" className="block truncate text-foreground hover:text-accent">
              · {d.merchant}
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  ),
  recent_listings: (w) => (
    <Shell widget={w} icon={<ShoppingBag className="size-4" />}>
      <ul className="space-y-1.5 text-xs text-foreground">
        <li>· Royal Enfield 350 (2022)</li>
        <li>· 2BHK — Shankar Nagar</li>
        <li>· iPhone 13 — excellent</li>
      </ul>
    </Shell>
  ),
  upcoming_events: (w) => (
    <Shell widget={w} icon={<Calendar className="size-4" />}>
      <ul className="space-y-2 text-xs">
        <li>
          <p className="font-semibold text-foreground">Raipur Startup Meetup</p>
          <p className="text-muted-foreground">Sat · Marine Drive</p>
        </li>
        <li>
          <p className="font-semibold text-foreground">Chhattisgarh Food Fest</p>
          <p className="text-muted-foreground">Next Sun · Nagar Nigam</p>
        </li>
      </ul>
    </Shell>
  ),
  latest_jobs: (w) => (
    <Shell widget={w} icon={<Briefcase className="size-4" />}>
      <ul className="space-y-1.5 text-xs">
        <li className="truncate text-foreground">React Developer · ₹35k–55k</li>
        <li className="truncate text-foreground">Store Manager · ₹22k</li>
        <li className="truncate text-foreground">Delivery Partner · ₹18k</li>
      </ul>
    </Shell>
  ),
  popular_blogs: (w) => (
    <Shell widget={w} icon={<BookOpen className="size-4" />}>
      <ul className="space-y-1.5 text-xs">
        <li>
          <Link to="/blog" className="truncate text-foreground hover:text-accent">
            Best cafés in Raipur (2026)
          </Link>
        </li>
        <li>
          <Link to="/blog" className="truncate text-foreground hover:text-accent">
            Where to buy Kosa silk
          </Link>
        </li>
      </ul>
    </Shell>
  ),
  mobile_app: (w) => (
    <Shell widget={w} icon={<Smartphone className="size-4" />} accent>
      <p className="text-xs text-background/80">Deals in your pocket. iOS & Android — launching soon.</p>
      <button
        type="button"
        className="mt-3 w-full rounded-full bg-accent px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-accent-foreground"
      >
        Notify me
      </button>
    </Shell>
  ),
  advertise: (w) => (
    <Shell widget={w} icon={<Megaphone className="size-4" />}>
      <p className="text-xs text-muted-foreground">
        Reach 100k+ Raipur locals across offers, search & feed.
      </p>
      <Link
        to="/contact"
        className="mt-3 inline-block text-[11px] font-bold uppercase tracking-wide text-accent"
      >
        Get a quote →
      </Link>
    </Shell>
  ),
  become_vendor: (w) => (
    <Shell widget={w} icon={<Store className="size-4" />}>
      <p className="text-xs text-muted-foreground">
        List your shop, restaurant or service — free during launch.
      </p>
      <Link
        to="/vendor"
        className="mt-3 inline-block rounded-full bg-foreground px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-background"
      >
        Get started
      </Link>
    </Shell>
  ),
  customer_support: (w) => (
    <Shell widget={w} icon={<Headphones className="size-4" />}>
      <p className="text-xs text-foreground">
        We're here <span className="font-bold">9am – 9pm</span>, every day.
      </p>
      <Link to="/contact" className="mt-2 block text-[11px] font-bold uppercase tracking-wide text-accent">
        Contact us →
      </Link>
    </Shell>
  ),
  whatsapp_support: (w) => (
    <Shell widget={w} icon={<MessageCircle className="size-4" />} accent>
      <p className="text-xs text-background/80">
        Quick help via WhatsApp. Reply within an hour.
      </p>
      <a
        href="https://wa.me/919999999999"
        target="_blank"
        rel="noreferrer"
        className="mt-3 block rounded-full bg-accent px-3 py-2 text-center text-[11px] font-bold uppercase tracking-wide text-accent-foreground"
      >
        Chat on WhatsApp
      </a>
    </Shell>
  ),
  newsletter: (w) => (
    <Shell widget={w} icon={<Mail className="size-4" />}>
      <p className="mb-3 text-xs text-muted-foreground">
        The best of Raipur, weekly. No spam.
      </p>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-col gap-2"
      >
        <input
          type="email"
          required
          placeholder="you@email.com"
          aria-label="Email"
          className="w-full rounded-full border border-border bg-background px-3 py-2 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="submit"
          className="rounded-full bg-foreground px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-background"
        >
          Subscribe
        </button>
      </form>
    </Shell>
  ),
};

export const WIDGET_ORDER: string[] = [
  "featured_offers",
  "todays_deals",
  "festival_deals",
  "trending_products",
  "popular_services",
  "top_rated",
  "sponsored",
  "featured_vendors",
  "recent_listings",
  "upcoming_events",
  "latest_jobs",
  "popular_blogs",
  "mobile_app",
  "advertise",
  "become_vendor",
  "customer_support",
  "whatsapp_support",
  "newsletter",
];