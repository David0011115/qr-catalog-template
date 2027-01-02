// The moderation panel for the live players is a copy of the test panel: what is checked in the test goes over with this file, by itself nothing does.
//   node panel-main.mjs          copy the code now in kapli-admin-test/ to kapli-admin-main/ and raise the number of the copy
//   PANEL_FROM=<folder> node panel-main.mjs   the same from an older state of the test panel (git archive), when a part of it must stay in the test
//   node panel-main.mjs --check  say whether the copy is whole (gates.mjs); an older copy is no mistake: it waits for its release
// Its own files, never copied: js/base.js (which base), manifest.json, the icons. index.html is copied with other words.
import { readFileSync as rd, writeFileSync as wr, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), A = process.env.PANEL_FROM || path.join(ROOT, 'kapli-admin-test'), B = path.join(ROOT, 'kapli-admin-main');
const SAME = ['js/admin.js', 'js/texts.js', 'css/admin.css', 'css/light.css', 'raven-dark.svg', 'raven-calm.svg', 'supabase.js', 'LICENSE.txt'];
const WORDS = [['<html lang="ru">', '<html lang="ru" class="prod">'], ['<title>Модерация · Тест</title>', '<title>Модерация · Капли 3D</title>'], ['<h1>Модерация, тест</h1>', '<h1>Модерация</h1><span class="test prod">Живые игроки</span>'],
  ['Почта и пароль из тестовой игры. К живым игрокам эта панель не относится.', 'Почта и пароль от вашего аккаунта в «Каплях 3D». Решения отсюда сразу видят игроки.']];
const swap = (t, l) => l.reduce((s, [a, b]) => { if (s.split(a).length !== 2) throw new Error('index.html changed, not found once: ' + a); return s.replace(a, b); }, t);
const html = () => swap(rd(path.join(A, 'index.html'), 'utf8'), WORDS), num = () => { try { return +/kapliadminmain-v(\d+)/.exec(rd(path.join(B, 'sw.js'), 'utf8'))[1]; } catch (e) { return 0; } };
const sw = n => rd(path.join(A, 'sw.js'), 'utf8').replace(/kapliadmintest-v\d+/, 'kapliadminmain-v' + n).replace('"kapliadmintest-"', '"kapliadminmain-"');
const sum = () => createHash('sha256').update([...SAME, 'index.html', 'js/base.js', 'manifest.json'].filter(f => existsSync(path.join(B, f))).map(f => rd(path.join(B, f))).join('\0')).digest('hex').slice(0, 16);
export function check() {
  const bad = [], base = rd(path.join(B, 'js/base.js'), 'utf8'), idx = rd(path.join(B, 'index.html'), 'utf8'), s = rd(path.join(B, 'sw.js'), 'utf8');
  if (!/live: true/.test(base) || !base.includes('kprkslsptcnxajdllwje') || base.includes('kccwtpveezsrgwfnflhf')) bad.push('в js/base.js не основная база');
  if (/kccwtpveezsrgwfnflhf/.test(rd(path.join(B, 'js/admin.js'), 'utf8'))) bad.push('в коде панели адрес тестовой базы');
  if (!idx.includes('class="prod"') || /Модерация, тест/.test(idx)) bad.push('в index.html слова тестовой панели');
  for (const u of JSON.parse(s.match(/const CORE = (\[[^\]]*\])/)[1])) if (u !== './' && !existsSync(path.join(B, u))) bad.push('нет файла ' + u);
  if (!s.includes('sum ' + sum())) bad.push('файлы правили руками: собери панель заново, node panel-main.mjs');
  return bad;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--check') { const b = check(); console.log(b.length ? b.join('\n') : 'panel for the live players: whole'); process.exit(b.length ? 1 : 0); }
  const was = existsSync(path.join(B, 'sw.js')) ? rd(path.join(B, 'sw.js'), 'utf8') : '';
  for (const d of ['js', 'css']) mkdirSync(path.join(B, d), { recursive: true });
  for (const f of SAME) wr(path.join(B, f), rd(path.join(A, f)));
  wr(path.join(B, 'index.html'), html()); const h = sum(), same = was.includes('sum ' + h), n = same ? num() : num() + 1;
  wr(path.join(B, 'sw.js'), sw(n).trimEnd() + `\n// sum ${h}\n`); console.log(same ? `no changes, still ${n}` : `kapli-admin-main: ${n}`);
}
