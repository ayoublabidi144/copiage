import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, AlertTriangle, WifiOff, KeyRound, Settings, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Status = "ok" | "invalid" | "offline" | "unset" | "loading";

const STATUS_META: Record<Status, { label: string; color: string; Icon: any }> = {
  ok: { label: "متصل", color: "text-emerald-500", Icon: CheckCircle2 },
  invalid: { label: "مفتاح غير صالح", color: "text-destructive", Icon: AlertTriangle },
  offline: { label: "غير متصل", color: "text-muted-foreground", Icon: WifiOff },
  unset: { label: "لم يُضبط بعد", color: "text-amber-500", Icon: KeyRound },
  loading: { label: "جاري الفحص...", color: "text-muted-foreground", Icon: Loader2 },
};

const AdminOverview = () => {
  const [status, setStatus] = useState<Status>("loading");
  const [hasKey, setHasKey] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("ai_settings")
          .select("gemini_api_key,last_status,updated_at")
          .eq("id", 1)
          .maybeSingle();
        if (error) throw error;
        const present = Boolean(data?.gemini_api_key);
        setHasKey(present);
        setUpdatedAt(data?.updated_at ?? null);
        if (!present) setStatus("unset");
        else if (data?.last_status === "ok") setStatus("ok");
        else if (data?.last_status === "invalid") setStatus("invalid");
        else setStatus("offline");
      } catch (e) {
        console.error(e);
        setStatus("offline");
      }
    })();
  }, []);

  const meta = STATUS_META[status];
  const Icon = meta.Icon;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold mb-1">نظرة عامة</h1>
      <p className="text-sm text-muted-foreground mb-8">إدارة إعدادات الذكاء الاصطناعي.</p>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">حالة Gemini API</span>
            <Icon className={`w-5 h-5 ${meta.color} ${status === "loading" ? "animate-spin" : ""}`} />
          </div>
          <div className={`text-2xl font-bold ${meta.color}`}>{meta.label}</div>
          {updatedAt && (
            <p className="text-xs text-muted-foreground mt-2">
              آخر تحديث: {new Date(updatedAt).toLocaleString("ar")}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">المفتاح</span>
            <KeyRound className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold">
            {hasKey ? "مضبوط" : "غير مضبوط"}
          </div>
          <Link
            to="/dashboard/settings"
            className="inline-flex items-center gap-2 mt-4 text-sm text-primary hover:underline"
          >
            <Settings className="w-4 h-4" /> إدارة الإعدادات
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminOverview;