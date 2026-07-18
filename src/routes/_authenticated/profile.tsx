import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — Raipur Deal" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ProfilePage,
});

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  city: string;
};

function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userRes.user.id)
        .maybeSingle();
      if (error) throw error;
      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userRes.user.id);
      return {
        email: userRes.user.email ?? "",
        profile: profile as Profile | null,
        roles: (rolesData ?? []).map((r) => r.role as string),
      };
    },
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.profile) {
      setFullName(data.profile.full_name ?? "");
      setPhone(data.profile.phone ?? "");
    }
  }, [data?.profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z
      .object({
        fullName: z.string().trim().min(2, "Enter your name").max(100),
        phone: z
          .string()
          .trim()
          .max(15)
          .regex(/^\+?[0-9]{0,15}$/u, "Enter a valid phone")
          .optional()
          .or(z.literal("")),
      })
      .safeParse({ fullName, phone });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Session expired");
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone: phone || null })
        .eq("id", userRes.user.id);
      if (error) throw error;
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["profile"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <AppShell>
      <main className="px-6 pt-12 pb-8">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Account</p>
        <h1 className="mt-2 font-serif text-4xl italic leading-tight text-foreground">
          Your profile
        </h1>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={data?.email ?? ""} disabled className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
                className="h-12 rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                maxLength={15}
                className="h-12 rounded-xl"
              />
            </div>
            {data && data.roles.length > 0 && (
              <div className="space-y-1.5">
                <Label>Roles</Label>
                <div className="flex flex-wrap gap-2">
                  {data.roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-full border border-border bg-secondary px-3 py-1 text-xs uppercase tracking-wider text-secondary-foreground"
                    >
                      {r.replace("_", " ")}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <Button type="submit" className="w-full h-12 rounded-2xl" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </form>
        )}

        <Button
          asChild
          variant="outline"
          className="mt-6 w-full h-12 rounded-2xl"
        >
          <Link to="/vendor">Vendor dashboard</Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          className="mt-3 w-full h-12 rounded-2xl"
          onClick={handleSignOut}
        >
          Sign out
        </Button>
      </main>
    </AppShell>
  );
}