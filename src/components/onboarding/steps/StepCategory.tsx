import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { VERTICALS, type Vertical } from "@/lib/onboarding/config";
import { getOnboardingRefs, startApplication } from "@/lib/onboarding.functions";
import { StepActions } from "@/components/onboarding/WizardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Props = { onCreated: (applicationId: string) => void };

export function StepCategory({ onCreated }: Props) {
  const [vertical, setVertical] = useState<Vertical | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const loadRefs = useServerFn(getOnboardingRefs);
  const refs = useQuery({
    queryKey: ["onboarding-refs", vertical],
    queryFn: () => loadRefs({ data: { vertical: vertical ?? undefined } }),
    enabled: Boolean(vertical),
  });

  const start = useServerFn(startApplication);
  const create = useMutation({
    mutationFn: (input: { vertical: Vertical; category_id: string }) =>
      start({ data: input }),
    onSuccess: (r) => onCreated(r.id),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to start"),
  });

  const canContinue = Boolean(vertical && categoryId);

  return (
    <div>
      <p className="text-sm font-semibold text-foreground">What are you registering?</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {VERTICALS.map((v) => {
          const active = vertical === v.vertical;
          return (
            <button
              key={v.vertical}
              type="button"
              onClick={() => {
                setVertical(v.vertical);
                setCategoryId(null);
              }}
              className={cn(
                "rounded-2xl border p-4 text-left transition",
                active
                  ? "border-foreground bg-secondary"
                  : "border-border bg-card hover:border-foreground/40",
              )}
            >
              <div className="text-2xl">{v.emoji}</div>
              <p className="mt-2 text-sm font-semibold text-foreground">{v.label}</p>
              <p className="mt-1 text-xs text-muted-foreground">{v.tagline}</p>
            </button>
          );
        })}
      </div>

      {vertical && (
        <div className="mt-8">
          <p className="text-sm font-semibold text-foreground">Pick a category</p>
          {refs.isLoading ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-11 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {(refs.data?.categories ?? []).map((c) => {
                const active = categoryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-foreground hover:border-foreground/40",
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
              {refs.data && refs.data.categories.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No categories yet for this vertical.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <StepActions
        onNext={() => {
          if (!vertical || !categoryId) return;
          create.mutate({ vertical, category_id: categoryId });
        }}
        disabled={!canContinue}
        loading={create.isPending}
        nextLabel="Start application"
      />
    </div>
  );
}