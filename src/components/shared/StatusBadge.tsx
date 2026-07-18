import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type MerchantStatus = "pending" | "approved" | "rejected" | "suspended";

const LABEL: Record<MerchantStatus, string> = {
  pending: "In review",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

const STYLE: Record<MerchantStatus, string> = {
  pending: "bg-amber-100 text-amber-900 border-amber-200",
  approved: "bg-emerald-100 text-emerald-900 border-emerald-200",
  rejected: "bg-rose-100 text-rose-900 border-rose-200",
  suspended: "bg-zinc-200 text-zinc-800 border-zinc-300",
};

type Props = {
  status: MerchantStatus | string;
  published?: boolean | null;
  className?: string;
};

export function StatusBadge({ status, published, className }: Props) {
  const key = (status as MerchantStatus) ?? "pending";
  const style = STYLE[key] ?? STYLE.pending;
  const label = LABEL[key] ?? key;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Badge
        variant="outline"
        className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", style)}
      >
        {label}
      </Badge>
      {key === "approved" && published === false && (
        <Badge
          variant="outline"
          className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-secondary-foreground"
        >
          Unpublished
        </Badge>
      )}
    </span>
  );
}
