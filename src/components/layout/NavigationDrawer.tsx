import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  LayoutGrid,
  BookMarked,
  Store,
  Star,
  Flame,
  Gift,
  ShoppingBag,
  UtensilsCrossed,
  Wrench,
  Building2,
  Car,
  Briefcase,
  PartyPopper,
  Newspaper,
  ChevronDown,
  X,
  Heart,
  Package,
  CalendarCheck,
  Bell,
  Bookmark,
  History,
  Ticket,
  LifeBuoy,
  Settings,
  MapPin,
  Pencil,
  LogOut,
  Sparkles,
  ShieldCheck,
  Users,
  ClipboardCheck,
  BarChart3,
  CreditCard,
  Search,
  ScrollText,
  Phone,
  BadgeCheck,
  Clock,
  Compass,
  Megaphone,
  HelpCircle,
  FileText,
  ShieldQuestion,
  Info,
  Mail,
  UserPlus,
  UserCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSessionUser } from "@/hooks/use-session-user";

type Item = { to: string; label: string; icon: typeof Home; badge?: string };

const MAIN: Item[] = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/places", label: "Places to Visit", icon: MapPin, badge: "New" },
  { to: "/directory", label: "Business Directory", icon: BookMarked },
  { to: "/deals", label: "Offers", icon: Gift, badge: "Hot" },
  { to: "/marketplace", label: "Marketplace", icon: ShoppingBag },
  { to: "/restaurants", label: "Restaurants", icon: UtensilsCrossed },
  { to: "/services", label: "Services", icon: Wrench },
  { to: "/property", label: "Property", icon: Building2 },
  { to: "/rentals", label: "Rentals", icon: Car },
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/events", label: "Events", icon: PartyPopper },
  { to: "/blog", label: "Blogs", icon: Newspaper },
];

const DIRECTORY: Item[] = [
  { to: "/directory", label: "All Businesses", icon: Store },
  { to: "/directory", label: "A–Z Directory", icon: ScrollText },
  { to: "/phone-directory", label: "Phone Directory", icon: Phone },
  { to: "/directory", label: "Verified Businesses", icon: BadgeCheck },
  { to: "/directory", label: "Open Now", icon: Clock },
  { to: "/directory", label: "Nearby Businesses", icon: Compass },
  { to: "/directory", label: "Newly Added", icon: Sparkles },
  { to: "/directory", label: "Premium Businesses", icon: Star },
];

const CATEGORIES: { label: string; slug: string }[] = [
  { label: "Shopping", slug: "shopping" },
  { label: "Beauty & Makeup", slug: "beauty" },
  { label: "Schools", slug: "education" },
  { label: "Coaching Centers", slug: "education" },
  { label: "Colleges", slug: "education" },
  { label: "Hospitals", slug: "health" },
  { label: "Doctors", slug: "health" },
  { label: "Clinics", slug: "health" },
  { label: "Restaurants", slug: "food" },
  { label: "Hotels", slug: "hotels" },
  { label: "Property", slug: "real-estate" },
  { label: "Automobile", slug: "auto" },
  { label: "Services", slug: "services" },
  { label: "Event Planners", slug: "events" },
  { label: "Wedding Services", slug: "wedding" },
  { label: "Photographers", slug: "photo" },
  { label: "Gym & Fitness", slug: "fitness" },
  { label: "Banks", slug: "finance" },
  { label: "Government Offices", slug: "govt" },
  { label: "NGO", slug: "ngo" },
  { label: "Electronics", slug: "electronics" },
  { label: "Jewellery", slug: "jewellery" },
  { label: "Fashion", slug: "fashion" },
  { label: "Furniture", slug: "furniture" },
  { label: "Hardware", slug: "hardware" },
  { label: "Pet Shops", slug: "pets" },
  { label: "Medical Stores", slug: "pharmacy" },
];

const USER_MENU: Item[] = [
  { to: "/account/wishlist", label: "Wishlist", icon: Heart },
  { to: "/account", label: "Orders", icon: Package },
  { to: "/account", label: "Bookings", icon: CalendarCheck },
  { to: "/account/notifications", label: "Notifications", icon: Bell },
  { to: "/account/wishlist", label: "Saved Businesses", icon: Bookmark },
  { to: "/account", label: "Recently Viewed", icon: History },
  { to: "/account", label: "Coupons", icon: Ticket },
  { to: "/contact", label: "Support", icon: LifeBuoy },
  { to: "/account/settings", label: "Settings", icon: Settings },
];

const VENDOR_MENU: Item[] = [
  { to: "/vendor", label: "Vendor Dashboard", icon: LayoutGrid },
  { to: "/vendor/shops", label: "Business Profile", icon: Store },
  { to: "/vendor", label: "Products", icon: ShoppingBag },
  { to: "/vendor", label: "Services", icon: Wrench },
  { to: "/vendor", label: "Orders", icon: Package },
  { to: "/vendor", label: "Bookings", icon: CalendarCheck },
  { to: "/vendor", label: "Customers", icon: Users },
  { to: "/vendor", label: "CRM", icon: ClipboardCheck },
  { to: "/vendor", label: "Analytics", icon: BarChart3 },
  { to: "/vendor", label: "Payments", icon: CreditCard },
  { to: "/vendor", label: "Subscription", icon: Sparkles },
];

const ADMIN_MENU: Item[] = [
  { to: "/admin/widgets", label: "Dashboard", icon: LayoutGrid },
  { to: "/admin/applications", label: "Users", icon: Users },
  { to: "/admin/applications", label: "Vendors", icon: Store },
  { to: "/admin/applications", label: "Approvals", icon: ClipboardCheck },
  { to: "/admin/applications", label: "Reports", icon: BarChart3 },
  { to: "/admin/applications", label: "Payments", icon: CreditCard },
  { to: "/admin/applications", label: "Categories", icon: LayoutGrid },
  { to: "/admin/applications", label: "SEO", icon: Search },
  { to: "/admin/widgets", label: "Settings", icon: Settings },
];

const BOTTOM: Item[] = [
  { to: "/about", label: "About Us", icon: Info },
  { to: "/contact", label: "Contact", icon: Mail },
  { to: "/privacy", label: "Privacy Policy", icon: ShieldCheck },
  { to: "/terms", label: "Terms", icon: FileText },
  { to: "/contact", label: "FAQ", icon: HelpCircle },
  { to: "/contact", label: "Help & Support", icon: ShieldQuestion },
  { to: "/vendor/onboarding", label: "Become a Vendor", icon: UserPlus },
  { to: "/contact", label: "Advertise With Us", icon: Megaphone },
];

export function NavigationDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile, isVendor, isAdmin, signOut } = useSessionUser();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    directory: true,
    categories: false,
    user: false,
    vendor: false,
    admin: false,
    more: false,
  });

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  const toggle = (key: string) =>
    setExpanded((s) => ({ ...s, [key]: !s[key] }));

  const initials = (profile?.full_name || user?.email || "G")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-sm"
            aria-hidden
          />
          <motion.aside
            key="drawer"
            role="dialog"
            aria-label="Main navigation"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="fixed inset-y-0 left-0 z-[70] flex w-[88vw] max-w-[380px] flex-col bg-background/95 shadow-2xl backdrop-blur-xl supports-[backdrop-filter]:bg-background/80"
          >
            {/* Sticky top */}
            <div className="sticky top-0 z-10 border-b border-border bg-background/90 px-5 py-4 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-foreground to-foreground/70 text-background shadow-sm">
                    {profile?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.avatar_url}
                        alt=""
                        className="size-12 rounded-2xl object-cover"
                      />
                    ) : user ? (
                      <span className="text-sm font-bold">{initials}</span>
                    ) : (
                      <UserCircle2 className="size-6" />
                    )}
                  </div>
                  <div className="min-w-0">
                    {user ? (
                      <>
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {profile?.full_name || user.email}
                          </p>
                          {isVendor && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                              <BadgeCheck className="size-3" /> Vendor
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={onClose}
                          className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          <MapPin className="size-3" /> Raipur, Chhattisgarh
                          <span className="mx-1 opacity-40">·</span>
                          <Link to="/profile" className="inline-flex items-center gap-0.5 hover:text-foreground">
                            <Pencil className="size-3" /> Edit
                          </Link>
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-foreground">
                          Welcome, Guest
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          <MapPin className="mr-0.5 inline size-3" />
                          Raipur, Chhattisgarh
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation"
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              {!user && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    to="/auth"
                    className="rounded-full bg-foreground py-2 text-center text-xs font-semibold text-background"
                  >
                    Login
                  </Link>
                  <Link
                    to="/auth"
                    className="rounded-full border border-border bg-card py-2 text-center text-xs font-semibold text-foreground"
                  >
                    Register
                  </Link>
                </div>
              )}
              <Link
                to="/vendor/onboarding"
                className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-accent to-accent/80 px-4 py-3 text-background shadow-sm"
              >
                <span className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-background/15">
                    <Store className="size-4" aria-hidden />
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="text-sm font-bold">List Your Business</span>
                    <span className="text-[11px] opacity-90">Free during launch · Reach 100k+ locals</span>
                  </span>
                </span>
                <UserPlus className="size-4 opacity-90" aria-hidden />
              </Link>
            </div>

            {/* Scroll area */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-width:thin]">
              <Section>
                {MAIN.map((it) => (
                  <Row
                    key={it.label}
                    item={it}
                    active={pathname === it.to}
                  />
                ))}
              </Section>

              <Group
                title="Business Directory"
                icon={BookMarked}
                open={expanded.directory}
                onToggle={() => toggle("directory")}
              >
                {DIRECTORY.map((it) => (
                  <Row key={it.label} item={it} nested />
                ))}
              </Group>

              <Group
                title="Categories"
                icon={LayoutGrid}
                open={expanded.categories}
                onToggle={() => toggle("categories")}
              >
                <div className="grid grid-cols-2 gap-1 px-1">
                  {CATEGORIES.map((c) => (
                    <Link
                      key={c.label}
                      to="/directory"
                      className="truncate rounded-xl px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </Group>

              {user && (
                <Group
                  title="My Account"
                  icon={UserCircle2}
                  open={expanded.user}
                  onToggle={() => toggle("user")}
                >
                  {USER_MENU.map((it) => (
                    <Row key={it.label} item={it} nested />
                  ))}
                </Group>
              )}

              {isVendor && (
                <Group
                  title="Vendor"
                  icon={Store}
                  open={expanded.vendor}
                  onToggle={() => toggle("vendor")}
                >
                  {VENDOR_MENU.map((it) => (
                    <Row key={it.label} item={it} nested />
                  ))}
                </Group>
              )}

              {isAdmin && (
                <Group
                  title="Admin"
                  icon={ShieldCheck}
                  open={expanded.admin}
                  onToggle={() => toggle("admin")}
                >
                  {ADMIN_MENU.map((it) => (
                    <Row key={it.label} item={it} nested />
                  ))}
                </Group>
              )}

              <Group
                title="More"
                icon={Info}
                open={expanded.more}
                onToggle={() => toggle("more")}
              >
                {BOTTOM.map((it) => (
                  <Row key={it.label} item={it} nested />
                ))}
              </Group>

              {user && (
                <button
                  type="button"
                  onClick={() => {
                    void signOut().then(onClose);
                  }}
                  className="mt-3 flex w-full items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              )}

              <p className="mt-4 px-2 pb-2 text-center text-[10px] uppercase tracking-widest text-muted-foreground">
                Raipur Deal · Made in Chhattisgarh
              </p>
            </div>

            {/* Trending strip */}
            <div className="sticky bottom-0 border-t border-border bg-background/95 px-3 py-2 backdrop-blur-xl">
              <div className="flex items-center gap-1">
                <MiniAction to="/deals" label="Trending" icon={Flame} />
                <MiniAction to="/directory" label="Featured" icon={Star} />
                <MiniAction to="/vendor/onboarding" label="List Business" icon={UserPlus} />
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 flex flex-col gap-0.5">{children}</div>;
}

function Row({
  item,
  active,
  nested,
}: {
  item: Item;
  active?: boolean;
  nested?: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className={cn(
        "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors",
        nested ? "pl-4 text-[13px]" : "",
        active
          ? "bg-foreground text-background"
          : "text-foreground/85 hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-xl border transition-colors",
          active
            ? "border-transparent bg-background/15 text-background"
            : "border-border bg-card text-foreground/70 group-hover:text-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge && (
        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function Group({
  title,
  icon: Icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  icon: typeof Home;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-1.5 rounded-2xl border border-border/60 bg-card/60">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-border bg-background text-foreground/70">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="flex-1 truncate text-sm font-semibold text-foreground">
          {title}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-0.5 px-1.5 pb-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniAction({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: typeof Home;
}) {
  return (
    <Link
      to={to}
      className="flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Link>
  );
}