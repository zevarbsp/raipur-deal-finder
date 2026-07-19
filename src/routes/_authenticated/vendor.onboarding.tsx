import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { WizardShell } from "@/components/onboarding/WizardShell";
import { StepCategory } from "@/components/onboarding/steps/StepCategory";
import { StepBusiness } from "@/components/onboarding/steps/StepBusiness";
import { StepOwner } from "@/components/onboarding/steps/StepOwner";
import { StepAddress } from "@/components/onboarding/steps/StepAddress";
import { StepLocation } from "@/components/onboarding/steps/StepLocation";
import { StepHours } from "@/components/onboarding/steps/StepHours";
import { StepGallery } from "@/components/onboarding/steps/StepGallery";
import { StepDocuments } from "@/components/onboarding/steps/StepDocuments";
import { StepPlan } from "@/components/onboarding/steps/StepPlan";
import { StepReview } from "@/components/onboarding/steps/StepReview";
import {
  getMyApplication,
  getOnboardingRefs,
  submitApplication,
  updateDraftStep,
} from "@/lib/onboarding.functions";
import {
  getVerticalConfig,
  stepsFor,
  type StepKey,
  type Vertical,
} from "@/lib/onboarding/config";

const search = z.object({
  id: z.string().uuid().optional(),
  step: z.number().int().min(0).max(20).optional(),
});

export const Route = createFileRoute("/_authenticated/vendor/onboarding")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Register your business — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: OnboardingRoute,
});

function OnboardingRoute() {
  const { id, step } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const getApp = useServerFn(getMyApplication);
  const loadRefs = useServerFn(getOnboardingRefs);
  const update = useServerFn(updateDraftStep);
  const submit = useServerFn(submitApplication);

  const app = useQuery({
    queryKey: ["vendor-application", id],
    queryFn: () => (id ? getApp({ data: { id } }) : Promise.resolve(null)),
    enabled: Boolean(id),
  });

  const refs = useQuery({
    queryKey: ["onboarding-refs", app.data?.vertical ?? null],
    queryFn: () =>
      loadRefs({ data: { vertical: app.data?.vertical as Vertical | undefined } }),
    enabled: Boolean(app.data),
  });

  const vertical = app.data?.vertical as Vertical | undefined;
  const steps: StepKey[] = useMemo(
    () => (vertical ? stepsFor(vertical) : ["category"]),
    [vertical],
  );
  const currentIndex = Math.min(step ?? 0, steps.length - 1);
  const currentKey = steps[currentIndex];

  const goto = (i: number) => {
    if (!id) return;
    navigate({ to: "/vendor/onboarding", search: { id, step: i }, replace: true });
  };

  const patchMutation = useMutation({
    mutationFn: async (input: { patch: Record<string, unknown>; nextIndex: number }) => {
      if (!id) throw new Error("Missing application id");
      await update({ data: { id, patch: input.patch, current_step: input.nextIndex } });
      return input.nextIndex;
    },
    onSuccess: (nextIndex) => {
      qc.invalidateQueries({ queryKey: ["vendor-application", id] });
      goto(nextIndex);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!id) throw new Error("Missing application id");
      return submit({ data: { id } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendor", "applications"] });
      navigate({ to: "/vendor" });
      toast.success("Application submitted for review");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Submission failed"),
  });

  // Landing: no id yet → category picker starts new application
  if (!id) {
    return (
      <WizardShell
        steps={["category"]}
        activeIndex={0}
        title="Register your business"
        description="Reach thousands of customers looking for services in Raipur. It takes about 5 minutes."
      >
        <StepCategory
          onCreated={(newId) =>
            navigate({ to: "/vendor/onboarding", search: { id: newId, step: 1 } })
          }
        />
      </WizardShell>
    );
  }

  if (app.isLoading || !app.data) {
    return (
      <WizardShell steps={steps} activeIndex={currentIndex} title="Loading…">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      </WizardShell>
    );
  }

  if (app.error) {
    return (
      <WizardShell steps={steps} activeIndex={0} title="Something went wrong">
        <EmptyState
          tone="error"
          icon={<AlertCircle className="size-5" />}
          title="Couldn't load application"
          description={app.error instanceof Error ? app.error.message : "Please try again."}
          action={
            <Button variant="outline" onClick={() => app.refetch()}>
              Retry
            </Button>
          }
        />
      </WizardShell>
    );
  }

  const data = app.data;
  const cfg = getVerticalConfig(data.vertical as Vertical);

  if (data.status === "submitted" || data.status === "in_review") {
    return (
      <WizardShell steps={steps} activeIndex={steps.length - 1} title="Under review">
        <div className="rounded-2xl border border-border bg-secondary/50 p-6 text-sm">
          <p className="font-semibold text-foreground">Application received 🎉</p>
          <p className="mt-2 text-muted-foreground">
            Our team is verifying your details. You'll get a notification within 24–48 hours.
          </p>
          <div className="mt-4">
            <Button asChild variant="outline">
              <a href="/vendor">Back to dashboard</a>
            </Button>
          </div>
        </div>
      </WizardShell>
    );
  }

  if (data.status === "approved") {
    return (
      <WizardShell steps={steps} activeIndex={steps.length - 1} title="Approved!">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm">
          <p className="font-semibold text-emerald-900">You're live on Raipur Deal.</p>
          <p className="mt-2 text-emerald-800/80">
            Head to your dashboard to manage listings and photos.
          </p>
          <div className="mt-4">
            <Button asChild>
              <a href="/vendor">Go to dashboard</a>
            </Button>
          </div>
        </div>
      </WizardShell>
    );
  }

  const back = currentIndex > 0 ? () => goto(currentIndex - 1) : undefined;
  const advance = (patch: Record<string, unknown>) =>
    patchMutation.mutate({ patch, nextIndex: Math.min(currentIndex + 1, steps.length - 1) });
  const saving = patchMutation.isPending;

  const titles: Record<StepKey, { title: string; description?: string }> = {
    category: { title: "Choose your business type" },
    business: { title: "Tell us about your business" },
    owner: { title: "Owner & contact details" },
    address: { title: "Where is your business located?" },
    location: { title: "Pin the exact spot" },
    hours: { title: "When are you open?" },
    gallery: { title: "Add photos of your business" },
    documents: { title: "Verification documents" },
    plan: { title: "Choose your plan" },
    review: { title: "Review & submit" },
  };

  const heading = titles[currentKey];

  let body: React.ReactNode = null;
  switch (currentKey) {
    case "category":
      body = (
        <StepCategory
          onCreated={(newId) =>
            navigate({ to: "/vendor/onboarding", search: { id: newId, step: 1 } })
          }
        />
      );
      break;
    case "business":
      body = (
        <StepBusiness
          value={data.payload.business}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ business: v })}
        />
      );
      break;
    case "owner":
      body = (
        <StepOwner
          value={data.payload.owner}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ owner: v })}
        />
      );
      break;
    case "address":
      body = (
        <StepAddress
          value={data.payload.address}
          areas={refs.data?.areas ?? []}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ address: v })}
        />
      );
      break;
    case "location":
      body = (
        <StepLocation
          value={data.payload.location}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ location: v })}
        />
      );
      break;
    case "hours":
      body = (
        <StepHours
          value={data.payload.hours}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ hours: v })}
        />
      );
      break;
    case "gallery":
      body = (
        <StepGallery
          applicationId={data.id}
          value={data.payload.gallery}
          onBack={back!}
          saving={saving}
          onNext={(v) => advance({ gallery: v })}
        />
      );
      break;
    case "documents":
      body = (
        <StepDocuments
          applicationId={data.id}
          requiredDocs={cfg.requiredDocs}
          onBack={back!}
          onNext={() =>
            patchMutation.mutate({
              patch: {},
              nextIndex: Math.min(currentIndex + 1, steps.length - 1),
            })
          }
        />
      );
      break;
    case "plan":
      body = (
        <StepPlan
          value={data.payload.plan_slug}
          plans={refs.data?.plans ?? []}
          onBack={back!}
          saving={saving}
          onNext={(slug) => advance({ plan_slug: slug })}
        />
      );
      break;
    case "review":
      body = (
        <StepReview
          app={data}
          onBack={back!}
          submitting={submitMutation.isPending}
          onSubmit={() => submitMutation.mutate()}
        />
      );
      break;
  }

  return (
    <WizardShell
      steps={steps}
      activeIndex={currentIndex}
      title={heading.title}
      description={heading.description}
    >
      {data.status === "rejected" && data.admin_notes && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p className="font-semibold">Changes requested</p>
          <p className="mt-1 text-rose-800/90">{data.admin_notes}</p>
        </div>
      )}
      {body}
    </WizardShell>
  );
}