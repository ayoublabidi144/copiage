import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brain, Loader2, Mail, Lock, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.31 0-6-2.74-6-6.2s2.69-6.2 6-6.2c1.88 0 3.14.8 3.86 1.49l2.63-2.54C16.78 3.21 14.6 2.2 12 2.2 6.92 2.2 2.8 6.32 2.8 11.4S6.92 20.6 12 20.6c6.93 0 9.2-4.86 9.2-7.4 0-.5-.05-.88-.12-1.26L12 10.2z" />
  </svg>
);

const signInSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").max(255),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").max(72),
});

const signUpSchema = z.object({
  username: z.string().trim().min(2, "اسم المستخدم قصير جداً").max(40),
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").max(255),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").max(72),
});

type Mode = "signin" | "signup";

const PROJECT_ID = "a3b12522-f7bf-4985-b4f5-58348a151c35";
const OAUTH_BROKER_URL = "https://oauth.lovable.app/initiate";
const PUBLISHED_ORIGIN = "https://edudzai2.lovable.app";
const googleAuth = createLovableAuth({ oauthBrokerUrl: OAUTH_BROKER_URL });
const ALLOWED_REDIRECT_ORIGINS = new Set([
  PUBLISHED_ORIGIN,
  "https://id-preview--a3b12522-f7bf-4985-b4f5-58348a151c35.lovable.app",
]);

const getCallbackUri = (next = "/dashboard") => {
  if (ALLOWED_REDIRECT_ORIGINS.has(window.location.origin)) {
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  }
  // على Vercel أو أي دومين خارجي: مرّر عبر الدومين المنشور المعتمد
  return `${PUBLISHED_ORIGIN}/auth/callback?return_to=${encodeURIComponent(
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
  )}`;
};

const getGoogleRedirectUri = () => getCallbackUri("/dashboard");

const waitForStoredSession = async (attempts = 8) => {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const { data, error } = await supabase.auth.getSession();
    if (error) console.error("[AuthPage] getSession after login error:", error);
    if (data.session?.user?.id && data.session?.access_token) return data.session;
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  }
  return null;
};

const AuthPage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!loading && user) navigate("/dashboard", { replace: true });
  }, [user, loading, navigate]);

  const handleGoogle = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const result = await googleAuth.signInWithOAuth("google", {
        redirect_uri: getGoogleRedirectUri(),
        extraParams: {
          project_id: PROJECT_ID,
        },
      });
      if (result.error) {
        toast.error("فشل تسجيل الدخول عبر Google. حاول مرة أخرى.");
        setGoogleBusy(false);
        return;
      }
      if (result.redirected) return;
      await supabase.auth.setSession(result.tokens);
      navigate("/dashboard", { replace: true });
    } catch {
      toast.error("حدث خطأ غير متوقع");
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    if (mode === "signin") {
      const parsed = signInSchema.safeParse({ email, password });
      if (!parsed.success) {
        toast.error(parsed.error.issues[0].message);
        return;
      }
      setBusy(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes("invalid login")) {
            toast.error("البريد أو كلمة المرور غير صحيحة. إذا لم يكن لديك حساب، أنشئ حساباً جديداً.");
            setMode("signup");
          } else if (msg.includes("not confirmed")) {
            toast.error("يرجى تأكيد البريد الإلكتروني أولاً.");
          } else {
            toast.error(error.message);
          }
          return;
        }
        if (data.session?.access_token && data.session?.refresh_token) {
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
          });
          if (setSessionError) console.error("[AuthPage] setSession after manual login error:", setSessionError);
        }
        const session = await waitForStoredSession();
        if (!session?.user?.id) {
          console.error("[AuthPage] manual login session was not stored:", data);
          toast.error("تعذر تثبيت جلسة تسجيل الدخول. حاول مرة أخرى.");
          return;
        }
        console.log("[AuthPage] manual login user:", {
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || null,
        });
        toast.success("تم تسجيل الدخول بنجاح");
        window.location.replace(`${window.location.origin}/dashboard`);
      } finally {
        setBusy(false);
      }
      return;
    }

    // signup
    const parsed = signUpSchema.safeParse({ username, email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: getCallbackUri("/dashboard"),
        data: {
          username: parsed.data.username,
          full_name: parsed.data.username,
        },
      },
    });
    setBusy(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already")) {
        toast.error("هذا البريد مسجّل مسبقاً. سجّل الدخول بدلاً من ذلك.");
        setMode("signin");
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success("تم إنشاء الحساب بنجاح");
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10" dir="rtl">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Brain className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold gradient-text">EduDZ AI Pro</span>
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xl">
          {/* Tabs */}
          <div className="flex p-1 rounded-xl bg-muted mb-6">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 h-9 rounded-lg text-sm font-medium transition-colors ${
                mode === "signin" ? "bg-background text-foreground shadow" : "text-muted-foreground"
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 h-9 rounded-lg text-sm font-medium transition-colors ${
                mode === "signup" ? "bg-background text-foreground shadow" : "text-muted-foreground"
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          <h1 className="text-xl font-bold text-center mb-1">
            {mode === "signin" ? "مرحباً بعودتك" : "أنشئ حسابك"}
          </h1>
          <p className="text-sm text-muted-foreground text-center mb-6">
            {mode === "signin"
              ? "سجّل الدخول للوصول إلى محادثاتك"
              : "أكمل البيانات لإنشاء حساب جديد"}
          </p>

          <button
            onClick={handleGoogle}
            disabled={googleBusy}
            className="w-full flex items-center justify-center gap-3 h-11 rounded-xl bg-background border border-border hover:bg-muted transition-colors font-medium disabled:opacity-60"
          >
            {googleBusy ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <GoogleIcon />
                <span>المتابعة باستخدام Google</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">أو</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="اسم المستخدم"
                  autoComplete="username"
                  className="w-full h-11 pr-10 pl-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
            )}
            <div className="relative">
              <Mail className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="البريد الإلكتروني"
                autoComplete="email"
                className="w-full h-11 pr-10 pl-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="كلمة المرور"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className="w-full h-11 pr-10 pl-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "signin" ? "تسجيل الدخول" : "إنشاء الحساب"}
            </button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-6">
            {mode === "signin" ? (
              <>
                ليس لديك حساب؟{" "}
                <button onClick={() => setMode("signup")} className="text-primary hover:underline">
                  أنشئ حساباً
                </button>
              </>
            ) : (
              <>
                لديك حساب بالفعل؟{" "}
                <button onClick={() => setMode("signin")} className="text-primary hover:underline">
                  سجّل الدخول
                </button>
              </>
            )}
          </p>
        </div>

        <div className="text-center mt-6">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
