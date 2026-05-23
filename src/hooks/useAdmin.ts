import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type AdminRpc = (fn: "is_admin", args: { _uid: string }) => Promise<{
  data: boolean | null;
  error: { message?: string } | null;
}>;

export function useAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const allowedAdminEmail = "ayoublabidi687@gmail.com";

  useEffect(() => {
    let active = true;
    if (authLoading) return;
    if (!user) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const callAdminRpc = supabase.rpc as unknown as AdminRpc;
        const { data, error } = await callAdminRpc("is_admin", { _uid: user.id });
        if (!active) return;
        if (error) {
          console.error("[useAdmin] rpc error:", error);
          setIsAdmin(user.email?.toLowerCase() === allowedAdminEmail);
        } else {
          setIsAdmin(Boolean(data) || user.email?.toLowerCase() === allowedAdminEmail);
        }
      } catch (e) {
        console.error("[useAdmin] failed:", e);
        if (active) setIsAdmin(user.email?.toLowerCase() === allowedAdminEmail);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  return { isAdmin, loading: loading || authLoading, user };
}