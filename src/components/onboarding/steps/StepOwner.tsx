import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StepActions } from "@/components/onboarding/WizardShell";
import type { OnboardingPayload } from "@/lib/onboarding/types";

const Phone = z.string().trim().regex(/^\+?[0-9]{8,15}$/, "Enter a valid phone number");

const Schema = z.object({
  full_name: z.string().trim().min(2, "Owner name is required").max(120),
  designation: z.string().trim().max(80).optional().or(z.literal("")),
  phone_e164: Phone,
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  whatsapp_e164: Phone.optional().or(z.literal("")),
});

type Props = {
  value?: OnboardingPayload["owner"];
  onBack: () => void;
  onNext: (v: NonNullable<OnboardingPayload["owner"]>) => void;
  saving: boolean;
};

export function StepOwner({ value, onBack, onNext, saving }: Props) {
  const [form, setForm] = useState({
    full_name: value?.full_name ?? "",
    designation: value?.designation ?? "",
    phone_e164: value?.phone_e164 ?? "",
    email: value?.email ?? "",
    whatsapp_e164: value?.whatsapp_e164 ?? "",
  });
  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="own-name">Owner / manager name *</Label>
        <Input id="own-name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="own-role">Designation</Label>
        <Input id="own-role" value={form.designation} onChange={(e) => set("designation", e.target.value)} placeholder="Founder" className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="own-phone">Phone *</Label>
        <Input id="own-phone" value={form.phone_e164} onChange={(e) => set("phone_e164", e.target.value)} inputMode="tel" placeholder="+91…" className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="own-email">Email</Label>
        <Input id="own-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="own-wa">WhatsApp number</Label>
        <Input id="own-wa" value={form.whatsapp_e164} onChange={(e) => set("whatsapp_e164", e.target.value)} inputMode="tel" placeholder="+91…" className="h-12 rounded-xl" />
      </div>
      <div className="sm:col-span-2">
        <StepActions
          onBack={onBack}
          loading={saving}
          onNext={() => {
            const parsed = Schema.safeParse(form);
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            onNext({
              full_name: parsed.data.full_name,
              designation: parsed.data.designation || undefined,
              phone_e164: parsed.data.phone_e164,
              email: parsed.data.email || undefined,
              whatsapp_e164: parsed.data.whatsapp_e164 || undefined,
            });
          }}
        />
      </div>
    </div>
  );
}