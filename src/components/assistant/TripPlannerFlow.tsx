import { useState, type ReactElement } from "react";
import { motion } from "framer-motion";
import { X, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import { TRIP_TYPES, DEFAULT_ANSWERS, type TripAnswers } from "@/lib/trip-planner";
import { cn } from "@/lib/utils";

type Props = {
  onCancel: () => void;
  onSubmit: (answers: TripAnswers) => Promise<void> | void;
  submitting: boolean;
};

type Step = {
  id: keyof TripAnswers | "tripType" | "destination";
  title: string;
  render: (a: TripAnswers, set: (patch: Partial<TripAnswers>) => void) => ReactElement;
  valid: (a: TripAnswers) => boolean;
};

export function TripPlannerFlow({ onCancel, onSubmit, submitting }: Props) {
  const [answers, setAnswers] = useState<TripAnswers>(DEFAULT_ANSWERS);
  const [step, setStep] = useState(0);
  const set = (patch: Partial<TripAnswers>) => setAnswers((a) => ({ ...a, ...patch }));

  const steps: Step[] = [
    {
      id: "tripType",
      title: "What kind of trip?",
      render: (a, s) => (
        <div className="grid grid-cols-3 gap-2">
          {TRIP_TYPES.map((t) => (
            <button key={t.id} onClick={() => s({ tripType: t.id })}
              className={cn("rounded-xl border p-2.5 text-center text-xs transition",
                a.tripType === t.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20"
                  : "border-black/10 bg-white hover:bg-neutral-50 dark:border-white/10 dark:bg-neutral-900")}>
              <div className="text-lg">{t.icon}</div>
              <div className="mt-1 font-medium leading-tight">{t.label}</div>
            </button>
          ))}
        </div>
      ),
      valid: (a) => Boolean(a.tripType),
    },
    {
      id: "destination",
      title: "Where do you want to go?",
      render: (a, s) => (
        <div className="space-y-2">
          <input autoFocus value={a.destination}
            onChange={(e) => s({ destination: e.target.value })}
            placeholder="e.g. Sirpur, Chitrakote, Jatmai"
            className="w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-white/10 dark:bg-neutral-900" />
          <div className="flex flex-wrap gap-1.5">
            {["Sirpur", "Chitrakote", "Jatmai", "Tirathgarh", "Barnawapara", "Raipur City"].map((d) => (
              <button key={d} onClick={() => s({ destination: d })}
                className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] hover:bg-indigo-50 dark:border-white/10 dark:bg-neutral-900">
                {d}
              </button>
            ))}
          </div>
        </div>
      ),
      valid: (a) => a.destination.trim().length > 0,
    },
    {
      id: "durationDays",
      title: "How long is your trip?",
      render: (a, s) => (
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 5].map((d) => (
            <button key={d} onClick={() => s({ durationDays: d })}
              className={cn("rounded-xl border p-2.5 text-sm font-semibold",
                a.durationDays === d
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20"
                  : "border-black/10 bg-white dark:border-white/10 dark:bg-neutral-900")}>
              {d} {d === 1 ? "Day" : "Days"}
            </button>
          ))}
        </div>
      ),
      valid: (a) => a.durationDays > 0,
    },
    {
      id: "adults",
      title: "Who's coming?",
      render: (a, s) => (
        <div className="space-y-3">
          <Counter label="Adults" value={a.adults} min={1} max={20} onChange={(v) => s({ adults: v })} />
          <Counter label="Children" value={a.children} min={0} max={20} onChange={(v) => s({ children: v })} />
        </div>
      ),
      valid: (a) => a.adults > 0,
    },
    {
      id: "vehicle",
      title: "How will you travel?",
      render: (a, s) => (
        <div className="grid grid-cols-3 gap-2">
          {[{ id: "car", label: "🚗 Car" }, { id: "bike", label: "🏍 Bike" }, { id: "public", label: "🚌 Public" }].map((v) => (
            <button key={v.id} onClick={() => s({ vehicle: v.id as TripAnswers["vehicle"] })}
              className={cn("rounded-xl border p-3 text-sm font-medium",
                a.vehicle === v.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20"
                  : "border-black/10 bg-white dark:border-white/10 dark:bg-neutral-900")}>
              {v.label}
            </button>
          ))}
        </div>
      ),
      valid: () => true,
    },
    {
      id: "tier",
      title: "Budget tier?",
      render: (a, s) => (
        <div className="grid grid-cols-3 gap-2">
          {[{ id: "budget", label: "💰 Budget" }, { id: "standard", label: "⭐ Standard" }, { id: "luxury", label: "✨ Luxury" }].map((t) => (
            <button key={t.id} onClick={() => s({ tier: t.id as TripAnswers["tier"] })}
              className={cn("rounded-xl border p-3 text-sm font-medium",
                a.tier === t.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20"
                  : "border-black/10 bg-white dark:border-white/10 dark:bg-neutral-900")}>
              {t.label}
            </button>
          ))}
        </div>
      ),
      valid: () => true,
    },
    {
      id: "hotelRequired",
      title: "Anything else?",
      render: (a, s) => (
        <div className="space-y-2">
          <Toggle label="🏨 Need a hotel" value={a.hotelRequired} onChange={(v) => s({ hotelRequired: v })} />
          <Toggle label="🛍 Include shopping" value={a.shopping} onChange={(v) => s({ shopping: v })} />
          <Toggle label="🏞 Add adventure" value={a.adventure} onChange={(v) => s({ adventure: v })} />
        </div>
      ),
      valid: () => true,
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const canNext = current.valid(answers);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="border-t border-black/5 bg-white p-4 dark:border-white/10 dark:bg-[#111827]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            Trip Planner · Step {step + 1}/{steps.length}
          </div>
          <div className="text-sm font-semibold text-foreground">{current.title}</div>
        </div>
        <button onClick={onCancel} aria-label="Cancel"
          className="grid size-8 place-items-center rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800">
          <X className="size-4" />
        </button>
      </div>
      <div className="mb-3">{current.render(answers, set)}</div>
      <div className="mb-3 h-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div className="h-full rounded-full transition-all"
          style={{ width: `${((step + 1) / steps.length) * 100}%`, background: "linear-gradient(90deg,#4F46E5,#7C3AED)" }} />
      </div>
      <div className="flex items-center gap-2">
        {step > 0 && (
          <button onClick={() => setStep((s) => s - 1)}
            className="flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-2 text-xs font-medium dark:border-white/10 dark:bg-neutral-900">
            <ChevronLeft className="size-3.5" /> Back
          </button>
        )}
        <div className="flex-1" />
        {!isLast ? (
          <button disabled={!canNext} onClick={() => setStep((s) => s + 1)}
            className="flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-40"
            style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
            Next <ChevronRight className="size-3.5" />
          </button>
        ) : (
          <button disabled={!canNext || submitting} onClick={() => onSubmit(answers)}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-40"
            style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
            {submitting ? <><Loader2 className="size-3.5 animate-spin" /> Planning…</> : "✨ Build my trip"}
          </button>
        )}
      </div>
    </motion.div>
  );
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-black/10 bg-white px-4 py-2.5 dark:border-white/10 dark:bg-neutral-900">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">
        <button onClick={() => onChange(Math.max(min, value - 1))}
          className="grid size-7 place-items-center rounded-full bg-neutral-100 dark:bg-neutral-800">−</button>
        <span className="w-6 text-center text-sm font-semibold">{value}</span>
        <button onClick={() => onChange(Math.min(max, value + 1))}
          className="grid size-7 place-items-center rounded-full bg-neutral-100 dark:bg-neutral-800">+</button>
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)}
      className={cn("flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-sm",
        value
          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20"
          : "border-black/10 bg-white dark:border-white/10 dark:bg-neutral-900")}>
      <span>{label}</span>
      <span className={cn("grid size-5 place-items-center rounded-full text-[10px]",
        value ? "bg-indigo-600 text-white" : "border border-black/20 dark:border-white/20")}>
        {value ? "✓" : ""}
      </span>
    </button>
  );
}
