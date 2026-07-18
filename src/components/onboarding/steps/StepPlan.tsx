import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { OnboardingPayload, PlanRow } from "@/lib/onboarding/types";
import { StepActions } from "@/components/onboarding/WizardShell";
import { cn } from "@/lib/utils";

type Props = {
  value?: OnboardingPayload["plan_slug"];
  plans: PlanRow[];
  onBack: () => void;
  onNext: (slug: string) => void;
  saving: boolean;
};

function inr(rupees: number | null | undefined) {
  if (rupees == null || rupees === 0) return "Free";
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function StepPlan({ value, plans, onBack, onNext, saving }: Props) {
  const [slug, setSlug] = useState<string | undefined>(value);
  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map((p) => {
          const active = slug === p.slug;
          const features = Array.isArray(p.features) ? (p.features as string[]) : [];
          return (
            <button key={p.id} type="button" onClick={() => setSlug(p.slug)}
              className={cn(
                "rounded-2xl border p-5 text-left transition",
                active ? "border-foreground bg-secondary shadow-sm" : "border-border bg-card hover:border-foreground/40",
              )}>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{p.name}</p>
              <p className="mt-2 font-serif text-3xl italic text-foreground">{inr(p.price_inr)}</p>
              {p.duration_days > 0 && (
                <p className="text-xs text-muted-foreground">
                  per {p.duration_days === 365 ? "year" : `${p.duration_days} days`}
                </p>
              )}
              {p.tagline && (<p className="mt-3 text-xs text-muted-foreground">{p.tagline}</p>)}
              <ul className="mt-4 space-y-1.5">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-foreground/80">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                    {f}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
      <StepActions onBack={onBack} loading={saving} disabled={!slug} onNext={() => slug && onNext(slug)} />
    </div>
  );
}