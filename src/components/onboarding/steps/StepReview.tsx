import { CheckCircle2, Circle } from "lucide-react";
import { StepActions } from "@/components/onboarding/WizardShell";
import { getVerticalConfig, type Vertical } from "@/lib/onboarding/config";
import type { Application } from "@/lib/onboarding/types";

type Props = {
  app: Application;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
};

function Row({ label, value, ok }: { label: string; value?: string; ok: boolean }) {
  return (
    <div className="flex items-start gap-3 py-2">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
      ) : (
        <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      )}
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm text-foreground">
          {value || <span className="text-muted-foreground">Not provided</span>}
        </p>
      </div>
    </div>
  );
}

export function StepReview({ app, onBack, onSubmit, submitting }: Props) {
  const p = app.payload;
  const cfg = getVerticalConfig(app.vertical as Vertical);
  const hoursText = p.hours
    ? Object.entries(p.hours)
        .filter(([, v]) => !v.closed)
        .map(([k, v]) => `${k}: ${v.open}–${v.close}`)
        .join(" · ")
    : undefined;

  return (
    <div>
      <div className="rounded-2xl border border-border bg-card p-5 divide-y divide-border">
        <Row label="Category" value={`${cfg.label} · ${p.category?.category_name ?? ""}`} ok={Boolean(p.category)} />
        <Row label="Business" value={p.business?.name} ok={Boolean(p.business?.name)} />
        <Row label="Owner" value={p.owner ? `${p.owner.full_name} · ${p.owner.phone_e164}` : undefined} ok={Boolean(p.owner?.full_name && p.owner?.phone_e164)} />
        <Row label="Address" value={p.address ? `${p.address.line1}, ${p.address.area_name}, ${p.address.pincode}` : undefined} ok={Boolean(p.address?.line1)} />
        <Row label="Map location" value={p.location ? `${p.location.lat.toFixed(4)}, ${p.location.lng.toFixed(4)}` : undefined} ok={Boolean(p.location?.lat)} />
        {cfg.hasHours && <Row label="Working hours" value={hoursText} ok={Boolean(p.hours)} />}
        <Row label="Gallery" value={p.gallery?.length ? `${p.gallery.length} photos` : undefined} ok={Boolean(p.gallery?.length)} />
        <Row label="Subscription plan" value={p.plan_slug} ok={Boolean(p.plan_slug)} />
      </div>
      <div className="mt-6 rounded-2xl border border-border bg-secondary/40 p-4 text-xs text-muted-foreground">
        By submitting, you confirm the information is accurate. Our team will review your application and get back to you within 24–48 hours.
      </div>
      <StepActions onBack={onBack} onNext={onSubmit} loading={submitting} nextLabel="Submit for review" />
    </div>
  );
}