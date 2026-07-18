import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { X, ImagePlus } from "lucide-react";
import { IMAGE_MIME, MAX_GALLERY, MAX_IMAGE_BYTES } from "@/lib/onboarding/config";
import { registerGalleryUpload, signGalleryUpload } from "@/lib/onboarding.functions";
import type { GalleryItem, OnboardingPayload } from "@/lib/onboarding/types";
import { StepActions } from "@/components/onboarding/WizardShell";

type Props = {
  applicationId: string;
  value?: OnboardingPayload["gallery"];
  onBack: () => void;
  onNext: (v: GalleryItem[]) => void;
  saving: boolean;
};

export function StepGallery({ applicationId, value, onBack, onNext, saving }: Props) {
  const [items, setItems] = useState<GalleryItem[]>(value ?? []);
  const [uploading, setUploading] = useState(false);
  const sign = useServerFn(signGalleryUpload);
  const register = useServerFn(registerGalleryUpload);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    if (items.length + files.length > MAX_GALLERY) { toast.error(`Max ${MAX_GALLERY} images`); return; }
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!IMAGE_MIME.includes(file.type)) { toast.error(`${file.name}: unsupported format`); continue; }
        if (file.size > MAX_IMAGE_BYTES) { toast.error(`${file.name}: max 3MB`); continue; }
        const { path, signedUrl } = await sign({ data: { application_id: applicationId, filename: file.name } });
        const put = await fetch(signedUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
        if (!put.ok) { toast.error(`Upload failed: ${file.name}`); continue; }
        const reg = await register({ data: { application_id: applicationId, path } });
        setItems((p) => [...p, { path: reg.path, url: reg.url }]);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setUploading(false); }
  }

  return (
    <div>
      <p className="text-sm text-muted-foreground">Upload up to {MAX_GALLERY} photos. The first image becomes your cover.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((it, i) => (
          <div key={it.path} className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border">
            <img src={it.url} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-foreground/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-background">Cover</span>
            )}
            <button type="button" onClick={() => setItems((p) => p.filter((x) => x.path !== it.path))} className="absolute right-2 top-2 rounded-full bg-background/90 p-1 opacity-0 transition group-hover:opacity-100" aria-label="Remove">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {items.length < MAX_GALLERY && (
          <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-secondary/40 text-muted-foreground transition hover:border-foreground/40 hover:text-foreground">
            <ImagePlus className="size-6" />
            <span className="text-xs font-medium">{uploading ? "Uploading…" : "Add photos"}</span>
            <input type="file" multiple accept={IMAGE_MIME.join(",")} className="sr-only" onChange={(e) => handleFiles(e.currentTarget.files)} disabled={uploading} />
          </label>
        )}
      </div>
      <StepActions onBack={onBack} loading={saving} onNext={() => onNext(items)} nextLabel={items.length ? "Save & continue" : "Skip for now"} />
    </div>
  );
}