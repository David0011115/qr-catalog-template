// Kapli-3D TEST: the Supabase Edge Function «kapli-recover». Sets the new password after the administrator has approved the request (sql/051).
// The caller is not signed in and shows only the key of the request; the base decides whether that key may set a password.
const ENV = (n) => Deno.env.get(n) || '';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function api(path, method, body) {   // the base as the service
  const k = ENV('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(`${ENV('SUPABASE_URL')}${path}`, { method, headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch (_) { /* not json */ }
  if (!r.ok) throw Object.assign(new Error(`server ${r.status}`), { status: r.status, code: d && (d.error_code || d.code) });
  return d;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const { key, password } = await req.json().catch(() => ({}));
  if (typeof key !== 'string' || !/^[0-9a-f]{64}$/.test(key)) return json({ error: 'closed' });
  if (typeof password !== 'string' || password.length < 6 || password.length > 72) return json({ error: 'weak' });
  try {
    const uid = await api('/rest/v1/rpc/kapli_recover_take', 'POST', { p_key: key });
    if (!uid) return json({ error: 'closed' });
    try { await api(`/auth/v1/admin/users/${uid}`, 'PUT', { password }); }
    catch (e) { if (e.code === 'weak_password' || e.status === 422) return json({ error: 'weak' }); throw e; }
    await api('/rest/v1/rpc/kapli_recover_done', 'POST', { p_key: key });
    return json({ ok: true });
  } catch (e) { console.error(String(e && e.message)); return json({ error: 'server' }, 500); }
});
