import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type SessionProfile = {
  full_name: string | null;
  avatar_url: string | null;
};

export type SessionState = {
  loading: boolean;
  user: User | null;
  profile: SessionProfile | null;
  roles: string[];
  isVendor: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
};

export function useSessionUser(): SessionState {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrate(nextUser: User | null) {
      if (!nextUser) {
        if (!active) return;
        setProfile(null);
        setRoles([]);
        return;
      }
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", nextUser.id)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", nextUser.id),
      ]);
      if (!active) return;
      setProfile(p ?? null);
      setRoles((r ?? []).map((row) => row.role as string));
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user ?? null;
      setUser(u);
      void hydrate(u).finally(() => active && setLoading(false));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      setUser(u);
      void hydrate(u);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = roles.some((r) =>
    [
      "super_admin",
      "city_admin",
      "moderator",
      "content_manager",
      "marketing_manager",
      "seo_manager",
      "vendor_manager",
      "support",
    ].includes(r),
  );
  const isVendor = roles.some((r) => r === "vendor_owner" || r === "vendor_staff");
  return {
    loading,
    user,
    profile,
    roles,
    isVendor,
    isAdmin,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
}