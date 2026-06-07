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

async function probeKey(key: string): Promise<{ status: "ok" | "invalid" | "offline"; reason?: string }> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=1`;
    const response = await fetch(url, { method: "GET" });
    if (response.ok) return { status: "ok" };
    if ([400, 401, 403].includes(response.status)) {
      const bodyText = await response.text().catch(() => "");
      let reason = `HTTP ${response.status}`;
      try {
        const body = JSON.parse(bodyText);
        const msg = body?.error?.message || body?.error?.details?.[0]?.description;
        if (msg) reason = msg;
      } catch { /* keep reason as HTTP status */ }
      return { status: "invalid", reason };
    }
    const bodyText = await response.text().catch(() => "");
    let reason = `HTTP ${response.status}`;
    try {
      const body = JSON.parse(bodyText);
      const msg = body?.error?.message;
      if (msg) reason = msg;
    } catch { /* keep reason as HTTP status */ }
    console.error("probeKey non-ok status:", response.status, bodyText.slice(0, 500));
    return { status: "offline", reason };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("admin-ai-settings probe failed:", msg);
    return { status: "offline", reason: msg };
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
        .select("gemini_api_key,last_status,updated_at,preferred_model,model_order")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return json({
        hasKey: Boolean(data?.gemini_api_key),
        last_status: data?.last_status ?? null,
        updated_at: data?.updated_at ?? null,
        preferred_model: data?.preferred_model ?? "auto",
        model_order: Array.isArray(data?.model_order) ? data?.model_order : [],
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

    if (action === "saveOrder") {
      const raw = Array.isArray(body?.modelOrder) ? body.modelOrder : [];
      const cleaned = raw
        .filter((m: unknown) => typeof m === "string" && m.trim().length > 0)
        .map((m: string) => m.trim())
        .slice(0, 32);
      const { error } = await admin.from("ai_settings").upsert({
        id: 1,
        model_order: cleaned,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return json({ ok: true, model_order: cleaned });
    }

    if (action === "test") {
      const { data, error } = await admin
        .from("ai_settings")
        .select("gemini_api_key")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      const key = typeof data?.gemini_api_key === "string" ? data.gemini_api_key.trim() : "";
      if (!key) return json({ status: "offline", reason: "لا يوجد مفتاح مُسجَّل" });
      const result = await probeKey(key);
      await admin.from("ai_settings").update({ last_status: result.status, updated_at: new Date().toISOString() }).eq("id", 1);
      return json({ status: result.status, reason: result.reason ?? null });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (error) {
    console.error("admin-ai-settings error:", error);
    return json({ error: "internal" }, 500);
  }
});