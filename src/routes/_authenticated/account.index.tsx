import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin,
  Heart,
  MessageSquare,
  Bell,
  Ticket,
  ShoppingBag,
  Calendar,
  LogOut,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccountShell, SectionCard } from "@/components/account/AccountShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/")({
  head: () => ({
    meta: [
      { title: "Your account — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AccountHome,
});

function AccountHome() {
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["account", "overview"],
    queryFn: async () => {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes.user?.id;
      if (!uid) throw new Error("Not signed in");
      const [{ data: profile }, wishlist, reviews, notifications, addresses] = await Promise.all([
        supabase.from("profiles").select("full_name, avatar_url").eq("id", uid).maybeSingle(),
        supabase.from("wishlist").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", uid).is("read_at", null),
        supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", uid),
      ]);
      return {
        email: userRes.user?.email ?? "",
        name: profile?.full_name ?? "",
        counts: {
          wishlist: wishlist.count ?? 0,
          reviews: reviews.count ?? 0,
          notifications: notifications.count ?? 0,
          addresses: addresses.count ?? 0,
        },
      };
    },
  });

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  };

  const tiles: Array<{
    to: string;
    label: string;
    icon: typeof MapPin;
    hint: string;
  }> = [
    { to: "/account/addresses", label: "Addresses", icon: MapPin, hint: `${data?.counts.addresses ?? 0} saved` },
    { to: "/account/wishlist", label: "Wishlist", icon: Heart, hint: `${data?.counts.wishlist ?? 0} items` },
    { to: "/account/reviews", label: "Reviews", icon: MessageSquare, hint: `${data?.counts.reviews ?? 0} written` },
    { to: "/account/notifications", label: "Alerts", icon: Bell, hint: `${data?.counts.notifications ?? 0} unread` },
  ];

  return (
    <AccountShell
      title={data?.name ? `Hi, ${data.name.split(" ")[0]}` : "Your account"}
      description={data?.email}
    >
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to as "/account/addresses"}
                className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground"
              >
                <Icon className="size-5 text-accent" aria-hidden />
                <div className="mt-3 text-sm font-semibold">{t.label}</div>
                <div className="text-xs text-muted-foreground">{t.hint}</div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-6 space-y-4">
        <SectionCard title="Orders">
          <ComingSoonRow icon={ShoppingBag} label="Order history" hint="Your purchases will appear here." />
          <ComingSoonRow icon={Ticket} label="Coupons & offers" hint="Saved discount codes will live here." />
        </SectionCard>

        <SectionCard title="Bookings">
          <ComingSoonRow icon={Calendar} label="Booking history" hint="Appointments with services & venues." />
        </SectionCard>

        <SectionCard title="Account">
          <Link
            to="/profile"
            className="flex items-center justify-between rounded-xl border border-border px-3 py-3 text-sm hover:bg-muted/40"
          >
            <span className="font-medium">Edit profile</span>
            <span className="text-xs text-muted-foreground">Name, phone, avatar →</span>
          </Link>
          <Link
            to="/account/settings"
            className="mt-2 flex items-center justify-between rounded-xl border border-border px-3 py-3 text-sm hover:bg-muted/40"
          >
            <span className="font-medium">Settings</span>
            <span className="text-xs text-muted-foreground">Notifications, delete account →</span>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={handleSignOut}
            className="mt-3 w-full rounded-xl"
          >
            <LogOut className="mr-2 size-4" /> Sign out
          </Button>
        </SectionCard>
      </div>
    </AccountShell>
  );
}

function ComingSoonRow({
  icon: Icon,
  label,
  hint,
}: {
  icon: typeof ShoppingBag;
  label: string;
  hint: string;
}) {
  return (
    <div className="mb-2 flex items-center justify-between rounded-xl border border-dashed border-border px-3 py-3 last:mb-0">
      <div className="flex items-center gap-3">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        <div>
          <div className="text-sm font-medium">{label}</div>
          <div className="text-xs text-muted-foreground">{hint}</div>
        </div>
      </div>
      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        Soon
      </span>
    </div>
  );
}