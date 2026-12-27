// How the game lives on the places where it is published: launches, views, the mark, the version there. For «Площадки» in HUGIN ID (kapli-admin/places.js).
//   node places-facts.mjs <the previous places.json or nothing> <where to write>
// GitHub runs it by itself (.github/workflows/kapli-places.yml) and keeps the answer in places.json of the branch kapli-checks. Only GET of what the place shows to everybody:
// no key, no sign-in, the game is not started, so it adds no launches. The file is open: no names of players and no words of their reviews.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const [was, out] = process.argv.slice(2), T = process.env.PLACES_TEST, get = async (u, kind) => { for (let i = 0; ; i++) try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { accept: kind === 'json' ? 'application/json' : '*/*' } }); if (!r.ok) throw new Error('ответ ' + r.status); return await r[kind](); } catch (e) { if (i > 3) throw e; await new Promise(q => setTimeout(q, T ? 1 : 3000)); } };
// the day by the clock of the owner; days: [launches, views] in all by the end of that day, the last look of the day wins
const day = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), num = v => Number.isFinite(+v) && v !== null ? +v : null;
const LIST = [{ id: 'playdev', api: (T || 'https://playdev.ru') + '/api/games/kapli-3d', app: (T || 'https://kapli-3d.games.playdev.ru') + '/js/app.js' }];
let old = {}; try { if (was && existsSync(was)) old = JSON.parse(readFileSync(was, 'utf8')) || {}; } catch (e) {}
const res = { at: new Date().toISOString(), places: { ...(old.places || {}) } }; let bad = 0;
for (const p of LIST) {
  const o = res.places[p.id] || {}, days = { ...(o.days || {}) };
  try {
    const g = (await get(p.api, 'json')).game, plays = num(g.plays_count), views = num(g.views_count); if (plays === null || views === null) throw new Error('нет чисел в ответе');
    days[day] = [plays, views]; for (const k of Object.keys(days).sort().slice(0, -400)) delete days[k];
    res.places[p.id] = { at: res.at, live: g.status === 'approved' && g.is_playable !== false, plays, views, downs: num(g.downloads_count), mark: num(g.rating_count) ? num(g.rating_avg) : null, revs: num(g.reviews_count), ver: o.ver || null, days };
  } catch (e) { bad++; console.log(`${p.id}: числа не получены (${e.message}), остаются прежние`); }
  try { const v = /APP_LABEL = '([\d.]+)'/.exec(await get(p.app, 'text')); if (v && res.places[p.id]) res.places[p.id].ver = v[1]; } catch (e) { console.log(`${p.id}: версия не получена (${e.message})`); }
}
if (bad === LIST.length) process.exit(1); // nothing new: the previous answer stays with its own time
writeFileSync(out, JSON.stringify(res, null, 1) + '\n'); console.log(LIST.map(p => { const q = res.places[p.id]; return q ? `${p.id}: запусков ${q.plays}, просмотров ${q.views}, версия ${q.ver}` : ''; }).join('\n'));
