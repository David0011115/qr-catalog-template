// Капли 3D · translation check. Collects every Russian line the player can see (string and template literals in the game
// code, split on HTML tags; text and attributes in index.html) and lists the ones a language has no translation for.
//   cd kapli-3d-test/tools/i18n && npm i && node check.js        -> counts per language, exit code 1 if anything is missing
//   node check.js --tsv                                           -> also writes missing-<lang>.tsv (Russian<TAB>where) to translate
// A line counts as translated when the dictionary has it exactly, or a {1}/{2} pattern of the dictionary matches it.
const fs = require('fs'), path = require('path'), vm = require('vm');
const acorn = require('acorn'), walk = require('acorn-walk'), parse5 = require('parse5');
const ROOT = path.resolve(__dirname, '../..');
const CYR = /[А-Яа-яЁё]/;
const out = new Map();
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&mdash;/g, '—').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
function add(k, src) { k = ent(k).replace(/\s+/g, ' ').trim(); if (!k || !CYR.test(k)) return; if (!out.has(k)) out.set(k, src); }
const addStr = (s, src) => {
  s.split(/<[^>]*>/).forEach(p => add(p, src));
  // words inside tags the player also meets: tooltips, placeholders, what a screen reader says
  for (const m of s.matchAll(/\b(?:title|aria-label|placeholder|alt)="([^"]*)"/g)) add(m[1], src);
};
function js(code, file, off = 0) {
  let ast; try { ast = acorn.parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, locations: true, allowHashBang: true, preserveParens: true }); } catch (e) { console.error('parse error', file, e.message); process.exitCode = 2; return; }
  walk.full(ast, n => { if (n.type === 'BinaryExpression' && n.operator === '+') [n.left, n.right].forEach(c => { if (c.type === 'BinaryExpression' && c.operator === '+') c._inner = 1; }); });   // children are visited first: mark the inner parts of a + chain
  walk.full(ast, n => {
    const src = file + ':' + (n.loc ? n.loc.start.line + off : 0);
    if (n.type === 'Literal' && typeof n.value === 'string' && CYR.test(n.value)) addStr(n.value, src);
    if (n.type === 'BinaryExpression' && n.operator === '+' && !n._inner) {   // 'a' + x + 'b' -> 'a{1}b'
      const parts = []; const fl = x => { if (x.type === 'BinaryExpression' && x.operator === '+') { x._inner = 1; fl(x.left); fl(x.right); } else parts.push(x); }; fl(n);
      if (parts.length > 1 && parts.some(p => p.type === 'Literal' && typeof p.value === 'string' && CYR.test(p.value))) {
        let s = '', k = 0; for (const p of parts) { if (p.type === 'Literal' && typeof p.value !== 'object') s += p.value; else if (p.type === 'TemplateLiteral' && !p.expressions.length) s += p.quasis[0].value.cooked; else s += '{' + (++k) + '}'; }
        if (k) addStr(s, src); } }
    if (n.type === 'TemplateLiteral') { let s = ''; n.quasis.forEach((q, i) => { s += q.value.cooked ?? q.value.raw; if (i < n.expressions.length) s += '{' + (i + 1) + '}'; }); if (CYR.test(s)) addStr(s, src); }
  });
}
const loader = fs.readFileSync(path.join(ROOT, 'js/loader.js'), 'utf8');
const files = ['js/app.js', 'js/loader.js', 'js/errlog.js', 'js/emotes.js', ...loader.match(/FILES\s*=\s*\[([^\]]*)\]/)[1].match(/'[^']+'/g).map(x => 'js/game/' + x.slice(1, -1)).filter(f => !f.includes('14-tpanel'))];   // the moderation panel stays Russian
for (const f of files) if (fs.existsSync(path.join(ROOT, f))) js(fs.readFileSync(path.join(ROOT, f), 'utf8'), f);
function html(file) {
  const doc = parse5.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'), { sourceCodeLocationInfo: true });
  const rec = n => {
    if (n.nodeName === '#text') return add(n.value, file + ':' + (n.sourceCodeLocation?.startLine || 0));
    if (n.nodeName === 'script') { const t = (n.childNodes || []).map(c => c.value).join(''); if (t.trim()) js(t, file, (n.sourceCodeLocation?.startLine || 1) - 1); return; }
    if (n.nodeName === 'style') return;
    if ((n.attrs || []).some(a => a.name === 'translate' && a.value === 'no')) return;
    (n.attrs || []).forEach(a => { if (['placeholder', 'title', 'aria-label', 'alt', 'content', 'value'].includes(a.name) && CYR.test(a.value)) add(a.value, file + ':' + (n.sourceCodeLocation?.startLine || 0)); });
    if (n.content) rec(n.content); (n.childNodes || []).forEach(rec);
  }; rec(doc);
}
// the game and the pages players open from it (the moderation panel stays Russian)
for (const f of ['index.html', 'appeal.html', 'rules.html', 'privacy.html']) html(f);
js(fs.readFileSync(path.join(ROOT, 'js/place.js'), 'utf8'), 'js/place.js');
if (fs.existsSync(path.join(ROOT, 'js/appeals.js'))) js(fs.readFileSync(path.join(ROOT, 'js/appeals.js'), 'utf8'), 'js/appeals.js');

// lines the server writes (Court Arbiter messages, sanction reasons): tools/i18n/server-lines.json
for (const l of JSON.parse(fs.readFileSync(path.join(__dirname, 'server-lines.json'), 'utf8')).lines) add(l, 'server-lines.json');

// languages: every js/i18n/<code>.js
const esc = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = v => String(v).replace(/\s+/g, ' ').trim();
const langs = fs.readdirSync(path.join(ROOT, 'js/i18n')).filter(f => /^[a-z]{2,3}\.js$/.test(f)).map(f => f.slice(0, -3));
// lines that stay as they are in every language: the brand, promo codes players type, language names, word stems the nickname filter looks for
const KEEP = new Set(['Капли 3D', 'КАПЛИ 3D', 'Капли 3D 2.0', 'Капли 3D {1}{2} · {3} · {4}×{5} {6}', 'Русский', 'ДРУЗЬЯ', 'ДУО26', 'HELP3D26', 'ых', 'их', 'админ', 'модератор', 'саппорт', 'система', 'разработчик', 'официальн', 'хугин']);
const tsv = process.argv.includes('--tsv');
let missingAll = 0;
console.log(`lines in the game: ${out.size}`);
for (const lang of langs) {
  // the same lookup the game runs (js/i18n.js): exact lines, {1} patterns, lines glued from known pieces
  const ctx = { navigator: { language: lang }, localStorage: { getItem: () => lang, setItem() {} }, document: { documentElement: { getAttribute() {} }, write() {}, addEventListener() {} } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/i18n', lang + '.js'), 'utf8'), ctx);
  const ex = new Set(Object.keys(ctx.KAPLI_DICT[lang] || {}).map(norm));
  const miss = [...out].filter(([k]) => !KEEP.has(k) && !k.includes('="') && !ex.has(k) && ctx.kapliLook(k) == null);
  missingAll += miss.length;
  console.log(`${lang}: ${miss.length ? miss.length + ' without a translation' : 'everything translated'}`);
  miss.slice(0, tsv ? 0 : 15).forEach(([k, src]) => console.log(`   ${src}  ${k.length > 90 ? k.slice(0, 90) + '…' : k}`));
  if (tsv && miss.length) { fs.writeFileSync(path.join(__dirname, `missing-${lang}.tsv`), miss.map(([k, src]) => `${k.replace(/\t/g, ' ').replace(/\n/g, '\\n')}\t${src}`).join('\n') + '\n'); console.log(`   -> tools/i18n/missing-${lang}.tsv`); }
}
if (missingAll) process.exitCode = 1;
