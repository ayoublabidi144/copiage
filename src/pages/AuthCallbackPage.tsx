import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const ALLOWED_FORWARD_HOSTS = new Set([
  "copiage.lovable.app",
  "id-preview--70b65aff-ac18-43d8-87b7-e0c6718a9bf3.lovable.app",
  "70b65aff-ac18-43d8-87b7-e0c6718a9bf3.lovableproject.com",
  "edudzai2.vercel.app",
  "edudzai2.lovable.app",
  "id-preview--a3b12522-f7bf-4985-b4f5-58348a151c35.lovable.app",
  "localhost",
  "127.0.0.1",
]);

const getSafePath = (value: string | null) => {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/subjects";
  return value;
};

const getSafeReturnTo = (value: string | null) => {
  if (!value) return null;

  try {
    const url = new URL(value);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const isHttps = url.protocol === "https:";

    if (!ALLOWED_FORWARD_HOSTS.has(url.hostname)) return null;
    if (!isHttps && !isLocal) return null;

    return url.toString();
  } catch {
    return null;
  }
};

const forwardAuthParams = (returnTo: string, searchParams: URLSearchParams) => {
  const destination = new URL(returnTo);
  searchParams.forEach((value, key) => {
    if (key !== "return_to") destination.searchParams.set(key, value);
  });
  destination.searchParams.set("oauth", "1");
  return `${destination.toString()}${window.location.hash}`;
};

const AuthCallbackPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const completeSignIn = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const returnTo = getSafeReturnTo(searchParams.get("return_to"));

      if (returnTo) {
        window.location.replace(forwardAuthParams(returnTo, searchParams));
        return;
      }

      const errorDescription = hashParams.get("error_description") || searchParams.get("error_description");
      if (errorDescription) {
        toast.error("فشل تسجيل الدخول عبر Google. حاول مرة أخرى.");
        navigate("/auth", { replace: true });
        return;
      }

      const accessToken = hashParams.get("access_token") || searchParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token") || searchParams.get("refresh_token");
      const code = searchParams.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          console.error("[AuthCallbackPage] code exchange failed:", error);
          toast.error("تعذر حفظ جلسة تسجيل الدخول.");
          navigate("/auth", { replace: true });
          return;
        }
      }

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) {
          toast.error("تعذر حفظ جلسة تسجيل الدخول.");
          navigate("/auth", { replace: true });
          return;
        }
      }

      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
      navigate(getSafePath(searchParams.get("next")), { replace: true });
    };

    completeSignIn();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center" dir="rtl">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>جاري إكمال تسجيل الدخول...</span>
      </div>
    </div>
  );
};

export default AuthCallbackPage;