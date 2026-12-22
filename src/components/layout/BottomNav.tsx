import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Tag, Store, User, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
  { to: "/marketplace", label: "Shop", icon: ShoppingBag, match: (p: string) => p.startsWith("/marketplace") },
  {
    to: "/shops",
    label: "Shops",
    icon: Store,
    match: (p: string) => p.startsWith("/shops"),
  },
  {
    to: "/deals",
    label: "Deals",
    icon: Tag,
    match: (p: string) => p.startsWith("/deals"),
  },
  {
    to: "/account",
    label: "Account",
    icon: User,
    match: (p: string) => p.startsWith("/account") || p.startsWith("/profile"),
  },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-4 left-1/2 z-50 flex w-[92%] max-w-[380px] -translate-x-1/2 items-center justify-around rounded-[28px] border border-white/10 bg-foreground/95 px-2 py-2.5 shadow-2xl backdrop-blur-xl"
    >
      {items.map((item) => {
        const active = item.match(pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-11 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition-colors",
              active ? "text-background" : "text-background/50",
            )}
          >
            <span
              className={cn(
                "grid size-6 place-items-center",
                active && "text-accent",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}