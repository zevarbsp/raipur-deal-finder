import { useState } from "react";
import { MapPicker } from "@/components/onboarding/MapPicker";
import { StepActions } from "@/components/onboarding/WizardShell";
import type { OnboardingPayload } from "@/lib/onboarding/types";
import { toast } from "sonner";

type Props = {
  value?: OnboardingPayload["location"];
  onBack: () => void;
  onNext: (v: NonNullable<OnboardingPayload["location"]>) => void;
  saving: boolean;
};

export function StepLocation({ value, onBack, onNext, saving }: Props) {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(
    value ? { lat: value.lat, lng: value.lng } : null,
  );
  return (
    <div>
      <p className="text-sm text-muted-foreground">Tap the map to set the exact location. Drag the pin for fine tuning.</p>
      <div className="mt-4"><MapPicker value={pos} onChange={setPos} /></div>
      {pos && (
        <p className="mt-3 text-xs text-muted-foreground">
          Latitude: {pos.lat.toFixed(6)}, Longitude: {pos.lng.toFixed(6)}
        </p>
      )}
      <StepActions
        onBack={onBack}
        loading={saving}
        onNext={() => {
          if (!pos) { toast.error("Please pick a location on the map"); return; }
          onNext({ lat: pos.lat, lng: pos.lng });
        }}
      />
    </div>
  );
}