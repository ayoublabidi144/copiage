import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import {
  Loader2,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Save,
  Zap,
  Cpu,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  ListOrdered,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Status = "ok" | "invalid" | "offline" | "unset" | "loading";

const STATUS_META: Record<Status, { label: string; color: string; Icon: any }> = {
  ok: { label: "متصل", color: "text-emerald-500", Icon: CheckCircle2 },
  invalid: { label: "مفتاح غير صالح", color: "text-destructive", Icon: AlertTriangle },
  offline: { label: "غير متصل", color: "text-muted-foreground", Icon: WifiOff },
  unset: { label: "لم يُضبط بعد", color: "text-amber-500", Icon: KeyRound },
  loading: { label: "جاري الفحص...", color: "text-muted-foreground", Icon: Loader2 },
};

type ModelOption = { value: string; label: string; group: string };

const MODEL_OPTIONS: ModelOption[] = [
  { value: "auto", label: "تلقائي (سلسلة احتياطية كاملة)", group: "افتراضي" },
  { value: "user-gemini", label: "Gemini (مفتاحي الخاص)", group: "افتراضي" },
  { value: "google/gemini-3-flash-preview", label: "Gemini 3 Flash (Preview)", group: "Google" },
  { value: "google/gemini-3.1-flash-lite-preview", label: "Gemini 3.1 Flash Lite", group: "Google" },
  { value: "google/gemini-3.5-flash", label: "Gemini 3.5 Flash", group: "Google" },
  { value: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash", group: "Google" },
  { value: "google/gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite", group: "Google" },
  { value: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro", group: "Google" },
  { value: "google/gemini-3.1-pro-preview", label: "Gemini 3.1 Pro (Preview)", group: "Google" },
  { value: "openai/gpt-5-nano", label: "GPT-5 Nano", group: "OpenAI" },
  { value: "openai/gpt-5-mini", label: "GPT-5 Mini", group: "OpenAI" },
  { value: "openai/gpt-5", label: "GPT-5", group: "OpenAI" },
  { value: "openai/gpt-5.2", label: "GPT-5.2", group: "OpenAI" },
  { value: "openai/gpt-5.4-nano", label: "GPT-5.4 Nano", group: "OpenAI" },
  { value: "openai/gpt-5.4-mini", label: "GPT-5.4 Mini", group: "OpenAI" },
  { value: "openai/gpt-5.4", label: "GPT-5.4", group: "OpenAI" },
  { value: "openai/gpt-5.5", label: "GPT-5.5", group: "OpenAI" },
];

const groupedOptions = MODEL_OPTIONS.reduce<Record<string, ModelOption[]>>((acc, opt) => {
  (acc[opt.group] ||= []).push(opt);
  return acc;
}, {});

const AdminAIMonitoring = () => {
  const { adminToken } = useOutletContext<{ adminToken: string }>();
  const [keyInput, setKeyInput] = useState("");
  const [hasKey, setHasKey] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [preferredModel, setPreferredModel] = useState<string>("auto");
  const [savedModel, setSavedModel] = useState<string>("auto");
  const [saving, setSaving] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [testing, setTesting] = useState(false);
  const [modelOrder, setModelOrder] = useState<string[]>([]);
  const [savedOrder, setSavedOrder] = useState<string[]>([]);
  const [savingOrder, setSavingOrder] = useState(false);

  const [testError, setTestError] = useState<string | null>(null);

  const refresh = async () => {
    const { data, error } = await supabase.functions.invoke("admin-ai-settings", {
      body: { action: "get", token: adminToken },
    });
    if (error) {
      console.error(error);
      setStatus("offline");
      return;
    }
    const present = Boolean(data?.hasKey);
    setHasKey(present);
    setUpdatedAt(data?.updated_at ?? null);
    const m = (data?.preferred_model as string | null) || "auto";
    setPreferredModel(m);
    setSavedModel(m);
    const order = Array.isArray(data?.model_order) ? (data!.model_order as string[]) : [];
    setModelOrder(order);
    setSavedOrder(order);
    if (!present) setStatus("unset");
    else if (data?.last_status === "ok") setStatus("ok");
    else if (data?.last_status === "invalid") setStatus("invalid");
    else setStatus("offline");
  };

  useEffect(() => {
    refresh();
  }, []);

  const saveKey = async () => {
    if (!keyInput.trim()) {
      toast.error("الرجاء إدخال مفتاح صالح");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.functions.invoke("admin-ai-settings", {
        body: { action: "saveKey", token: adminToken, key: keyInput.trim() },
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

  const saveModel = async () => {
    setSavingModel(true);
    try {
      const { error } = await supabase.functions.invoke("admin-ai-settings", {
        body: { action: "saveModel", token: adminToken, preferredModel },
      });
      if (error) throw error;
      setSavedModel(preferredModel);
      toast.success("تم حفظ النموذج المفضّل");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "تعذّر حفظ النموذج");
    } finally {
      setSavingModel(false);
    }
  };

  const quickSelect = async (value: string) => {
    setPreferredModel(value);
    setSavingModel(true);
    try {
      const { error } = await supabase.functions.invoke("admin-ai-settings", {
        body: { action: "saveModel", token: adminToken, preferredModel: value },
      });
      if (error) throw error;
      setSavedModel(value);
      toast.success("تم التبديل إلى النموذج");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "تعذّر تبديل النموذج");
    } finally {
      setSavingModel(false);
    }
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    try {
      const { error } = await supabase.functions.invoke("admin-ai-settings", {
        body: { action: "saveOrder", token: adminToken, modelOrder },
      });
      if (error) throw error;
      setSavedOrder(modelOrder);
      toast.success("تم حفظ ترتيب النماذج");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "تعذّر حفظ الترتيب");
    } finally {
      setSavingOrder(false);
    }
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const next = [...modelOrder];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setModelOrder(next);
  };
  const removeItem = (idx: number) => setModelOrder(modelOrder.filter((_, i) => i !== idx));
  const addToOrder = (m: string) => {
    if (modelOrder.includes(m)) return;
    setModelOrder([...modelOrder, m]);
  };
  const resetOrder = () => setModelOrder([]);

  const test = async () => {
    setTesting(true);
    setStatus("loading");
    setTestError(null);
    try {
      const { data, error } = await supabase.functions.invoke("admin-ai-settings", {
        body: { action: "test", token: adminToken },
      });
      if (error) throw error;
      const next: Status =
        data?.status === "ok" ? "ok" : data?.status === "invalid" ? "invalid" : "offline";
      setStatus(next);
      if (next === "ok") {
        toast.success("الاتصال ناجح");
      } else if (next === "invalid") {
        const reason = data?.reason || "المفتاح غير صالح";
        setTestError(reason);
        toast.error(`المفتاح غير صالح: ${reason}`);
      } else {
        const reason = data?.reason || "تعذّر الاتصال";
        setTestError(reason);
        toast.error(`تعذّر الاتصال: ${reason}`);
      }
    } catch (e: any) {
      console.error(e);
      setStatus("offline");
      const msg = e?.message || "تعذّر إجراء الاختبار";
      setTestError(msg);
      toast.error(msg);
    } finally {
      setTesting(false);
      refresh();
    }
  };

  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  const modelDirty = preferredModel !== savedModel;
  const orderDirty = JSON.stringify(modelOrder) !== JSON.stringify(savedOrder);
  const labelOf = (v: string) => MODEL_OPTIONS.find((o) => o.value === v)?.label || v;
  const availableToAdd = MODEL_OPTIONS.filter(
    (o) => o.value !== "auto" && o.value !== "user-gemini" && !modelOrder.includes(o.value),
  );
  const QUICK_PICKS = [
    "auto",
    "user-gemini",
    "google/gemini-3-flash-preview",
    "google/gemini-2.5-flash",
    "openai/gpt-5-mini",
    "openai/gpt-5",
  ];

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold mb-1">مراقبة الذكاء الاصطناعي</h1>
        <p className="text-sm text-muted-foreground">
          إدارة مفتاح Gemini API والتبديل بين النماذج من مكان واحد.
        </p>
      </div>

      {/* الحالة */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40">
          <div className="flex items-center gap-3">
            <Icon
              className={`w-5 h-5 ${meta.color} ${status === "loading" ? "animate-spin" : ""}`}
            />
          <div>
            <div className="text-sm text-muted-foreground">الحالة</div>
            <div className={`font-semibold ${meta.color}`}>{meta.label}</div>
            {testError && (
              <div className="text-xs text-destructive mt-1 max-w-[220px] leading-relaxed">
                {testError}
              </div>
            )}
            {updatedAt && !testError && (
              <div className="text-xs text-muted-foreground mt-1">
                آخر تحديث: {new Date(updatedAt).toLocaleString("ar")}
              </div>
            )}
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
      </div>

      {/* اختيار النموذج */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">النموذج المفضّل</h2>
        </div>
        <p className="text-sm text-muted-foreground -mt-2">
          اختر النموذج الذي يُستخدم أولاً في المحادثة. عند الفشل يتم التحوّل تلقائياً للنماذج
          الاحتياطية.
        </p>

        <div className="flex flex-wrap gap-2">
          {QUICK_PICKS.map((q) => {
            const active = savedModel === q;
            return (
              <button
                key={q}
                onClick={() => quickSelect(q)}
                disabled={savingModel}
                className={`px-3 py-1.5 rounded-lg text-xs border transition disabled:opacity-50 ${
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-border hover:bg-muted"
                }`}
              >
                {labelOf(q)}
              </button>
            );
          })}
        </div>

        <select
          value={preferredModel}
          onChange={(e) => setPreferredModel(e.target.value)}
          className="w-full h-11 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {Object.entries(groupedOptions).map(([group, opts]) => (
            <optgroup label={group} key={group}>
              {opts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        {preferredModel === "user-gemini" && !hasKey && (
          <p className="text-xs text-amber-500">
            يتطلّب هذا الخيار ضبط مفتاح Gemini أدناه أولاً.
          </p>
        )}

        <button
          onClick={saveModel}
          disabled={savingModel || !modelDirty}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
        >
          {savingModel ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ النموذج
        </button>
      </div>

      {/* ترتيب نماذج الاحتياط */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <ListOrdered className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">ترتيب النماذج الاحتياطية</h2>
        </div>
        <p className="text-sm text-muted-foreground -mt-2">
          عند فشل أي نموذج (انقطاع، نفاد الرصيد، تجاوز الحد) يتم التحوّل تلقائياً إلى النموذج
          التالي في الترتيب. اترك القائمة فارغة لاستخدام الترتيب الافتراضي للموقع.
        </p>

        {modelOrder.length === 0 ? (
          <div className="text-sm text-muted-foreground p-4 rounded-xl bg-muted/40 text-center">
            لا يوجد ترتيب مخصّص — يُستخدم الترتيب الافتراضي.
          </div>
        ) : (
          <ul className="space-y-2">
            {modelOrder.map((m, idx) => (
              <li
                key={m}
                className="flex items-center gap-2 p-2 pr-3 rounded-xl border border-border bg-background"
              >
                <span className="w-6 h-6 flex items-center justify-center rounded-md bg-primary/10 text-primary text-xs font-bold">
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm truncate">{labelOf(m)}</span>
                <button
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-md hover:bg-muted disabled:opacity-30"
                  title="تحريك للأعلى"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === modelOrder.length - 1}
                  className="p-1.5 rounded-md hover:bg-muted disabled:opacity-30"
                  title="تحريك للأسفل"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => removeItem(idx)}
                  className="p-1.5 rounded-md hover:bg-destructive/10 text-destructive"
                  title="إزالة"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {availableToAdd.length > 0 && (
          <div>
            <div className="text-xs text-muted-foreground mb-2">إضافة نموذج إلى الترتيب:</div>
            <div className="flex flex-wrap gap-2">
              {availableToAdd.map((o) => (
                <button
                  key={o.value}
                  onClick={() => addToOrder(o.value)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-background hover:bg-muted text-xs"
                >
                  <Plus className="w-3 h-3" /> {o.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            onClick={saveOrder}
            disabled={savingOrder || !orderDirty}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
          >
            {savingOrder ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ الترتيب
          </button>
          {modelOrder.length > 0 && (
            <button
              onClick={resetOrder}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-sm"
            >
              تفريغ الترتيب
            </button>
          )}
        </div>
      </div>

      {/* مفتاح Gemini */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">مفتاح Gemini API</h2>
        </div>

        <div>
          <div className="relative">
            <KeyRound className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={hasKey ? "•••••••••••• (مضبوط — اكتب للتغيير)" : "AIza... أو AQ.Ab8..."}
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

        <button
          onClick={saveKey}
          disabled={saving || !keyInput.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ المفتاح
        </button>
      </div>
    </div>
  );
};

export default AdminAIMonitoring;