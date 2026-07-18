import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StepActions } from "@/components/onboarding/WizardShell";
import type { OnboardingPayload } from "@/lib/onboarding/types";

const Schema = z.object({
  name: z.string().trim().min(2, "Business name is required").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
});

type Props = {
  value?: OnboardingPayload["business"];
  onBack: () => void;
  onNext: (v: NonNullable<OnboardingPayload["business"]>) => void;
  saving: boolean;
};

export function StepBusiness({ value, onBack, onNext, saving }: Props) {
  const [name, setName] = useState(value?.name ?? "");
  const [tagline, setTagline] = useState(value?.tagline ?? "");
  const [description, setDescription] = useState(value?.description ?? "");

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="biz-name">Business name *</Label>
        <Input id="biz-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="biz-tagline">Tagline</Label>
        <Input id="biz-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={160} placeholder="A short one-liner" className="h-12 rounded-xl" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="biz-desc">Description</Label>
        <Textarea id="biz-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={5} placeholder="What do you offer? Who is it for?" className="rounded-xl" />
      </div>
      <StepActions
        onBack={onBack}
        loading={saving}
        onNext={() => {
          const parsed = Schema.safeParse({ name, tagline, description });
          if (!parsed.success) {
            toast.error(parsed.error.issues[0].message);
            return;
          }
          onNext({
            name: parsed.data.name,
            tagline: parsed.data.tagline || undefined,
            description: parsed.data.description || undefined,
          });
        }}
      />
    </div>
  );
}