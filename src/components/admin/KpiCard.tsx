import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function KpiCard({
  label, value, icon: Icon, hint, tone = "default",
}: {
  label: string; value: string | number; icon?: LucideIcon; hint?: string;
  tone?: "default" | "warning" | "success" | "info";
}) {
  const toneClass = {
    default: "bg-primary/10 text-primary",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {Icon && (
          <div className={cn("grid size-9 place-items-center rounded-lg", toneClass)}>
            <Icon className="size-4" />
          </div>
        )}
      </div>
    </div>
  );
}

export function PanelCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function AdminPlaceholder({ title, description }: { title: string; description?: string }) {
  return (
    <div className="grid min-h-[50vh] place-items-center rounded-xl border border-dashed border-border bg-card/50 p-10 text-center">
      <div>
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
          <span className="text-lg font-bold">✦</span>
        </div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>}
        <p className="mt-4 text-xs text-muted-foreground">Ships in an upcoming phase — foundation is ready.</p>
      </div>
    </div>
  );
}