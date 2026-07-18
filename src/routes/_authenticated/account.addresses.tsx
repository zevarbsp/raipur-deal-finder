import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { MapPin, Trash2, Star, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccountShell } from "@/components/account/AccountShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account/addresses")({
  head: () => ({
    meta: [
      { title: "Saved addresses — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AddressesPage,
});

const schema = z.object({
  label: z.string().trim().min(1).max(20),
  recipient_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/u, "Enter a valid phone"),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  area: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[0-9]{6}$/u, "6-digit pincode"),
  landmark: z.string().trim().max(120).optional().or(z.literal("")),
  is_default: z.boolean(),
});
type Address = {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  area: string | null;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
  is_default: boolean;
};

function AddressesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    label: "Home",
    recipient_name: "",
    phone: "",
    line1: "",
    line2: "",
    area: "",
    city: "Raipur",
    state: "Chhattisgarh",
    pincode: "",
    landmark: "",
    is_default: false,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["addresses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Address[];
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Session expired");
      const { error } = await supabase.from("addresses").insert({
        ...parsed.data,
        line2: parsed.data.line2 || null,
        area: parsed.data.area || null,
        landmark: parsed.data.landmark || null,
        user_id: userRes.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Address saved");
      setOpen(false);
      setForm({ ...form, recipient_name: "", phone: "", line1: "", line2: "", pincode: "", landmark: "" });
      qc.invalidateQueries({ queryKey: ["addresses"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("addresses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Address removed");
      qc.invalidateQueries({ queryKey: ["addresses"] });
      qc.invalidateQueries({ queryKey: ["account", "overview"] });
    },
  });

  const setDefault = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["addresses"] }),
  });

  return (
    <AccountShell title="Saved addresses" description="Delivery and booking locations.">
      <div className="mb-4 flex items-center justify-end">
        <Button size="sm" onClick={() => setOpen((v) => !v)} className="rounded-full">
          <Plus className="mr-1 size-4" /> {open ? "Close" : "Add address"}
        </Button>
      </div>

      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
          className="mb-6 space-y-3 rounded-2xl border border-border bg-card p-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Label"><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></Field>
            <Field label="Recipient"><Input value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Pincode"><Input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} maxLength={6} /></Field>
          </div>
          <Field label="Address line 1"><Input value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} /></Field>
          <Field label="Address line 2 (optional)"><Input value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Area"><Input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
            <Field label="Landmark"><Input value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} /></Field>
            <Field label="City"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
            <Field label="State"><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} />
            Set as default
          </label>
          <Button type="submit" disabled={create.isPending} className="w-full rounded-xl">
            {create.isPending ? "Saving…" : "Save address"}
          </Button>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-6" />}
          title="No addresses yet"
          description="Add your first address to speed up orders and bookings."
        />
      ) : (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{a.label}</span>
                    {a.is_default && (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent">
                        Default
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {a.recipient_name} · {a.phone}
                  </div>
                  <div className="mt-1 text-sm">
                    {a.line1}{a.line2 ? `, ${a.line2}` : ""}
                    {a.area ? `, ${a.area}` : ""}, {a.city} {a.pincode}
                  </div>
                  {a.landmark && (
                    <div className="text-xs text-muted-foreground">Landmark: {a.landmark}</div>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {!a.is_default && (
                    <Button size="icon" variant="ghost" onClick={() => setDefault.mutate(a.id)} aria-label="Set default">
                      <Star className="size-4" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" onClick={() => remove.mutate(a.id)} aria-label="Delete address">
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}