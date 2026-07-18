import { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { STEP_LABEL, type StepKey } from "@/lib/onboarding/config";
import { cn } from "@/lib/utils";

type Props = {
  steps: StepKey[];
  activeIndex: number;
  title: string;
  description?: string;
  children: ReactNode;
};

export function WizardShell({ steps, activeIndex, title, description, children }: Props) {
  const pct = Math.min(100, Math.round(((activeIndex + 1) / steps.length) * 100));
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border/80 bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/vendor" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            ← Vendor
          </Link>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Step {activeIndex + 1} of {steps.length}
          </p>
        </div>
        <div className="h-1 w-full bg-secondary">
          <div
            className="h-1 bg-foreground transition-[width] duration-300"
            style={{ width: `${pct}%` }}
            aria-hidden
          />
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-8 pb-24">
        <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
          <nav aria-label="Onboarding steps" className="hidden lg:block">
            <ol className="sticky top-24 space-y-1">
              {steps.map((s, i) => {
                const done = i < activeIndex;
                const active = i === activeIndex;
                return (
                  <li
                    key={s}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                      active && "bg-secondary text-foreground",
                      !active && "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full text-[10px] font-semibold",
                        done ? "bg-emerald-100 text-emerald-800" : active ? "bg-foreground text-background" : "bg-secondary",
                      )}
                    >
                      {done ? <CheckCircle2 className="size-3.5" /> : i + 1}
                    </span>
                    {STEP_LABEL[s]}
                  </li>
                );
              })}
            </ol>
          </nav>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {STEP_LABEL[steps[activeIndex]]}
            </p>
            <h1 className="mt-2 font-serif text-3xl italic leading-tight text-foreground md:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>
            )}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StepActions({
  onBack,
  onNext,
  nextLabel = "Save & continue",
  loading,
  disabled,
  extra,
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  extra?: ReactNode;
}) {
  return (
    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            ← Back
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        {extra}
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={disabled || loading}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-foreground px-6 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Saving…" : nextLabel}
          </button>
        )}
      </div>
    </div>
  );
}