import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  onUnlock: (token: string) => void;
}

const AdminPasswordGate = ({ onUnlock }: Props) => {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-admin-password", {
        body: { password },
      });
      if (error || !data?.ok) {
        toast.error("كلمة السر غير صحيحة");
        setPassword("");
        return;
      }
      if (typeof data.token !== "string" || !data.token) {
        toast.error("تعذّر إنشاء جلسة الإدارة");
        return;
      }
      try {
        sessionStorage.setItem("admin_gate_token", data.token);
      } catch {}
      onUnlock(data.token);
    } catch {
      toast.error("تعذّر التحقق من كلمة السر");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4" dir="rtl">
      <form
        onSubmit={submit}
        className="max-w-sm w-full rounded-2xl border border-border bg-card p-8 space-y-5"
      >
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-lg font-bold">دخول لوحة الإدارة</h1>
          <p className="text-xs text-muted-foreground">
            أدخل كلمة سر المسؤول للمتابعة.
          </p>
        </div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="كلمة السر"
          autoFocus
          className="w-full h-11 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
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

export default AdminPasswordGate;