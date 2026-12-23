// Kapli-3D TEST: the Supabase Edge Function «mod-push». Sends «there is a new case» to the phones of the staff.
// Two callers: the database (triggers of 046, header x-kapli-secret) and the panel (the sign-in of a member of staff).
// The notification is empty: nothing about players goes through the push services. Keys are made here once and kept in kapli_push_config.
const ENV = (n) => Deno.env.get(n) || '';
const SITE = 'https://david0011115.github.io';
const CORS = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function rest(path, init = {}) {   // the database as the service
  const k = ENV('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(`${ENV('SUPABASE_URL')}/rest/v1/${path}`, { ...init, headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`database ${r.status}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const config = async () => (await rest('kapli_push_config?id=eq.1&select=*'))[0];

const b64 = (v) => btoa(String.fromCharCode(...new Uint8Array(v))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = (s) => new TextEncoder().encode(s);
async function withKeys() {
  let c = await config();
  if (!c.public_key) {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const body = JSON.stringify({ public_key: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), private_key: await crypto.subtle.exportKey('jwk', pair.privateKey) });
    await rest('kapli_push_config?id=eq.1&public_key=is.null', { method: 'PATCH', body });   // two first calls at once: one pair wins
    c = await config();
  }
  return c;
}

async function send(endpoints) {
  if (!endpoints.length) return { sent: 0, failed: 0 };
  const c = await withKeys(), key = await crypto.subtle.importKey('jwk', c.private_key, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const tokens = {};
  const auth = async (aud) => {
    if (!tokens[aud]) {
      const head = b64(text(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(text(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE })));
      tokens[aud] = head + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text(head)));
    }
    return `vapid t=${tokens[aud]}, k=${c.public_key}`;
  };
  let sent = 0, failed = 0;
  await Promise.all(endpoints.map(async (e) => {
    try {
      const r = await fetch(e, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Topic: 'kapli-case', Authorization: await auth(new URL(e).origin) } });
      await r.body?.cancel();
      if (r.ok) { sent++; return; }
      failed++;
      if (r.status === 404 || r.status === 410) await rest(`kapli_push_devices?endpoint=eq.${encodeURIComponent(e)}`, { method: 'DELETE' });   // the phone has switched it off
    } catch (_) { failed++; }
  }));
  return { sent, failed };
}
const targets = async (audience, user = null) => (await rest('rpc/kapli_push_targets', { method: 'POST', body: JSON.stringify({ p_audience: audience, p_user_id: user }) })).map((x) => x.endpoint);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const body = await req.json().catch(() => ({})), secret = req.headers.get('x-kapli-secret');
    if (secret) {
      const c = await config();
      if (secret !== c.secret) return json({ error: 'forbidden' }, 403);
      if (body.audience === 'admin') return json(await send(await targets('admin')));
      // a wave of complaints is one notification: not more often than once in 30 seconds
      const turn = await rest(`kapli_push_config?id=eq.1&last_staff_at=lt.${encodeURIComponent(new Date(Date.now() - 30000).toISOString())}`, { method: 'PATCH', body: JSON.stringify({ last_staff_at: new Date().toISOString() }) });
      return json(turn.length ? await send(await targets('staff')) : { sent: 0, failed: 0, skipped: true });
    }
    const as = { apikey: ENV('SUPABASE_ANON_KEY'), Authorization: req.headers.get('authorization') || '', 'Content-Type': 'application/json' };
    const [role, user] = await Promise.all([fetch(`${ENV('SUPABASE_URL')}/rest/v1/rpc/kapli_mod_my_role`, { method: 'POST', headers: as, body: '{}' }), fetch(`${ENV('SUPABASE_URL')}/auth/v1/user`, { headers: as })]);
    if (!role.ok || !user.ok || !['admin', 'moderator'].includes(await role.json())) return json({ error: 'staff_only' }, 403);
    if (body.action === 'key') return json({ key: (await withKeys()).public_key });
    if (body.action === 'test') return json(await send(await targets('staff', (await user.json()).id)));
    return json({ error: 'action' }, 400);
  } catch (e) { console.error(String(e)); return json({ error: 'server' }, 500); }
});
