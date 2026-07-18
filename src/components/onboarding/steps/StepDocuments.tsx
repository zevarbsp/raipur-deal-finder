import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { UploadCloud, FileCheck2 } from "lucide-react";
import { DOC_LABEL, DOC_MIME, MAX_DOC_BYTES, type DocKind } from "@/lib/onboarding/config";
import { listMyDocuments, signDocUpload, upsertDocument } from "@/lib/onboarding.functions";
import { StepActions } from "@/components/onboarding/WizardShell";
import { Input } from "@/components/ui/input";

type Props = {
  applicationId: string;
  requiredDocs: DocKind[];
  onBack: () => void;
  onNext: () => void;
};

export function StepDocuments({ applicationId, requiredDocs, onBack, onNext }: Props) {
  const list = useServerFn(listMyDocuments);
  const docs = useQuery({
    queryKey: ["vendor-docs", applicationId],
    queryFn: () => list({ data: { application_id: applicationId } }),
  });
  const sign = useServerFn(signDocUpload);
  const upsert = useServerFn(upsertDocument);
  const [busy, setBusy] = useState<string | null>(null);
  const [numbers, setNumbers] = useState<Record<string, string>>({});

  async function upload(kind: DocKind, file: File) {
    if (!DOC_MIME.includes(file.type)) return toast.error("Use JPG/PNG/PDF");
    if (file.size > MAX_DOC_BYTES) return toast.error("Max 5MB");
    setBusy(kind);
    try {
      const { path, signedUrl } = await sign({ data: { application_id: applicationId, kind, filename: file.name } });
      const put = await fetch(signedUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!put.ok) throw new Error("Upload failed");
      await upsert({ data: { application_id: applicationId, kind, file_path: path, number: numbers[kind] || "", mime: file.type, size_bytes: file.size } });
      toast.success(`${DOC_LABEL[kind]} uploaded`);
      docs.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setBusy(null); }
  }

  async function saveNumber(kind: DocKind) {
    try {
      await upsert({ data: { application_id: applicationId, kind, number: numbers[kind] || "" } });
      toast.success("Saved");
      docs.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  }

  const doneCount = (docs.data ?? []).filter((d) => requiredDocs.includes(d.kind) && d.file_path).length;

  return (
    <div>
      <p className="text-sm text-muted-foreground">Upload verification documents. Files are encrypted and only visible to reviewers.</p>
      <div className="mt-4 space-y-3">
        {requiredDocs.map((kind) => {
          const existing = docs.data?.find((d) => d.kind === kind);
          const uploaded = Boolean(existing?.file_path);
          const currentNumber = numbers[kind] ?? existing?.number ?? "";
          return (
            <div key={kind} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{DOC_LABEL[kind]}</p>
                  <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or PDF, up to 5MB</p>
                </div>
                {uploaded && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    <FileCheck2 className="size-3" /> Uploaded
                  </span>
                )}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                <Input value={currentNumber} onChange={(e) => setNumbers((p) => ({ ...p, [kind]: e.target.value }))} onBlur={() => saveNumber(kind)} placeholder={`${DOC_LABEL[kind]} number (optional)`} className="h-11 rounded-xl" maxLength={64} />
                <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-semibold hover:border-foreground/40">
                  <UploadCloud className="size-4" />
                  {busy === kind ? "Uploading…" : uploaded ? "Replace" : "Upload"}
                  <input type="file" accept={DOC_MIME.join(",")} className="sr-only" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) void upload(kind, f); }} disabled={busy === kind} />
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{doneCount} of {requiredDocs.length} uploaded</p>
      <StepActions onBack={onBack} onNext={onNext} nextLabel={doneCount === requiredDocs.length ? "Save & continue" : "Skip for now"} />
    </div>
  );
}