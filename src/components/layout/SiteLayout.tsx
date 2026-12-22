import { lazy, Suspense, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Search,
  Menu,
  Heart,
  Bell,
  ShoppingBag,
  ChevronDown,
  BookMarked,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { DIRECTORY_GROUPS } from "@/lib/directory-groups";
import { useCart } from "@/lib/commerce/use-cart";
import { cartCount } from "@/lib/commerce/cart";
import { LocationPill } from "@/components/location/LocationPill";

// Below-the-fold / interaction-gated — lazy split off the initial bundle.
const RightSidebar = lazy(() =>
  import("@/components/sidebar/RightSidebar").then((m) => ({ default: m.RightSidebar })),
);
const NavigationDrawer = lazy(() =>
  import("@/components/layout/NavigationDrawer").then((m) => ({ default: m.NavigationDrawer })),
);

const NAV = [
  { to: "/directory", label: "Directory" },
  { to: "/shopping", label: "Shop" },
  { to: "/services", label: "Services" },
  { to: "/property", label: "Property" },
  { to: "/rentals", label: "Rentals" },
  { to: "/restaurants", label: "Restaurants" },
  { to: "/jobs", label: "Jobs" },
  { to: "/events", label: "Events" },
  { to: "/deals", label: "Deals" },
  { to: "/blog", label: "Blog" },
] as const;

export function SiteLayout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader onOpenDrawer={() => setDrawerOpen(true)} />
      <div className="mx-auto grid max-w-[1400px] gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-6 lg:py-6">
        <main className="min-w-0">{children}</main>
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <Suspense fallback={<div className="h-64" aria-hidden />}>
              <RightSidebar />
            </Suspense>
          </div>
        </div>
      </div>
      <SiteFooter />
      {drawerOpen && (
        <Suspense fallback={null}>
          <NavigationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

function SiteHeader({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const [dirOpen, setDirOpen] = useState(false);
  const { cart } = useCart();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground hover:border-foreground/20"
        >
          <Menu className="size-4" aria-hidden />
        </button>
        <Link to="/" className="flex items-baseline gap-1 shrink-0">
          <span className="text-lg font-bold tracking-tight">Raipur</span>
          <span className="font-serif italic text-lg text-accent">Deal</span>
        </Link>
        <LocationPill />
        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.to);
            if (item.to === "/directory") {
              return (
                <div
                  key={item.to}
                  className="relative"
                  onMouseEnter={() => setDirOpen(true)}
                  onMouseLeave={() => setDirOpen(false)}
                >
                  <Link
                    to={item.to}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                    <ChevronDown className="size-3.5" aria-hidden />
                  </Link>
                  {dirOpen && (
                    <div className="absolute left-0 top-full z-50 min-w-[560px] pt-2">
                      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-card p-3 shadow-lg">
                        {DIRECTORY_GROUPS.map((g) => (
                          <Link
                            key={g.slug}
                            to={
                              g.slug === "all"
                                ? "/directory"
                                : "/directory/$slug"
                            }
                            params={
                              g.slug === "all" ? undefined : { slug: g.slug }
                            }
                            onClick={() => setDirOpen(false)}
                            className="flex flex-col gap-0.5 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted"
                          >
                            <span className="font-semibold">{g.title}</span>
                            <span className="line-clamp-1 text-[11px] text-muted-foreground">
                              {g.description}
                            </span>
                          </Link>
                        ))}
                        <Link
                          to="/phone-directory"
                          onClick={() => setDirOpen(false)}
                          className="col-span-2 mt-1 flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold hover:bg-muted"
                        >
                          <span className="inline-flex items-center gap-2">
                            <BookMarked className="size-4" aria-hidden />
                            Phone Directory
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            Every business, one tap away →
                          </span>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/search"
            className="grid size-10 place-items-center rounded-full border border-border bg-card text-foreground hover:border-foreground/20"
            aria-label="Search"
          >
            <Search className="size-4" aria-hidden />
          </Link>
          <Link
            to="/deals"
            aria-label="Wishlist"
            className="hidden size-10 place-items-center rounded-full border border-border bg-card text-foreground hover:border-foreground/20 sm:grid"
          >
            <Heart className="size-4" aria-hidden />
          </Link>
          <Link
            to="/deals"
            aria-label="Notifications"
            className="relative hidden size-10 place-items-center rounded-full border border-border bg-card text-foreground hover:border-foreground/20 sm:grid"
          >
            <Bell className="size-4" aria-hidden />
            <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />
          </Link>
          <Link
            to="/cart"
            aria-label={`Cart, ${cartCount(cart)} items`}
            className="relative grid size-10 place-items-center rounded-full border border-border bg-card text-foreground hover:border-foreground/20"
          >
            <ShoppingBag className="size-4" aria-hidden />
            {cartCount(cart)>0 && <span className="absolute -right-1 -top-1 rounded-full bg-foreground px-1.5 text-[10px] font-bold text-background">{cartCount(cart)}</span>}
          </Link>
          <Link
            to="/auth"
            className="hidden rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-foreground/90 md:inline-flex"
          >
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4 md:px-6">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold">Raipur</span>
            <span className="font-serif italic text-lg text-accent">Deal</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            The trusted local marketplace for Raipur — shop, hire, rent, eat and explore.
          </p>
        </div>
        <FooterCol
          title="Explore"
          links={[
            ["/marketplace", "Shop"],
            ["/services", "Services"],
            ["/property", "Property"],
            ["/rentals", "Rentals"],
            ["/buy-sell", "Buy & Sell"],
          ]}
        />
        <FooterCol
          title="City"
          links={[
            ["/restaurants", "Restaurants"],
            ["/jobs", "Jobs"],
            ["/events", "Events"],
            ["/deals", "Deals"],
            ["/blog", "Blog"],
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            ["/about", "About"],
            ["/contact", "Contact"],
            ["/privacy", "Privacy"],
            ["/terms", "Terms"],
            ["/vendor", "For Business"],
          ]}
        />
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground md:flex-row md:px-6">
          <span>
            © {new Date().getFullYear()} Raipur Deal. Made with care in Chhattisgarh. Built by{" "}
            <a
              href="https://brandfox.in"
              target="_blank"
              rel="noopener"
              className="underline hover:text-foreground"
              title="Brandfox - Digital Marketing & Software Agency in Raipur"
            >
              Brandfox digital marketing
            </a>
          </span>
          <span>
            Business data ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-foreground"
            >
              OpenStreetMap contributors
            </a>
            , ODbL.
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: readonly (readonly [string, string])[];
}) {
  return (
    <div>
      <h4 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground">
        {title}
      </h4>
      <ul className="space-y-2">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link
              to={to}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}