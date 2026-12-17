import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
type Me = { profile: Profile | null; email: string; phone: string; isAdmin: boolean };

type AuthValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  profile: Profile | null;
  email: string;
  phone: string;
  isAdmin: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

async function fetchMe(userId: string): Promise<Me> {
  const [p, priv, roles] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("profile_private").select("email, phone").eq("user_id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);
  if (p.error) throw p.error;
  return {
    profile: p.data,
    email: priv.data?.email ?? "",
    phone: priv.data?.phone ?? "",
    isAdmin: (roles.data ?? []).some((r) => r.role === "admin"),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setLoading(false);
      if (event === "SIGNED_OUT") qc.clear();
    });
    void supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const userId = session?.user.id;
  const me = useQuery({ queryKey: ["me", userId], enabled: !!userId, queryFn: () => fetchMe(userId as string) });

  const value = useMemo<AuthValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      profile: me.data?.profile ?? null,
      email: me.data?.email ?? session?.user.email ?? "",
      phone: me.data?.phone ?? "",
      isAdmin: me.data?.isAdmin ?? false,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading, me.data],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
