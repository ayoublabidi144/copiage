import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_SESSION_KEY = "admin_session_token";

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(ADMIN_SESSION_KEY)) {
        navigate("/admin", { replace: true });
      }
    } catch {}
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("verify-admin-password", {
        body: { password },
      });
      if (invokeError || !data?.ok || typeof data?.token !== "string" || !data.token) {
        setError("كلمة السر غير صحيحة. يرجى المحاولة مرة أخرى.");
        setPassword("");
        return;
      }
      try {
        localStorage.setItem(ADMIN_SESSION_KEY, data.token);
      } catch {}
      navigate("/admin", { replace: true });
    } catch {
      setError("تعذّر التحقق من كلمة السر. تأكد من الاتصال وحاول مجدداً.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-background flex items-center justify-center px-4 relative overflow-hidden"
      dir="rtl"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10 pointer-events-none" />
      <div className="absolute top-1/3 -left-32 w-96 h-96 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-32 w-96 h-96 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

      <form
        onSubmit={submit}
        className="relative max-w-sm w-full rounded-2xl border border-border bg-card/80 backdrop-blur p-8 space-y-6 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-bold">دخول لوحة الإدارة</h1>
          <p className="text-xs text-muted-foreground">
            هذه الصفحة محمية. أدخل كلمة سر المسؤول للمتابعة.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="admin-password" className="text-xs font-medium text-muted-foreground">
            كلمة السر
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="••••••••"
              autoFocus
              className="w-full h-11 pr-10 pl-3 rounded-xl border border-border bg-background/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          {error && (
            <p className="text-xs text-destructive font-medium" role="alert">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !password.trim()}
          className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          دخول
        </button>
      </form>
    </div>
  );
};

export default AdminLoginPage;