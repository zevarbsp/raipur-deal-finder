import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { createMyShop, listShopFacets } from "@/lib/shops.functions";

const FormSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  category_slug: z.string().min(1, "Choose a category"),
  area_slug: z.string().min(1, "Choose an area"),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, "Enter digits, optionally starting with +")
    .optional()
    .or(z.literal("")),
  whatsapp_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, "Enter digits, optionally starting with +")
    .optional()
    .or(z.literal("")),
  website: z
    .string()
    .trim()
    .url("Must be a valid URL (https://…)")
    .max(240)
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof FormSchema>;

export const Route = createFileRoute("/_authenticated/shops/new")({
  head: () => ({
    meta: [
      { title: "List your business — Raipur Deal" },
      {
        name: "description",
        content:
          "Add your Raipur business to the Raipur Deal directory. Free listing, verified by our team.",
      },
    ],
  }),
  component: NewShopPage,
});

function NewShopPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: facets, isLoading: facetsLoading } = useQuery({
    queryKey: ["shops", "facets"],
    queryFn: () => listShopFacets(),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: "",
      tagline: "",
      description: "",
      category_slug: "",
      area_slug: "",
      address: "",
      phone_e164: "",
      whatsapp_e164: "",
      website: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => createMyShop({ data: values }),
    onSuccess: async () => {
      toast.success("Business submitted", {
        description:
          "Our team will verify and publish your listing shortly (usually within 24 hours).",
      });
      await qc.invalidateQueries({ queryKey: ["shops"] });
      navigate({ to: "/profile" });
    },
    onError: (error: Error) => {
      toast.error("Couldn't submit business", { description: error.message });
    },
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <AppShell>
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-background/90 px-5 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => history.back()}
          aria-label="Back"
          className="grid size-10 place-items-center rounded-full border border-border bg-card"
        >
          <ArrowLeft className="size-4 text-foreground" aria-hidden />
        </button>
        <h1 className="text-lg font-bold tracking-tight text-foreground">
          List your business
        </h1>
      </header>

      <main className="px-5 pb-32 pt-2">
        <p className="mb-6 text-sm text-muted-foreground">
          Tell us about your business. We'll review and publish it — usually
          within a day. All listings on Raipur Deal are verified.
        </p>

        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <Field
            label="Business name"
            error={form.formState.errors.name?.message}
            required
          >
            <input
              {...form.register("name")}
              type="text"
              maxLength={120}
              className="input-base"
              placeholder="e.g. The Brew Room"
            />
          </Field>

          <Field
            label="Tagline"
            hint="One line customers will remember"
            error={form.formState.errors.tagline?.message}
          >
            <input
              {...form.register("tagline")}
              type="text"
              maxLength={160}
              className="input-base"
              placeholder="Specialty coffee & all-day brunch"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Category"
              error={form.formState.errors.category_slug?.message}
              required
            >
              <select
                {...form.register("category_slug")}
                className="input-base"
                disabled={facetsLoading}
              >
                <option value="">Select…</option>
                {facets?.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Area"
              error={form.formState.errors.area_slug?.message}
              required
            >
              <select
                {...form.register("area_slug")}
                className="input-base"
                disabled={facetsLoading}
              >
                <option value="">Select…</option>
                {facets?.areas.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field
            label="Address"
            error={form.formState.errors.address?.message}
          >
            <input
              {...form.register("address")}
              type="text"
              maxLength={240}
              className="input-base"
              placeholder="Shop 12, Ring Road No. 1"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Phone"
              error={form.formState.errors.phone_e164?.message}
            >
              <input
                {...form.register("phone_e164")}
                type="tel"
                inputMode="tel"
                maxLength={16}
                className="input-base"
                placeholder="+919812345678"
              />
            </Field>
            <Field
              label="WhatsApp"
              error={form.formState.errors.whatsapp_e164?.message}
            >
              <input
                {...form.register("whatsapp_e164")}
                type="tel"
                inputMode="tel"
                maxLength={16}
                className="input-base"
                placeholder="+919812345678"
              />
            </Field>
          </div>

          <Field label="Website" error={form.formState.errors.website?.message}>
            <input
              {...form.register("website")}
              type="url"
              maxLength={240}
              className="input-base"
              placeholder="https://yourbusiness.com"
            />
          </Field>

          <Field
            label="About"
            hint="What makes your business special?"
            error={form.formState.errors.description?.message}
          >
            <textarea
              {...form.register("description")}
              rows={5}
              maxLength={4000}
              className="input-base resize-y"
              placeholder="Tell customers what you do, your specialties, hours…"
            />
          </Field>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground py-3.5 text-sm font-semibold text-background disabled:opacity-60"
          >
            {mutation.isPending && (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            Submit for review
          </button>
          <p className="text-center text-[11px] text-muted-foreground">
            By submitting, you confirm you're authorized to represent this
            business.
          </p>
        </form>
      </main>
    </AppShell>
  );
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-foreground">
        <span>
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </span>
        {hint && (
          <span className="text-[10px] font-normal text-muted-foreground">
            {hint}
          </span>
        )}
      </span>
      {children}
      {error && (
        <span className="mt-1 block text-[11px] font-medium text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}