// The calm (beige) menu theme: builds css/light.css from the dark stylesheets (css/01…06) plus hand fixes (light-fix.css here).
//   node build.js          write css/light.css
//   node build.js --check  exit 1 if css/light.css is out of date
//   CSS_DIR=<folder> node build.js   the same for another copy of the game (a release: the css of kapli-3d)
// The file repeats every colour-bearing declaration in the original order, so the cascade stays the same as in the dark theme.
// The game switches the whole file on and off (js/game/08f-theme.js); it is off in battle.
const fs = require('fs'), path = require('path'), postcss = require('postcss');
const ROOT = path.resolve(process.env.CSS_DIR || path.join(__dirname, '../../css')), OUT = path.join(ROOT, 'light.css');
const SRC = ['01-base.css', '02-leagues.css', '03-chat.css', '04-features.css', '05-chat-2.css', '06-fit.css'];
// parts that keep their dark look in the light menu: the logo splash, full-screen previews of dark scenes, player cards
const KEEP = /\.splash|\.sp-|#sp[A-Z]|\.theme-full|\.theme-demo|#apv|\.apv|\.lang-pick|#langPick|\.pcard|\.pc-(?!modal|x)/;

const parse = c => {
  c = c.toLowerCase();
  if (c === 'white') return [255, 255, 255, 1]; if (c === 'black') return [0, 0, 0, 1];
  if (c[0] === '#') {
    let h = c.slice(1); if (h.length < 5) h = [...h].map(x => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(h.length > 6 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  const n = c.match(/-?[\d.]+%?/g); if (!n || n.length < 3 || /var|calc/.test(c)) return null;
  const v = n.map(x => x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)), a = v[3] ?? 1;
  if (c.startsWith('rgb')) return [v[0], v[1], v[2], a];
  const [h, s, l] = v, k = i => (i + h / 30) % 12, m = s * Math.min(l, 1 - l), f = i => 255 * (l - m * Math.max(-1, Math.min(k(i) - 3, 9 - k(i), 1)));
  return [f(0), f(8), f(4), a];
};
const hsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [250, 0, l];
  const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, Math.min(1, d / (1 - Math.abs(2 * l - 1) || 1)), l];
};
const out = (h, s, l, a) => { const x = `${Math.round(h)},${Math.round(s * 100)}%,${+(l * 100).toFixed(1)}%`; return a >= .995 ? `hsl(${x})` : `hsla(${x},${+a.toFixed(3)})`; };
const map = (c, kind) => {
  const p = parse(c); if (!p) return c;
  const a = p[3], [h, s, l] = hsl(p), chroma = s * (1 - Math.abs(2 * l - 1));
  if (kind === 'shadow') return l < .25 ? out(252, .5, .45, a * .3) : s > .5 && l > .35 ? out(h, Math.min(s, .9), Math.min(l, .6), a * .5) : out(252, .5, .6, a * .35);
  if (kind === 'text') {
    if (l > .75 || s < .35) return l < .3 ? c : out(250, .42, l > .85 ? .17 : .36, l < .75 ? Math.max(a, .85) : a);
    return l > .35 ? out(h, Math.min(1, s), h > 35 && h < 200 ? .27 : .42, a) : c;
  }
  if (kind === 'border') return l > .85 ? out(252, .6, .6, a * .7) : l < .3 ? out(252, .5, .82, a) : out(h, s, Math.min(l, .6), a);
  if (l > .85 && a < .5) return out(252, .7, .55, a * .8);                               // white veil on dark -> violet veil on white
  if (l < .42 && chroma < .62) return out(h, Math.min(s, .75), 1 - l * .24 - (s > .2 ? .012 : 0), a);   // dark panel -> white panel
  return c;
};
const COL = /url\([^)]*\)|#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)|\b(?:white|black)\b/gi;
const PROP = /^(color|fill|stroke|background.*|-webkit-background-clip|-webkit-text-fill-color|border(?!.*(radius|collapse|spacing|image)).*|outline(?!-offset).*|box-shadow|text-shadow|filter|(-webkit-)?backdrop-filter|caret-color|accent-color|scrollbar-color|text-decoration(-color)?|color-scheme)$/;
const kindOf = p => /shadow|filter/.test(p) ? 'shadow' : /^(color|fill|-webkit-text-fill|caret|text-dec)/.test(p) ? 'text' : /^(border|outline|stroke)/.test(p) ? 'border' : 'bg';
const bright = r => r.nodes.some(d => d.type === 'decl' && /^background/.test(d.prop) &&
  (/var\(--(gold|food|prey|me|threat|boss)\)/.test(d.value) && !/color-mix/.test(d.value) || (d.value.match(COL) || []).some(c => { const p = parse(c); if (!p) return false; const [, s, l] = hsl(p); return s > .55 && l > .4 && l < .9 && p[3] > .75; })));
const PALETTE = /var\(--(bg|panel|row|fg|muted|me|prey|threat|gold|food|boss|line)\b/;
const FILL = { gold: '#ffd23f', food: '#2fd6f2', prey: '#3fe39a' };   // as fills these stay neon; as text the variables are dark

function walk(node) {
  for (const n of [...node.nodes]) {
    if (n.type === 'comment') { n.remove(); continue; }
    if (n.type === 'atrule') {
      if (/font-face|import|charset|property/.test(n.name)) { n.remove(); continue; }
      if (/keyframes$/.test(n.name)) {
        if (!COL.test(n.toString().replace(/url\([^)]*\)/g, ''))) { COL.lastIndex = 0; n.remove(); continue; } COL.lastIndex = 0;
        n.walkDecls(d => { if (PROP.test(d.prop)) d.value = d.value.replace(COL, m => /^url/i.test(m) ? m : map(m, kindOf(d.prop))); }); continue;
      }
      if (n.nodes) { walk(n); if (!n.nodes.length) n.remove(); }
      continue;
    }
    if (n.type !== 'rule') continue;
    if (n.selectors.every(s => KEEP.test(s))) { n.remove(); continue; }
    if (n.selectors.some(s => KEEP.test(s))) n.selectors = n.selectors.filter(s => !KEEP.test(s));
    const br = bright(n);
    for (const d of [...n.nodes]) {
      if (d.type !== 'decl') { d.remove(); continue; }
      const isVar = d.prop.startsWith('--');
      if (isVar ? !(d.value.match(COL) || []).length || /(^--ic$|c\d?$)/.test(d.prop) : !PROP.test(d.prop)) { d.remove(); continue; }
      const k = isVar ? 'bg' : kindOf(d.prop);
      if (k === 'text' && br) continue;                                                   // a label on a bright button keeps its colour
      if (/^background/.test(d.prop)) d.value = d.value.replace(/var\(--(gold|food|prey)\)/g, (m, v) => FILL[v]);
      // text in the colour of a league, rarity, mode…: the variable is set by the code, so it is darkened here
      if (d.prop === 'color' && /^var\(--[\w-]+/.test(d.value) && !PALETTE.test(d.value)) d.value = `color-mix(in srgb, ${d.value} 50%, #2e1f12)`;
      if (d.prop === 'color' && !PALETTE.test(d.value)) d.value = d.value.replace(/(color-mix\(in srgb, var\(--[\w-]+\)) [5-9]\d%/, '$1 42%');
      d.value = d.value.replace(COL, m => /^url/i.test(m) ? m : map(m, k));
    }
    if (!n.nodes.length) n.remove();
  }
}
let css = '/* Generated by tools/theme/build.js: do not edit. Hand fixes: tools/theme/light-fix.css */\n';
for (const f of SRC) {
  const root = postcss.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); walk(root);
  css += `/* ${f} */\n` + root.toString({ stringify: (n, b) => new (require('postcss/lib/stringifier'))(b).stringify(n) }).replace(/\n\s*/g, '\n').replace(/\n+/g, '\n').trim() + '\n';
}
// DARK_VARS: in the hand fixes this word stands for all colour variables of the dark theme (for parts that stay dark)
const dark = {}; for (const f of SRC) postcss.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).walkRules(':root', r => { if (r.parent.type === 'root') r.walkDecls(/^--/, d => { if ((d.value.match(COL) || []).length || /var\(--(gold|food|me|prey)/.test(d.value)) dark[d.prop] = d.value; }); });
css += '/* light-fix.css */\n' + fs.readFileSync(path.join(__dirname, 'light-fix.css'), 'utf8').replace('DARK_VARS;', () => Object.entries(dark).map(([k, v]) => `${k}:${v};`).join('')).trim() + '\n';
// WARM: the last pass turns the violet-white result into the beige palette of the calm theme. Colours that carry a meaning (rarity, league, mode) keep their hue.
const MEANING = /\.r-|rar|league|lg-|\.lv|tier|medal|\.mcard|\.ic\b|hb-timer|prev|swatch|emo/i;
const hueIn = (h, a, b) => h >= a && h <= b;
const warm = (c, kind, sel) => {
  const p = parse(c); if (!p) return c; const [h, s, l] = hsl(p), a = p[3], chroma = s * (1 - Math.abs(2 * l - 1)), violet = hueIn(h, 215, 290) || chroma < .01, pink = hueIn(h, 291, 345);
  if (kind === 'text') return l < .5 && violet && s > .02 && s < .7 ? out(28, .3, l * .87, a) : l < .4 && hueIn(h, 175, 215) ? out(174, .4, .25, a) : c;
  if (kind === 'shadow') return violet && l < .9 ? out(30, .45, .34, a) : (pink || hueIn(h, 175, 215)) && s > .4 ? out(26, .5, .5, a * .5) : c;
  if (kind === 'border') return violet && l > .35 && l < .95 ? out(36, .38, Math.max(l, .6), a) : pink && s > .4 && !MEANING.test(sel) ? out(16, .45, .58, a) : hueIn(h, 175, 215) && s > .4 && !MEANING.test(sel) ? out(174, .28, .5, a) : c;
  if (l > .82 && chroma < .2) return pink ? out(20, .75, .92, a) : violet || hueIn(h, 175, 215) ? (a < .5 && l > .98 ? c : out(38, .6, l * .965, a)) : c;
  if (MEANING.test(sel)) return c;
  if (violet && (a <= .5 || chroma < .45) && l > .4) return out(34, .42, a <= .5 ? .5 : l, a);
  if (a <= .5) return pink ? out(18, .55, .55, a) : c;
  if (s > .55 && l > .4 && l < .85) return pink ? out(14, .42, .5, a) : violet ? out(30, .48, .43, a) : hueIn(h, 175, 215) ? out(174, .34, .46, a) : out(h, s * .8, l, a);
  return c;
};
const done = postcss.parse(css);
done.walkDecls(d => {
  const sel = d.parent.selector || ''; if (sel && (KEEP.test(sel) || /#startBtn$/.test(sel))) return; // «Играть» keeps its exact colours from light-fix.css
  const isVar = d.prop.startsWith('--'); if (isVar ? d.prop === '--ic' : !PROP.test(d.prop)) return;
  const k = isVar ? (/^--(bg|panel|row|solid)$/.test(d.prop) ? 'bg' : d.prop === '--line' ? 'border' : /neon|shadow/.test(d.prop) ? 'shadow' : 'text') : kindOf(d.prop);
  d.value = d.value.replace(COL, m => /^url/i.test(m) ? m : warm(m, k, sel));
});
css = done.toString();
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== css) { console.log('css/light.css is out of date: run node build.js'); process.exit(1); }
  console.log('css/light.css is up to date');
} else { fs.writeFileSync(OUT, css); console.log(`css/light.css: ${(css.length / 1024).toFixed(0)} KB`); }
