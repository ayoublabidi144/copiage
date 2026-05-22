import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, KeyRound, CheckCircle2, AlertTriangle, WifiOff, Save, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type Status = "ok" | "invalid" | "offline" | "unset" | "loading";

const STATUS_META: Record<Status, { label: string; color: string; Icon: any }> = {
  ok: { label: "متصل", color: "text-emerald-500", Icon: CheckCircle2 },
  invalid: { label: "مفتاح غير صالح", color: "text-destructive", Icon: AlertTriangle },
  offline: { label: "غير متصل", color: "text-muted-foreground", Icon: WifiOff },
  unset: { label: "لم يُضبط بعد", color: "text-amber-500", Icon: KeyRound },
  loading: { label: "جاري الفحص...", color: "text-muted-foreground", Icon: Loader2 },
};

const AdminSettings = () => {
  const { user } = useAuth();
  const [keyInput, setKeyInput] = useState("");
  const [hasKey, setHasKey] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const refresh = async () => {
    const { data, error } = await (supabase as any)
      .from("ai_settings")
      .select("gemini_api_key,last_status")
      .eq("id", 1)
      .maybeSingle();
    if (error) {
      console.error(error);
      setStatus("offline");
      return;
    }
    const present = Boolean(data?.gemini_api_key);
    setHasKey(present);
    if (!present) setStatus("unset");
    else if (data?.last_status === "ok") setStatus("ok");
    else if (data?.last_status === "invalid") setStatus("invalid");
    else setStatus("offline");
  };

  useEffect(() => {
    refresh();
  }, []);

  const save = async () => {
    if (!keyInput.trim()) {
      toast.error("الرجاء إدخال مفتاح صالح");
      return;
    }
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("ai_settings")
        .upsert({
          id: 1,
          gemini_api_key: keyInput.trim(),
          updated_by: user?.id ?? null,
          updated_at: new Date().toISOString(),
        });
      if (error) throw error;
      toast.success("تم حفظ المفتاح بنجاح");
      setKeyInput("");
      await refresh();
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "تعذّر حفظ المفتاح");
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setStatus("loading");
    try {
      const { data, error } = await supabase.functions.invoke("test-gemini", { body: {} });
      if (error) throw error;
      const next: Status = data?.status === "ok" ? "ok" : data?.status === "invalid" ? "invalid" : "offline";
      setStatus(next);
      if (next === "ok") toast.success("الاتصال ناجح");
      else if (next === "invalid") toast.error("المفتاح غير صالح");
      else toast.error("تعذّر الاتصال");
    } catch (e: any) {
      console.error(e);
      setStatus("offline");
      toast.error("تعذّر إجراء الاختبار");
    } finally {
      setTesting(false);
      refresh();
    }
  };

  const meta = STATUS_META[status];
  const Icon = meta.Icon;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1">الإعدادات</h1>
      <p className="text-sm text-muted-foreground mb-8">إدارة مفتاح Gemini API.</p>

      <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
        <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40">
          <div className="flex items-center gap-3">
            <Icon className={`w-5 h-5 ${meta.color} ${status === "loading" ? "animate-spin" : ""}`} />
            <div>
              <div className="text-sm text-muted-foreground">الحالة</div>
              <div className={`font-semibold ${meta.color}`}>{meta.label}</div>
            </div>
          </div>
          <button
            onClick={test}
            disabled={testing || !hasKey}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-background hover:bg-muted transition disabled:opacity-50 text-sm"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            اختبار الاتصال
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">مفتاح Gemini API</label>
          <div className="relative">
            <KeyRound className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={hasKey ? "•••••••••••• (مضبوط — اكتب للتغيير)" : "AIza..."}
              className="w-full h-11 pr-10 pl-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              autoComplete="off"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            احصل عليه من{" "}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Google AI Studio
            </a>
            . يُخزَّن بأمان ولا يظهر للمستخدمين النهائيين.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={save}
            disabled={saving || !keyInput.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ المفتاح
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;