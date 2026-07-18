import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Star, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccountShell } from "@/components/account/AccountShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/reviews")({
  head: () => ({
    meta: [
      { title: "Your reviews — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReviewsPage,
});

type Row = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  is_approved: boolean;
  created_at: string;
  merchants: { id: string; slug: string; name: string } | null;
};

function ReviewsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["my-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, title, body, is_approved, created_at, merchants:merchants(id, slug, name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Row[];
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Review removed");
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
  });

  return (
    <AccountShell title="Your reviews" description="Ratings you've left for local businesses.">
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="size-6" />}
          title="No reviews yet"
          description="Visit a shop's page and share your experience."
          action={<Button asChild size="sm" className="rounded-full"><Link to="/shops">Find a shop</Link></Button>}
        />
      ) : (
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {r.merchants ? (
                    <Link
                      to="/shops/$slug"
                      params={{ slug: r.merchants.slug }}
                      className="text-sm font-semibold hover:underline"
                    >
                      {r.merchants.name}
                    </Link>
                  ) : (
                    <span className="text-sm font-semibold text-muted-foreground">Removed business</span>
                  )}
                  <div className="mt-1 flex items-center gap-1 text-accent">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={i < r.rating ? "size-3.5 fill-current" : "size-3.5 opacity-30"}
                      />
                    ))}
                    {!r.is_approved && (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Pending
                      </span>
                    )}
                  </div>
                  {r.title && <div className="mt-2 text-sm font-medium">{r.title}</div>}
                  {r.body && <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>}
                </div>
                <Button size="icon" variant="ghost" onClick={() => remove.mutate(r.id)} aria-label="Delete">
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}