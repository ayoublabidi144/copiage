const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-token',
};

async function createAdminToken(password: string) {
  const data = new TextEncoder().encode(`admin-session-v1:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getExpectedPassword() {
  return Deno.env.get('ADMIN_PASSWORD') ?? Deno.env.get('ADMIN_ACCESS_PASSWORD') ?? '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  try {
    const { password } = await req.json().catch(() => ({ password: '' }));
    const expected = getExpectedPassword();
    if (!expected) {
      return new Response(JSON.stringify({ ok: false, error: 'not_configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const ok = typeof password === 'string' && password.length > 0 && password === expected;
    const token = ok ? await createAdminToken(expected) : undefined;
    return new Response(JSON.stringify({ ok, token }), {
      status: ok ? 200 : 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});