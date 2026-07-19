import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export type EntityDrawerProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  submitLabel?: string;
  onSubmit?: () => void;
  submitting?: boolean;
  side?: "right" | "left";
  wide?: boolean;
};

export function EntityDrawer({
  open, onOpenChange, title, description, children, footer,
  submitLabel = "Save", onSubmit, submitting, side = "right", wide,
}: EntityDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side} className={wide ? "sm:!max-w-2xl" : undefined}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto -mx-6 px-6">{children}</div>
        <SheetFooter>
          {footer ?? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              {onSubmit ? (
                <Button onClick={onSubmit} disabled={submitting}>
                  {submitting ? "Saving…" : submitLabel}
                </Button>
              ) : null}
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}