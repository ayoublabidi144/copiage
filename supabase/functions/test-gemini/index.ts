import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function probeKey(key: string): Promise<"ok" | "invalid" | "offline"> {
  try {
    const isBearer = key.startsWith("AQ.") || key.startsWith("ya29.");
    const url = isBearer
      ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`
      : `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(key)}`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (isBearer) headers["Authorization"] = `Bearer ${key}`;
    const r = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "ping" }] }],
        generationConfig: { maxOutputTokens: 1 },
      }),
    });
    if (r.ok) return "ok";
    if (r.status === 400 || r.status === 401 || r.status === 403) return "invalid";
    return "offline";
  } catch (e) {
    console.error("test-gemini probe failed:", e);
    return "offline";
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: adminRow } = await admin
      .from("admins").select("user_id").eq("user_id", userData.user.id).maybeSingle();
    if (!adminRow) {
      return new Response(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    let key: string | null = typeof body?.key === "string" ? body.key.trim() : null;
    if (!key) {
      const { data: settings } = await admin
        .from("ai_settings").select("gemini_api_key").eq("id", 1).maybeSingle();
      key = settings?.gemini_api_key ?? null;
    }
    if (!key) {
      return new Response(JSON.stringify({ status: "offline", reason: "no_key" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const status = await probeKey(key);
    await admin.from("ai_settings").update({ last_status: status, updated_at: new Date().toISOString() }).eq("id", 1);

    return new Response(JSON.stringify({ status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("test-gemini error:", e);
    return new Response(JSON.stringify({ status: "offline", error: "internal" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});