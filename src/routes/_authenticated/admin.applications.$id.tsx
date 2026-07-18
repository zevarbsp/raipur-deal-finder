import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertCircle, ExternalLink, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { adminGetApplication, adminReviewApplication } from "@/lib/onboarding.functions";
import { DOC_LABEL, getVerticalConfig, type Vertical } from "@/lib/onboarding/config";

export const Route = createFileRoute("/_authenticated/admin/applications/$id")({
  head: () => ({
    meta: [
      { title: "Application review — Admin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminApplicationDetail,
});

function AdminApplicationDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const get = useServerFn(adminGetApplication);
  const q = useQuery({
    queryKey: ["admin", "application", id],
    queryFn: () => get({ data: { id } }),
  });

  const review = useServerFn(adminReviewApplication);
  const [notes, setNotes] = useState("");

  const decide = useMutation({
    mutationFn: (decision: "approved" | "rejected") =>
      review({ data: { id, decision, notes } }),
    onSuccess: (_r, decision) => {
      toast.success(decision === "approved" ? "Approved & published" : "Application rejected");
      qc.invalidateQueries({ queryKey: ["admin", "applications"] });
      navigate({ to: "/admin/applications" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Action failed"),
  });

  if (q.isLoading) {
    return (
      <AppShell>
        <main className="px-6 pt-12 pb-16 space-y-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
        </main>
      </AppShell>
    );
  }
  if (q.error || !q.data) {
    return (
      <AppShell>
        <main className="px-6 pt-12 pb-16">
          <EmptyState
            tone="error"
            icon={<AlertCircle className="size-5" />}
            title="Couldn't load application"
            description={q.error instanceof Error ? q.error.message : "Not found"}
            action={<Button asChild variant="outline"><Link to="/admin/applications">Back</Link></Button>}
          />
        </main>
      </AppShell>
    );
  }

  const { application: a, documents } = q.data;
  const p = a.payload;
  const cfg = getVerticalConfig(a.vertical as Vertical);

  return (
    <AppShell>
      <main className="px-6 pt-8 pb-16">
        <Link to="/admin/applications" className="inline-flex items-center gap-1 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3" /> Back to queue
        </Link>

        <div className="mt-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {cfg.emoji} {cfg.label}
            </p>
            <h1 className="mt-2 font-serif text-4xl italic leading-tight text-foreground">
              {p.business?.name ?? "Untitled"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {p.category?.category_name} · Status: {a.status}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Section title="Owner">
            <Field label="Name" value={p.owner?.full_name} />
            <Field label="Designation" value={p.owner?.designation} />
            <Field label="Phone" value={p.owner?.phone_e164} />
            <Field label="WhatsApp" value={p.owner?.whatsapp_e164} />
            <Field label="Email" value={p.owner?.email} />
          </Section>

          <Section title="Location">
            <Field label="Address" value={p.address ? `${p.address.line1}${p.address.line2 ? ", " + p.address.line2 : ""}, ${p.address.area_name}, ${p.address.pincode}` : undefined} />
            <Field label="Coordinates" value={p.location ? `${p.location.lat.toFixed(6)}, ${p.location.lng.toFixed(6)}` : undefined} />
            {p.location && (
              <a
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-foreground underline"
                href={`https://maps.google.com/?q=${p.location.lat},${p.location.lng}`}
                target="_blank" rel="noreferrer"
              >
                Open in Google Maps <ExternalLink className="size-3" />
              </a>
            )}
          </Section>

          <Section title="Business">
            <Field label="Tagline" value={p.business?.tagline} />
            <Field label="Description" value={p.business?.description} multiline />
            <Field label="Plan" value={p.plan_slug} />
          </Section>

          <Section title="Working hours">
            {p.hours ? (
              <div className="space-y-1 text-sm">
                {Object.entries(p.hours).map(([k, v]) => (
                  <p key={k} className="text-foreground/80">
                    <span className="font-semibold uppercase">{k}</span>{" "}
                    {v.closed ? <span className="text-muted-foreground">Closed</span> : `${v.open} – ${v.close}`}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Not applicable</p>
            )}
          </Section>

          <Section title={`Gallery (${p.gallery?.length ?? 0})`} className="md:col-span-2">
            {p.gallery?.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {p.gallery.map((g) => (
                  <a key={g.path} href={g.url} target="_blank" rel="noreferrer" className="aspect-[4/3] overflow-hidden rounded-xl border border-border">
                    <img src={g.url} alt="" className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No photos uploaded</p>
            )}
          </Section>

          <Section title="Documents" className="md:col-span-2">
            {documents.length ? (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {documents.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-foreground">{DOC_LABEL[d.kind]}</p>
                      {d.number && <p className="mt-0.5 text-xs text-muted-foreground">#{d.number}</p>}
                    </div>
                    {d.signed_url ? (
                      <a href={d.signed_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-foreground/40">
                        View <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">No file</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No documents uploaded</p>
            )}
          </Section>
        </div>

        {a.status === "submitted" || a.status === "in_review" ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-5">
            <p className="text-sm font-semibold text-foreground">Review decision</p>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Internal notes / feedback to the vendor (shown on rejection)"
              className="mt-3 rounded-xl"
            />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button
                onClick={() => decide.mutate("approved")}
                disabled={decide.isPending}
                className="h-11 rounded-2xl"
              >
                {decide.isPending ? "Working…" : "Approve & publish"}
              </Button>
              <Button
                variant="outline"
                onClick={() => decide.mutate("rejected")}
                disabled={decide.isPending}
                className="h-11 rounded-2xl"
              >
                Reject
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-border bg-secondary/50 p-5 text-sm text-muted-foreground">
            This application is already {a.status}. {a.admin_notes && <span className="mt-2 block text-foreground">Notes: {a.admin_notes}</span>}
          </div>
        )}
      </main>
    </AppShell>
  );
}

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 ${className ?? ""}`}>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Field({ label, value, multiline }: { label: string; value?: string | null; multiline?: boolean }) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      {value ? (
        <p className={`mt-0.5 text-sm text-foreground ${multiline ? "whitespace-pre-line" : ""}`}>{value}</p>
      ) : (
        <p className="mt-0.5 text-sm text-muted-foreground">—</p>
      )}
    </div>
  );
}