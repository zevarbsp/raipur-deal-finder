import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StepActions } from "@/components/onboarding/WizardShell";
import { DEFAULT_CITY } from "@/lib/onboarding/config";
import type { OnboardingPayload } from "@/lib/onboarding/types";

const Schema = z.object({
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  area_id: z.string().uuid(),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
});

type Area = { id: string; slug: string; name: string };

type Props = {
  value?: OnboardingPayload["address"];
  areas: Area[];
  onBack: () => void;
  onNext: (v: NonNullable<OnboardingPayload["address"]>) => void;
  saving: boolean;
};

export function StepAddress({ value, areas, onBack, onNext, saving }: Props) {
  const [line1, setLine1] = useState(value?.line1 ?? "");
  const [line2, setLine2] = useState(value?.line2 ?? "");
  const [areaId, setAreaId] = useState(value?.area_id ?? "");
  const [pincode, setPincode] = useState(value?.pincode ?? "");

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="addr-1">Address line 1 *</Label>
        <Input id="addr-1" value={line1} onChange={(e) => setLine1(e.target.value)} className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="addr-2">Address line 2</Label>
        <Input id="addr-2" value={line2} onChange={(e) => setLine2(e.target.value)} className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label>Area *</Label>
        <Select value={areaId} onValueChange={setAreaId}>
          <SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Choose an area" /></SelectTrigger>
          <SelectContent>
            {areas.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="addr-pin">Pincode *</Label>
        <Input id="addr-pin" value={pincode} onChange={(e) => setPincode(e.target.value)} inputMode="numeric" maxLength={6} className="h-12 rounded-xl" />
      </div>
      <div className="sm:col-span-2">
        <StepActions
          onBack={onBack}
          loading={saving}
          onNext={() => {
            const parsed = Schema.safeParse({ line1, line2, area_id: areaId, pincode });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            const area = areas.find((a) => a.id === parsed.data.area_id);
            if (!area) { toast.error("Please select an area"); return; }
            onNext({
              line1: parsed.data.line1,
              line2: parsed.data.line2 || undefined,
              area_id: area.id,
              area_slug: area.slug,
              area_name: area.name,
              city: DEFAULT_CITY,
              pincode: parsed.data.pincode,
            });
          }}
        />
      </div>
    </div>
  );
}