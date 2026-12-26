// «Задачи» in HUGIN ID (kapli-admin/work.js): checks the list and puts it into work.json of the branch kapli-checks, the same place where the checks write their results.
// node work.mjs <list.json> [--send]. The file: {list: [{t, d, s: 'now' | 'you' | 'done', to}], path: {t, n, bad}}, times and limits are added here.
// The limits come from the side panel of this chat (/tmp/hugin-panel-limits.json: [{kind, pct, at}]); no fresh file, no numbers: they are never made up.
// The repository is open: only short texts, no names, mail, keys or addresses. Without --send it only shows what would go.
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [file, send] = process.argv.slice(2), src = JSON.parse(readFileSync(file, 'utf8')), stop = t => { console.error(t); process.exit(1); };
const cut = (v, n) => String(v ?? '').trim().slice(0, n), out = { at: new Date().toISOString(), list: [] };
for (const x of src.list || []) { if (!['now', 'you', 'done'].includes(x.s) || !x.t) stop('Неверная строка: ' + JSON.stringify(x)); if (x.to && !/^[a-z]+\.html(#[\w-]+)?$/.test(x.to)) stop('Адрес только внутри приложения: ' + x.to); out.list.push({ t: cut(x.t, 60), ...(x.d ? { d: cut(x.d, 80) } : {}), s: x.s, ...(x.to ? { to: x.to } : {}) }); }
if (!out.list.length) stop('Пустой список');
if (src.path) out.path = { t: cut(src.path.t, 12), n: Math.max(0, Math.min(4, +src.path.n || 0)), ...(src.path.bad ? { bad: true } : {}) };
try { const f = process.env.LIMITS || '/tmp/hugin-panel-limits.json', q = JSON.parse(readFileSync(f, 'utf8')), at = statSync(f).mtime, one = k => { const l = q.find(x => x.kind === k); return l && Number.isFinite(l.pct) ? { p: Math.round(l.pct), ...(l.at ? { r: new Date(l.at).toISOString() } : {}) } : null; }; const h = one('five_hour'), w = one('seven_day'); if (Date.now() - at < 6 * 36e5 && (h || w)) out.lim = { at: at.toISOString(), h, w }; } catch (e) {}
const text = JSON.stringify(out, null, 1); if (/eyJ[\w-]{10,}|sb_secret_|gh[pousr]_|https?:|[\w.]+@[\w.]+\.\w+/.test(text)) stop('В списке ключ, почта или адрес, не отправляю');
if (send !== '--send') { console.log(text); process.exit(0); }
// a plain commit on top of the branch, without a checkout and never forced: the checks write there too, so a lost race is tried again
const git = (a, o = {}) => execFileSync('git', a, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...o }).trim();
for (let n = 1; ; n++) {
  git(['fetch', '-q', 'origin', 'kapli-checks']); const top = git(['rev-parse', 'FETCH_HEAD']), blob = git(['hash-object', '-w', '--stdin'], { input: text });
  const tree = git(['ls-tree', '--full-tree', top]).split('\n').filter(l => l && !l.endsWith('\twork.json')).concat(`100644 blob ${blob}\twork.json`).join('\n') + '\n';
  const c = git(['commit-tree', git(['mktree'], { input: tree }), '-p', top, '-m', 'work.json', '-m', git(['log', '-1', '--format=%(trailers)'])]);
  try { git(['push', '-q', 'origin', `${c}:refs/heads/kapli-checks`]); break; } catch (e) { if (n > 2) stop('Не отправилось: ' + e.stderr); }
}
console.log('Отправлено, строк: ' + out.list.length + (out.lim ? ', лимиты есть' : ', лимитов нет'));
