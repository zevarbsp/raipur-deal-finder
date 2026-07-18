import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/customer.functions";
import { AccountShell, SectionCard } from "@/components/account/AccountShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: SettingsPage,
});

type Prefs = {
  email_marketing: boolean;
  email_transactional: boolean;
  push_offers: boolean;
  push_updates: boolean;
  whatsapp_enabled: boolean;
  locale: string;
};

const defaults: Prefs = {
  email_marketing: true,
  email_transactional: true,
  push_offers: true,
  push_updates: true,
  whatsapp_enabled: true,
  locale: "en",
};

function SettingsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const deleteFn = useServerFn(deleteMyAccount);
  const [prefs, setPrefs] = useState<Prefs>(defaults);
  const [confirmText, setConfirmText] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["notification-prefs"],
    queryFn: async () => {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("notification_prefs")
        .select("*")
        .eq("user_id", userRes.user.id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? { ...defaults, user_id: userRes.user.id }) as Prefs & { user_id: string };
    },
  });

  useEffect(() => {
    if (data) {
      setPrefs({
        email_marketing: data.email_marketing,
        email_transactional: data.email_transactional,
        push_offers: data.push_offers,
        push_updates: data.push_updates,
        whatsapp_enabled: data.whatsapp_enabled,
        locale: data.locale,
      });
    }
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Session expired");
      const { error } = await supabase
        .from("notification_prefs")
        .upsert({ user_id: userRes.user.id, ...prefs }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Preferences saved");
      qc.invalidateQueries({ queryKey: ["notification-prefs"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async () => {
      await deleteFn({ data: undefined });
    },
    onSuccess: async () => {
      await supabase.auth.signOut();
      toast.success("Account deleted");
      navigate({ to: "/", replace: true });
    },
    onError: (e: Error) => toast.error(e.message || "Delete failed"),
  });

  return (
    <AccountShell title="Settings" description="Notifications, language and account controls.">
      {isLoading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : (
        <SectionCard
          title="Notifications"
          action={
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending} className="rounded-full">
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          }
        >
          <ToggleRow
            label="Deal & offer emails"
            hint="Weekly picks and flash deals."
            checked={prefs.email_marketing}
            onChange={(v) => setPrefs({ ...prefs, email_marketing: v })}
          />
          <ToggleRow
            label="Transactional emails"
            hint="Account and security messages (recommended)."
            checked={prefs.email_transactional}
            onChange={(v) => setPrefs({ ...prefs, email_transactional: v })}
          />
          <ToggleRow
            label="Push: new offers"
            hint="Alerts when your favourite shops post deals."
            checked={prefs.push_offers}
            onChange={(v) => setPrefs({ ...prefs, push_offers: v })}
          />
          <ToggleRow
            label="Push: order & booking updates"
            hint="Status changes for your orders and bookings."
            checked={prefs.push_updates}
            onChange={(v) => setPrefs({ ...prefs, push_updates: v })}
          />
          <ToggleRow
            label="WhatsApp messages"
            hint="Allow businesses to contact you on WhatsApp."
            checked={prefs.whatsapp_enabled}
            onChange={(v) => setPrefs({ ...prefs, whatsapp_enabled: v })}
          />
          <div className="mt-3 flex items-center justify-between rounded-xl border border-border px-3 py-3">
            <div>
              <div className="text-sm font-medium">Language</div>
              <div className="text-xs text-muted-foreground">App language for messages.</div>
            </div>
            <select
              value={prefs.locale}
              onChange={(e) => setPrefs({ ...prefs, locale: e.target.value })}
              className="h-9 rounded-lg border border-border bg-background px-2 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
        </SectionCard>
      )}

      <div className="mt-4">
        <SectionCard title="Danger zone">
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 text-destructive" />
              <div className="text-sm">
                <div className="font-semibold text-destructive">Delete account</div>
                <p className="mt-1 text-muted-foreground">
                  This permanently removes your profile, addresses, wishlist, reviews and notifications. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              <Label htmlFor="confirm" className="text-xs">
                Type <span className="font-semibold">DELETE</span> to confirm
              </Label>
              <Input
                id="confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="h-10 rounded-lg"
              />
              <Button
                variant="destructive"
                disabled={confirmText !== "DELETE" || del.isPending}
                onClick={() => del.mutate()}
                className="w-full rounded-xl"
              >
                {del.isPending ? "Deleting…" : "Delete my account"}
              </Button>
            </div>
          </div>
        </SectionCard>
      </div>
    </AccountShell>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="mb-2 flex items-start gap-3 rounded-xl border border-border px-3 py-3 last:mb-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 accent-foreground"
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{hint}</div>
      </div>
    </label>
  );
}