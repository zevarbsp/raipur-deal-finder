import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { PanelCard } from "@/components/admin/KpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listSettings, upsertSetting } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({ meta: [{ title: "Settings — Admin" }, { name: "robots", content: "noindex" }] }),
  component: SettingsPage,
});

type Setting = { key: string; value: Record<string, any>; description: string | null };

function SettingEditor({ setting, onSave }: { setting: Setting; onSave: (v: Record<string, any>) => void }) {
  const [values, setValues] = useState<Record<string, any>>(setting.value ?? {});
  useEffect(() => { setValues(setting.value ?? {}); }, [setting.key, setting.value]);

  return (
    <PanelCard
      title={setting.key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
      action={<Button size="sm" onClick={() => onSave(values)}>Save</Button>}
    >
      {setting.description && <p className="mb-3 text-xs text-muted-foreground">{setting.description}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.keys(values).length === 0 && <p className="text-sm text-muted-foreground">Empty setting.</p>}
        {Object.entries(values).map(([k, v]) => (
          <div key={k} className="space-y-1">
            <Label htmlFor={`${setting.key}-${k}`} className="text-xs capitalize">{k.replace(/_/g, " ")}</Label>
            {typeof v === "boolean" ? (
              <label className="flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm">
                <input
                  type="checkbox"
                  checked={v}
                  onChange={(e) => setValues({ ...values, [k]: e.target.checked })}
                />
                {v ? "Enabled" : "Disabled"}
              </label>
            ) : (
              <Input
                id={`${setting.key}-${k}`}
                value={v ?? ""}
                onChange={(e) => setValues({ ...values, [k]: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
    </PanelCard>
  );
}

function SettingsPage() {
  const loadFn = useServerFn(listSettings);
  const saveFn = useServerFn(upsertSetting);
  const qc = useQueryClient();
  const q = useQuery<Setting[]>({ queryKey: ["admin", "settings"], queryFn: () => loadFn() as any });

  const save = useMutation({
    mutationFn: (v: { key: string; value: Record<string, any> }) => saveFn({ data: v }),
    onSuccess: () => {
      toast.success("Settings saved");
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell title="Site Settings">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">Site settings</h1>
        <p className="text-sm text-muted-foreground">Branding, contact info, social, SEO defaults, and feature flags.</p>
      </div>
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <div className="grid gap-4">
          {(q.data ?? []).map((s) => (
            <SettingEditor
              key={s.key}
              setting={s}
              onSave={(value) => save.mutate({ key: s.key, value })}
            />
          ))}
        </div>
      )}
    </AdminShell>
  );
}