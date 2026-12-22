import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Store, LayoutList, ShoppingBag, Utensils, Hotel, TreePalm,
  Stethoscope, GraduationCap, Briefcase, Home as HomeIcon, Boxes, Wrench,
  CalendarDays, MapPin, MessageSquare, Users, ClipboardList, FileText,
  Image as ImageIcon, LayoutTemplate, Layers, Megaphone, Ticket, Tag,
  Bell, Sparkles, Search, LineChart, FileSpreadsheet, Download, Database,
  Settings, Menu, Command, Sun, Moon, LogOut, ChevronDown, ChevronRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { checkIsAdmin } from "@/lib/admin/admin.functions";
import { CommandPalette } from "./CommandPalette";

type NavItem = { label: string; to?: string; icon?: any; children?: NavItem[] };

export const ADMIN_NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [
    { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
    { label: "Activity", to: "/admin/activity", icon: ClipboardList },
  ]},
  { group: "Directory", items: [
    { label: "Businesses", to: "/admin/businesses", icon: Store },
    { label: "Categories", to: "/admin/categories", icon: LayoutList },
    { label: "Areas", to: "/admin/areas", icon: MapPin },
    { label: "Reviews", to: "/admin/reviews", icon: MessageSquare },
  ]},
  { group: "Verticals", items: [
    { label: "Restaurants", to: "/admin/verticals/restaurants", icon: Utensils },
    { label: "Hotels & Resorts", to: "/admin/verticals/hotels", icon: Hotel },
    { label: "Places & Travel", to: "/admin/verticals/places", icon: TreePalm },
    { label: "Doctors & Health", to: "/admin/verticals/health", icon: Stethoscope },
    { label: "Education", to: "/admin/verticals/education", icon: GraduationCap },
    { label: "Jobs", to: "/admin/verticals/jobs", icon: Briefcase },
    { label: "Property", to: "/admin/verticals/property", icon: HomeIcon },
    { label: "Marketplace", to: "/admin/verticals/marketplace", icon: Boxes },
    { label: "Services", to: "/admin/verticals/services", icon: Wrench },
    { label: "Events", to: "/admin/verticals/events", icon: CalendarDays },
  ]},
  { group: "Frontend", items: [
    { label: "Homepage Builder", to: "/admin/homepage", icon: LayoutTemplate },
    { label: "Widgets", to: "/admin/widgets", icon: Layers },
    { label: "Menus", to: "/admin/menus", icon: Menu },
    { label: "Banners", to: "/admin/banners", icon: Megaphone },
  ]},
  { group: "Commerce", items: [
    { label: "Orders & Delivery", to: "/commerce-admin", icon: ShoppingBag },
    { label: "Vendors", to: "/admin/vendors", icon: Users },
    { label: "Applications", to: "/admin/applications", icon: ClipboardList },
    { label: "Offers", to: "/admin/offers", icon: Tag },
    { label: "Coupons", to: "/admin/coupons", icon: Ticket },
  ]},
  { group: "Content", items: [
    { label: "Blog", to: "/admin/blog", icon: FileText },
    { label: "Media Library", to: "/admin/media", icon: ImageIcon },
  ]},
  { group: "Engagement", items: [
    { label: "Notifications", to: "/admin/notifications", icon: Bell },
    { label: "AI Guide", to: "/admin/ai-guide", icon: Sparkles },
    { label: "Search Manager", to: "/admin/search", icon: Search },
    { label: "SEO", to: "/admin/seo", icon: LineChart },
  ]},
  { group: "Users", items: [
    { label: "Users & Roles", to: "/admin/users", icon: Users },
  ]},
  { group: "Data & System", items: [
    { label: "Analytics", to: "/admin/analytics", icon: LineChart },
    { label: "Reports", to: "/admin/reports", icon: FileSpreadsheet },
    { label: "Import / Export", to: "/admin/import-export", icon: Download },
    { label: "Demo Data", to: "/admin/demo-data", icon: Database },
    { label: "Settings", to: "/admin/settings", icon: Settings },
  ]},
];

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("admin-theme");
    const isDark = saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("admin-theme", next ? "dark" : "light");
  };
  return (
    <button
      onClick={toggle}
      className="inline-flex items-center justify-center rounded-md border border-border p-2 hover:bg-accent"
      aria-label="Toggle theme"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Auto-expand group containing current route
    const next: Record<string, boolean> = {};
    ADMIN_NAV.forEach((g) => {
      if (g.items.some((i) => i.to && pathname.startsWith(i.to))) next[g.group] = true;
    });
    setOpen((p) => ({ ...p, ...next }));
  }, [pathname]);

  return (
    <nav className="flex-1 overflow-y-auto py-2 px-2 text-sm">
      {ADMIN_NAV.map((group) => {
        const isOpen = open[group.group] ?? true;
        return (
          <div key={group.group} className="mb-1">
            <button
              onClick={() => setOpen((p) => ({ ...p, [group.group]: !isOpen }))}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              {group.group}
              {isOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
            {isOpen && (
              <ul className="mt-1 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.to === pathname || (item.to && item.to !== "/admin" && pathname.startsWith(item.to));
                  return (
                    <li key={item.label}>
                      <Link
                        to={item.to as any}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-foreground/70 hover:bg-accent hover:text-foreground",
                        )}
                      >
                        {Icon && <Icon className="size-4" />}
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({ title, children }: { title?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const check = useServerFn(checkIsAdmin);
  const q = useQuery({ queryKey: ["admin", "is-admin"], queryFn: () => check(), staleTime: 60_000 });

  useEffect(() => {
    if (q.data && !q.data.isAdmin) navigate({ to: "/" });
  }, [q.data, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  if (q.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Loading admin…
      </div>
    );
  }
  if (q.data && !q.data.isAdmin) return null;

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex sticky top-0 h-screen w-64 flex-col border-r border-border bg-background">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <div className="grid size-8 place-items-center rounded-md bg-gradient-to-br from-primary to-purple-500 text-primary-foreground font-bold">R</div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">Raipur Deal</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Admin</p>
          </div>
        </div>
        <SidebarNav />
        <div className="border-t border-border p-2">
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/70 hover:bg-accent hover:text-foreground"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-background">
            <div className="flex h-14 items-center gap-2 border-b border-border px-4">
              <div className="grid size-8 place-items-center rounded-md bg-gradient-to-br from-primary to-purple-500 text-primary-foreground font-bold">R</div>
              <span className="text-sm font-semibold">Admin</span>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur">
          <button
            className="lg:hidden inline-flex size-9 items-center justify-center rounded-md border border-border"
            onClick={() => setMobileOpen(true)}
            aria-label="Menu"
          >
            <Menu className="size-4" />
          </button>
          <h1 className="text-sm font-semibold text-foreground truncate">{title ?? "Admin"}</h1>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Command className="size-3.5" /> Search
              <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px]">⌘K</span>
            </button>
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 min-w-0 p-4 md:p-6">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}