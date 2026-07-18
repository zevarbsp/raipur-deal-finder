import { useState } from "react";
import { DAYS, type DayKey } from "@/lib/onboarding/config";
import type { HoursValue, OnboardingPayload } from "@/lib/onboarding/types";
import { StepActions } from "@/components/onboarding/WizardShell";

type Props = {
  value?: OnboardingPayload["hours"];
  onBack: () => void;
  onNext: (v: NonNullable<OnboardingPayload["hours"]>) => void;
  saving: boolean;
};

const DEFAULT: HoursValue = { open: "10:00", close: "20:00", closed: false };

export function StepHours({ value, onBack, onNext, saving }: Props) {
  const [state, setState] = useState<Record<DayKey, HoursValue>>(() => {
    const initial: Record<string, HoursValue> = {};
    DAYS.forEach((d) => { initial[d.key] = value?.[d.key] ?? { ...DEFAULT }; });
    return initial as Record<DayKey, HoursValue>;
  });
  const set = (k: DayKey, patch: Partial<HoursValue>) =>
    setState((p) => ({ ...p, [k]: { ...p[k], ...patch } }));

  return (
    <div>
      <div className="rounded-2xl border border-border bg-card">
        {DAYS.map((d, i) => {
          const h = state[d.key];
          const isLast = i === DAYS.length - 1;
          return (
            <div key={d.key} className={`grid grid-cols-[70px_1fr] items-center gap-3 p-4 sm:grid-cols-[100px_100px_1fr_1fr] ${!isLast ? "border-b border-border" : ""}`}>
              <p className="text-sm font-semibold text-foreground">{d.label}</p>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={!h.closed} onChange={(e) => set(d.key, { closed: !e.target.checked })} className="size-4 rounded border-border" />
                Open
              </label>
              <input type="time" value={h.open ?? ""} onChange={(e) => set(d.key, { open: e.target.value })} disabled={h.closed} className="h-10 rounded-xl border border-border bg-background px-3 text-sm disabled:opacity-40" />
              <input type="time" value={h.close ?? ""} onChange={(e) => set(d.key, { close: e.target.value })} disabled={h.closed} className="h-10 rounded-xl border border-border bg-background px-3 text-sm disabled:opacity-40" />
            </div>
          );
        })}
      </div>
      <StepActions onBack={onBack} loading={saving} onNext={() => onNext(state)} />
    </div>
  );
}