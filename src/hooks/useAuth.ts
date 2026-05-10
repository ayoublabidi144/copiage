import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

const getSessionUser = (session: Session | null) => (session?.user?.id ? session.user : null);

const logAuthUser = (label: string, nextUser: User | null) => {
  console.log(label, nextUser ? {
    id: nextUser.id,
    email: nextUser.email,
    name: nextUser.user_metadata?.full_name || nextUser.user_metadata?.name || nextUser.user_metadata?.username || null,
  } : null);
};

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const applySession = (label: string, session: Session | null) => {
      if (!active) return;
      const nextUser = getSessionUser(session);
      setUser(nextUser);
      setLoading(false);
      logAuthUser(label, nextUser);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      applySession(`[useAuth] auth event: ${event}`, session);
    });

    supabase.auth.getSession()
      .then(({ data: { session }, error }) => {
        if (error) console.error("[useAuth] getSession error:", error);
        applySession("[useAuth] initial session:", error ? null : session);
      })
      .catch((error) => {
        console.error("[useAuth] getSession failed:", error);
        applySession("[useAuth] initial session:", null);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return { user, loading, signOut };
}
