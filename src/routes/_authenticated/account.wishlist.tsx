import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccountShell } from "@/components/account/AccountShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/wishlist")({
  head: () => ({
    meta: [
      { title: "Wishlist — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: WishlistPage,
});

type Row = {
  id: string;
  listing_id: string;
  listings: {
    id: string;
    slug: string;
    title: string;
    vertical: string;
    cover_url: string | null;
  } | null;
};

function WishlistPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wishlist")
        .select("id, listing_id, listings:listings(id, slug, title, vertical, cover_url)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Row[];
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wishlist").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removed from wishlist");
      qc.invalidateQueries({ queryKey: ["wishlist"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
  });

  return (
    <AccountShell title="Wishlist" description="Places, deals and listings you saved.">
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-6" />}
          title="No favourites yet"
          description="Tap the heart on any listing to save it here."
          action={<Button asChild size="sm" className="rounded-full"><Link to="/deals">Browse deals</Link></Button>}
        />
      ) : (
        <ul className="space-y-3">
          {data.map((row) => (
            <li key={row.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                {row.listings?.cover_url && (
                  <img src={row.listings.cover_url} alt="" className="size-full object-cover" loading="lazy" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {row.listings?.vertical}
                </div>
                <div className="truncate text-sm font-semibold">
                  {row.listings?.title ?? "Unavailable listing"}
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove.mutate(row.id)} aria-label="Remove">
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}