import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  tone?: "default" | "error";
};

/** Reusable Empty / Error state used across every route. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  tone = "default",
}: Props) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/40 px-6 py-12 text-center",
        tone === "error" && "border-destructive/40 bg-destructive/5",
        className,
      )}
    >
      {icon && (
        <div
          className={cn(
            "mb-4 grid size-12 place-items-center rounded-full",
            tone === "error"
              ? "bg-destructive/10 text-destructive"
              : "bg-muted text-muted-foreground",
          )}
        >
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl italic text-foreground">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
