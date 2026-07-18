import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import {
  MERCHANT_IMAGE_MAX_BYTES,
  MERCHANT_IMAGE_MIME,
  MERCHANT_MEDIA_BUCKET,
} from "@/lib/shops";
import {
  getMyShop,
  listShopFacets,
  setMyShopCover,
  softDeleteMyShop,
  updateMyShop,
} from "@/lib/shops.functions";

export const Route = createFileRoute("/_authenticated/vendor/shops/$id")({
  head: () => ({
    meta: [
      { title: "Edit business — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EditShopPage,
});

const FormSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  category_slug: z.string().trim().min(1, "Pick a category").max(60),
  area_slug: z.string().trim().min(1, "Pick an area").max(60),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/u, "Enter a valid phone")
    .optional()
    .or(z.literal("")),
  whatsapp_e164: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/u, "Enter a valid WhatsApp number")
    .optional()
    .or(z.literal("")),
  website: z
    .string()
    .trim()
    .url("Enter a valid URL")
    .max(240)
    .optional()
    .or(z.literal("")),
});
type FormValues = z.infer<typeof FormSchema>;

function EditShopPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const load = useServerFn(getMyShop);
  const facets = useServerFn(listShopFacets);
  const save = useServerFn(updateMyShop);
  const setCover = useServerFn(setMyShopCover);
  const softDelete = useServerFn(softDeleteMyShop);

  const shopQuery = useQuery({
    queryKey: ["vendor", "shop", id],
    queryFn: () => load({ data: { id } }),
  });
  const facetsQuery = useQuery({
    queryKey: ["shop-facets"],
    queryFn: () => facets(),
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

  useEffect(() => {
    const s = shopQuery.data;
    if (!s) return;
    form.reset({
      name: s.name,
      tagline: s.tagline ?? "",
      description: s.description ?? "",
      category_slug: s.category?.slug ?? "",
      area_slug: s.area?.slug ?? "",
      address: s.address ?? "",
      phone_e164: s.phone_e164 ?? "",
      whatsapp_e164: s.whatsapp_e164 ?? "",
      website: s.website ?? "",
    });
  }, [shopQuery.data, form]);

  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const onSubmit = async (values: FormValues) => {
    try {
      await save({ data: { id, ...values } });
      toast.success("Business updated");
      qc.invalidateQueries({ queryKey: ["vendor"] });
      qc.invalidateQueries({ queryKey: ["vendor", "shop", id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
  };

  const onPickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!MERCHANT_IMAGE_MIME.includes(file.type as (typeof MERCHANT_IMAGE_MIME)[number])) {
      toast.error("Please choose a JPEG, PNG, WebP or AVIF image");
      return;
    }
    if (file.size > MERCHANT_IMAGE_MAX_BYTES) {
      toast.error("Image must be 3 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Session expired");

      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${userRes.user.id}/${id}/cover-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from(MERCHANT_MEDIA_BUCKET)
        .upload(path, file, {
          contentType: file.type,
          cacheControl: "31536000",
          upsert: false,
        });
      if (upErr) throw upErr;

      await setCover({ data: { id, storage_path: path } });
      toast.success("Cover image updated");
      qc.invalidateQueries({ queryKey: ["vendor"] });
      qc.invalidateQueries({ queryKey: ["vendor", "shop", id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onDelete = async () => {
    setDeleting(true);
    try {
      await softDelete({ data: { id } });
      toast.success("Business removed");
      qc.invalidateQueries({ queryKey: ["vendor"] });
      navigate({ to: "/vendor/shops", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <main className="px-6 pt-6 pb-8">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 h-9 rounded-full text-muted-foreground"
        >
          <Link to="/vendor/shops">
            <ArrowLeft className="mr-1 size-4" aria-hidden />
            All businesses
          </Link>
        </Button>

        {shopQuery.isLoading ? (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : shopQuery.error ? (
          <EmptyState
            className="mt-8"
            tone="error"
            icon={<AlertCircle className="size-5" />}
            title="Couldn't load this business"
            description={
              shopQuery.error instanceof Error
                ? shopQuery.error.message
                : "Please try again."
            }
            action={
              <Button variant="outline" onClick={() => shopQuery.refetch()}>
                Try again
              </Button>
            }
          />
        ) : !shopQuery.data ? (
          <EmptyState
            className="mt-8"
            icon={<AlertCircle className="size-5" />}
            title="Business not found"
            description="It may have been removed or you don't have access."
            action={
              <Button asChild variant="outline">
                <Link to="/vendor/shops">Back to your businesses</Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="truncate font-serif text-3xl italic text-foreground">
                  {shopQuery.data.name}
                </h1>
                <div className="mt-2">
                  <StatusBadge
                    status={shopQuery.data.status}
                    published={shopQuery.data.is_published}
                  />
                </div>
              </div>
              {shopQuery.data.status === "approved" && shopQuery.data.is_published && (
                <Button asChild size="sm" variant="outline" className="rounded-full">
                  <Link to="/shops/$slug" params={{ slug: shopQuery.data.slug }}>
                    <ExternalLink className="mr-1 size-3.5" aria-hidden />
                    View
                  </Link>
                </Button>
              )}
            </div>

            {shopQuery.data.status === "pending" && (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Your listing is being reviewed. You can keep editing — changes save immediately.
              </div>
            )}
            {shopQuery.data.status === "rejected" && (
              <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                This listing was not approved. Please review your details and contact support.
              </div>
            )}

            {/* Cover image */}
            <section className="mt-8">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                Cover image
              </Label>
              <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-muted">
                {shopQuery.data.cover_image_url ? (
                  <img
                    src={shopQuery.data.cover_image_url}
                    alt=""
                    width={1200}
                    height={630}
                    className="aspect-[16/9] w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-[16/9] w-full place-items-center text-xs uppercase tracking-widest text-muted-foreground">
                    No image yet
                  </div>
                )}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept={MERCHANT_IMAGE_MIME.join(",")}
                className="sr-only"
                onChange={onPickCover}
              />
              <Button
                type="button"
                variant="outline"
                className="mt-3 h-11 w-full rounded-2xl"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Uploading…
                  </>
                ) : (
                  <>
                    <ImagePlus className="mr-2 size-4" aria-hidden />
                    {shopQuery.data.cover_image_url ? "Replace image" : "Upload cover image"}
                  </>
                )}
              </Button>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                JPEG / PNG / WebP / AVIF, up to 3 MB. Landscape 16:9 looks best.
              </p>
            </section>

            {/* Edit form */}
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-8 space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">Business name</Label>
                <Input id="name" className="input-base" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tagline">Tagline</Label>
                <Input
                  id="tagline"
                  className="input-base"
                  placeholder="One line that sells you"
                  {...form.register("tagline")}
                />
                {form.formState.errors.tagline && (
                  <p className="text-xs text-destructive">{form.formState.errors.tagline.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={form.watch("category_slug")}
                    onValueChange={(v) => form.setValue("category_slug", v, { shouldDirty: true })}
                  >
                    <SelectTrigger className="input-base">
                      <SelectValue placeholder="Choose category" />
                    </SelectTrigger>
                    <SelectContent>
                      {(facetsQuery.data?.categories ?? []).map((c) => (
                        <SelectItem key={c.slug} value={c.slug}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.category_slug && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.category_slug.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Area</Label>
                  <Select
                    value={form.watch("area_slug")}
                    onValueChange={(v) => form.setValue("area_slug", v, { shouldDirty: true })}
                  >
                    <SelectTrigger className="input-base">
                      <SelectValue placeholder="Choose area" />
                    </SelectTrigger>
                    <SelectContent>
                      {(facetsQuery.data?.areas ?? []).map((a) => (
                        <SelectItem key={a.slug} value={a.slug}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.area_slug && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.area_slug.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={5}
                  className="input-base min-h-[120px] py-3"
                  {...form.register("description")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">Address</Label>
                <Input id="address" className="input-base" {...form.register("address")} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    inputMode="tel"
                    className="input-base"
                    placeholder="+91…"
                    {...form.register("phone_e164")}
                  />
                  {form.formState.errors.phone_e164 && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.phone_e164.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wa">WhatsApp</Label>
                  <Input
                    id="wa"
                    inputMode="tel"
                    className="input-base"
                    placeholder="+91…"
                    {...form.register("whatsapp_e164")}
                  />
                  {form.formState.errors.whatsapp_e164 && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.whatsapp_e164.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  className="input-base"
                  placeholder="https://…"
                  {...form.register("website")}
                />
                {form.formState.errors.website && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.website.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="h-12 w-full rounded-2xl"
                disabled={form.formState.isSubmitting || !form.formState.isDirty}
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </form>

            {/* Danger zone */}
            <section className="mt-10 rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
              <h2 className="font-serif text-lg italic text-foreground">Remove listing</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                This hides the business from the directory. Contact support to restore it.
              </p>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    className="mt-4 h-11 rounded-2xl"
                    disabled={deleting}
                  >
                    <Trash2 className="mr-2 size-4" aria-hidden />
                    Remove
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove this business?</AlertDialogTitle>
                    <AlertDialogDescription>
                      "{shopQuery.data.name}" will be hidden from the directory.
                      You can contact support to restore it.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={onDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Yes, remove
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
