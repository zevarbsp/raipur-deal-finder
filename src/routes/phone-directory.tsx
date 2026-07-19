import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Copy, MessageCircle, Phone, Share2 } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { listPhoneDirectory } from "@/lib/directory.functions";
import { VERTICAL_LABEL } from "@/lib/shops";

const phoneSearch = z.object({
  q: z.string().optional(),
  vertical: z.string().optional(),
});

const VERTICALS = [
  "shops",
  "restaurants",
  "services",
  "property",
  "rentals",
  "marketplace",
  "jobs",
  "events",
] as const;

const listQO = (input: Record<string, unknown>) =>
  queryOptions({
    queryKey: ["phone-directory", input],
    queryFn: () => listPhoneDirectory({ data: input }),
  });

export const Route = createFileRoute("/phone-directory")({
  validateSearch: phoneSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(
      listQO({ q: deps.q, vertical: deps.vertical, limit: 300 }),
    ),
  head: () => ({
    meta: [
      { property: "og:url", content: "/phone-directory" },
      { title: "Raipur Phone Directory — Local Business Numbers" },
      {
        name: "description",
        content:
          "Instant phone numbers and WhatsApp contacts for every listed business in Raipur — call, save or share in one tap.",
      },
      {
        property: "og:title",
        content: "Raipur Business Phone Directory",
      },
      {
        property: "og:description",
        content: "Every Raipur business phone number, one tap away.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  errorComponent: ({ error }) => (
    <SiteLayout>
      <div className="p-8 text-sm text-destructive">{error.message}</div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="p-8 text-sm">Directory not found.</div>
    </SiteLayout>
  ),
  component: PhoneDirectoryPage,
});

function PhoneDirectoryPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/phone-directory" });
  const { data: rows } = useSuspenseQuery(
    listQO({ q: search.q, vertical: search.vertical, limit: 300 }),
  );

  const setSearch = (patch: Partial<typeof search>) =>
    navigate({
      search: (prev: typeof search) => {
        const next: typeof search = { ...prev, ...patch };
        (Object.keys(next) as (keyof typeof next)[]).forEach((k) => {
          if (!next[k]) delete next[k];
        });
        return next;
      },
      replace: true,
    });

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* noop */
    }
  };

  const share = async (name: string, phone: string) => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: name, text: `${name} — ${phone}` });
      } catch {
        /* cancelled */
      }
    } else {
      await copy(`${name} — ${phone}`);
    }
  };

  return (
    <SiteLayout>
      <section className="border-b border-border">
        <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Phone Directory · Raipur
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
            Every local business, one tap away.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Call, WhatsApp, save or share phone numbers for {rows.length}+
            verified Raipur businesses.
          </p>
          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
            <input
              type="search"
              defaultValue={search.q ?? ""}
              onChange={(e) => setSearch({ q: e.target.value || undefined })}
              placeholder="Search by business name…"
              className="w-full rounded-full border border-border bg-card px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring md:max-w-md"
            />
            <select
              value={search.vertical ?? ""}
              onChange={(e) =>
                setSearch({ vertical: e.target.value || undefined })
              }
              className="rounded-full border border-border bg-card px-4 py-2 text-sm"
              aria-label="Filter by type"
            >
              <option value="">All categories</option>
              {VERTICALS.map((v) => (
                <option key={v} value={v}>
                  {VERTICAL_LABEL[v] ?? v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm">
            No numbers match your filters.
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    to="/shops/$slug"
                    params={{ slug: r.slug }}
                    className="truncate text-sm font-semibold text-foreground hover:underline"
                  >
                    {r.name}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {VERTICAL_LABEL[r.vertical] ?? r.vertical}
                    {r.category?.name ? ` · ${r.category.name}` : ""}
                    {r.area?.name ? ` · ${r.area.name}` : ""}
                  </p>
                  {r.phone_e164 && (
                    <p className="mt-1 font-mono text-sm text-foreground">
                      {r.phone_e164}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.phone_e164 && (
                    <>
                      <a
                        href={`tel:${r.phone_e164}`}
                        className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background"
                      >
                        <Phone className="size-3" aria-hidden /> Call
                      </a>
                      <button
                        type="button"
                        onClick={() => copy(r.phone_e164!)}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold"
                      >
                        <Copy className="size-3" aria-hidden /> Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => share(r.name, r.phone_e164!)}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold"
                      >
                        <Share2 className="size-3" aria-hidden /> Share
                      </button>
                    </>
                  )}
                  {r.whatsapp_e164 && (
                    <a
                      href={`https://wa.me/${r.whatsapp_e164.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-emerald-700"
                    >
                      <MessageCircle className="size-3" aria-hidden /> WhatsApp
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SiteLayout>
  );
}