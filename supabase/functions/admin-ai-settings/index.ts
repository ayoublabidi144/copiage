import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-token",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function createAdminToken(password: string) {
  const data = new TextEncoder().encode(`admin-session-v1:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function isValidToken(token: unknown) {
  const expectedPassword = Deno.env.get("ADMIN_PASSWORD") ?? Deno.env.get("ADMIN_ACCESS_PASSWORD") ?? "";
  if (!expectedPassword || typeof token !== "string" || !token) return false;
  return token === await createAdminToken(expectedPassword);
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function probeKey(key: string): Promise<"ok" | "invalid" | "offline"> {
  try {
    // Use the lightweight ListModels endpoint — works with any valid Gemini key
    // and avoids issues with deprecated/unavailable model names.
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=1`;
    const response = await fetch(url, { method: "GET" });
    if (response.ok) return "ok";
    if ([400, 401, 403].includes(response.status)) return "invalid";
    console.error("probeKey non-ok status:", response.status, await response.text().catch(() => ""));
    return "offline";
  } catch (error) {
    console.error("admin-ai-settings probe failed:", error);
    return "offline";
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    if (!await isValidToken(body?.token)) return json({ error: "unauthorized" }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const action = typeof body?.action === "string" ? body.action : "get";

    if (action === "get") {
      const { data, error } = await admin
        .from("ai_settings")
        .select("gemini_api_key,last_status,updated_at,preferred_model")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return json({
        hasKey: Boolean(data?.gemini_api_key),
        last_status: data?.last_status ?? null,
        updated_at: data?.updated_at ?? null,
        preferred_model: data?.preferred_model ?? "auto",
      });
    }

    if (action === "saveKey") {
      const key = typeof body?.key === "string" ? body.key.trim() : "";
      if (key.length < 8) return json({ error: "invalid_key" }, 400);
      const { error } = await admin.from("ai_settings").upsert({
        id: 1,
        gemini_api_key: key,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "saveModel") {
      const preferredModel = typeof body?.preferredModel === "string" && body.preferredModel.trim()
        ? body.preferredModel.trim()
        : "auto";
      const { error } = await admin.from("ai_settings").upsert({
        id: 1,
        preferred_model: preferredModel,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "test") {
      const { data, error } = await admin
        .from("ai_settings")
        .select("gemini_api_key")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const key = typeof data?.gemini_api_key === "string" ? data.gemini_api_key.trim() : "";
      if (!key) return json({ status: "offline", reason: "no_key" });
      const status = await probeKey(key);
      await admin.from("ai_settings").update({ last_status: status, updated_at: new Date().toISOString() }).eq("id", 1);
      return json({ status });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (error) {
    console.error("admin-ai-settings error:", error);
    return json({ error: "internal" }, 500);
  }
});