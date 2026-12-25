/* Капли 3D · languages. The game is written in Russian; another language is a dictionary keyed by the Russian text
   (js/i18n/<lang>.js fills KAPLI_DICT[lang]). A missing line simply stays in Russian, so the game can be translated part by part.
   - T('Текст {n}', { n: 5 }) in code: the translated text with its values put in;
   - plain text in the page (HTML and what the code writes into it) is swapped by the page translator below when it matches a line exactly;
   - anything inside translate="no" (chat, nicknames, language names) is never touched.
   The choice lives in localStorage («kapli3d-lang»): it is needed before the save and the game load. */
(function () {
  var KEY = 'kapli3d-lang';
  // every language the game ships; a new one is a line here, its words for the first-launch screen and a js/i18n/<code>.js dictionary
  var LANGS = window.KAPLI_LANGS = {
    ru: { name: 'Русский', t: 'Язык игры', s: 'Выбери язык', note: 'Язык можно сменить в Настройках', phone: 'язык телефона', loc: 'ru-RU' },
    en: { name: 'English', t: 'Game language', s: 'Choose your language', note: 'You can change it later in Settings', phone: 'your phone’s language', loc: 'en-US', q: '""' },
  };
  var dev = ((navigator.languages && navigator.languages[0]) || navigator.language || 'ru').toLowerCase();
  // the phone's language suggests the first choice; Russian for the languages where players usually read it, English when the game has no such language
  var code = dev.split(/[-_]/)[0];
  var guess = LANGS[code] ? code : /^(be|kk|ky|uk|uz|tg|hy|az|tk|mo)$/.test(code) ? 'ru' : 'en';
  var stored = null; try { stored = localStorage.getItem(KEY); } catch (e) {}
  var L = LANGS[stored] ? stored : guess;
  window.KAPLI_LANG = L;
  window.KAPLI_LOCALE = LANGS[L].loc;   // numbers and dates: «7 000» / «7,000», «14 декабря» / «December 14»
  document.documentElement.lang = L;
  var DICT = window.KAPLI_DICT = window.KAPLI_DICT || {};
  if (L !== 'ru') document.write('<script src="js/i18n/' + L + '.js"><\/script>');   // loads before the game (the page is still being read)

  // ---- lookup: exact lines first, then lines with {1}, {2}… (numbers, names) matched as patterns; a Russian value inside is translated too ----
  var norm = function (v) { return String(v).replace(/\s+/g, ' ').trim(); };
  var esc = function (v) { return v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var IX = null;
  var EDGE = /^[\s·•,:;—–-]+|[\s·•,:;—–-]+$/g;   // a line kept in code as « · забрать {1}» is also known as «забрать {1}»
  var EMO = null; try { EMO = new RegExp('^(?:\\p{Extended_Pictographic}|\\uFE0F|\\u200D)+\\s+', 'u'); } catch (e) {}   // a leading emoji and its space
  var index = function () {
    var d = DICT[L] || {}, ex = {}, bk = {}, wild = [];
    var add = function (nk, to, weak) {
      if (weak && ex[nk] != null) return;
      var parts = nk.split(/(\{\d+\})/); ex[nk] = to;
      if (parts.length < 2) return;
      // «{2}{3}» side by side (a value, then an optional tail added in code): the first takes it all
      var ids = [], re = '^' + parts.map(function (q, i) { if (/^\{\d+\}$/.test(q)) { ids.push(+q.slice(1, -1)); return parts[i + 1] === '' && /^\{\d+\}$/.test(parts[i + 2] || '') ? '([\\s\\S]*)' : '([\\s\\S]*?)'; } return esc(q); }).join('') + '$';
      var it = { re: new RegExp(re), ids: ids, to: to, w: nk.replace(/\{\d+\}/g, '').length }, h = parts[0], t = parts[parts.length - 1];
      var key = h.length >= 2 ? 'h' + h.slice(0, 2) : t.length >= 2 ? 't' + t.slice(-2) : null;
      if (key) (bk[key] = bk[key] || []).push(it); else wild.push(it);
    };
    for (var k in d) { var nk = norm(k); add(nk, d[k]); }
    for (k in d) { nk = norm(k); var sk = nk.replace(EDGE, ''); if (sk && sk !== nk && CYR.test(sk)) add(sk, String(d[k]).replace(EDGE, ''), true); }
    // «🌐 Язык» is also known as «Язык»: the drawers swap a leading emoji for a drawn icon, sometimes before the line is translated
    if (EMO) for (k in d) { nk = norm(k); sk = nk.replace(EMO, ''); if (sk !== nk && CYR.test(sk)) add(sk, String(d[k]).replace(EMO, ''), true); }
    var byW = function (a, b) { return b.w - a.w; };   // the most specific line (more fixed words) wins
    for (var q in bk) bk[q].sort(byW); wild.sort(byW);
    IX = { ex: ex, bk: bk, wild: wild };
  };
  var CYR = /[А-Яа-яЁё]/;
  // a line with {1}, {2}…
  // a number written the Russian way inside a line («1 500», «0,2») is written the player's way («1,500», «0.2»)
  var num = function (v) { if (L === 'ru') return v; var m = v.match(/^(\s*)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+,(?!\d{3}(?!\d))\d+)(\s*)$/); if (!m) return v;   // «1,000» (three digits after the comma) is already the English way, «0,2» is a Russian decimal
    var n = Number(m[2].replace(/[ \u00a0\u202f]/g, '').replace(',', '.')); if (!isFinite(n)) return v;
    try { return m[1] + n.toLocaleString(LANGS[L].loc, { maximumFractionDigits: 3 }) + m[3]; } catch (e) { return v; } };
  var RUNUM = /\d[ \u00a0\u202f]\d{3}(?!\d)/;
  var nums = function (v) { return L === 'ru' ? v : v.replace(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)/g, function (x) { return num(x); }); };   // «+1 000 ◆» around a line
  var pat = function (k, depth, loose) {
    var lists = [IX.bk['h' + k.slice(0, 2)], IX.bk['t' + k.slice(-2)], IX.wild];
    var it = null, m = null;   // the first hit of each sorted list; the one with more fixed words wins
    // a short pattern («{1} из {2}», «{1}ч») would also fit inside any sentence: it counts only when the Russian words it caught are known lines themselves
    var bal = function (v) { var d = 0; for (var c = 0; c < v.length; c++) { var ch = v.charAt(c); if (ch === '«') d++; else if (ch === '»' && --d < 0) return false; } return d === 0; };
    // a phrase a pattern caught must come out whole: Russian left in its translation can only be a nickname (one word, kept as it is)
    var whole = function (v) { var tv = look(v, depth + 1); if (tv == null) return false; var ws = tv.match(/[А-Яа-яЁё][А-Яа-яЁё-]*/g) || [];
      for (var w = 0; w < ws.length; w++) if (!KEEP[ws[w]]) return false; return true; };
    var fits = function (t, r) { for (var q0 = 1; q0 < r.length; q0++) if (!bal(r[q0])) return false;   // a value never runs across quotes: «{1}» catches one name
      if (!loose) for (var qs = 1; qs < r.length; qs++) if (/(^|\s)·(\s|$)/.test(r[qs])) return false;   // a pattern never swallows «перезарядка 25 с · действует 5 с»: such a line goes piece by piece first
      if (t.w >= 8) { for (var q1 = 1; q1 < r.length; q1++) { var v1 = r[q1].trim();   // a long pattern may hold a name, never an untranslated phrase («Волна {1}» over a whole sentence)
        if (depth < 3 && /\s/.test(v1) && CYR.test(v1) && !KEEP[norm(v1)] && !whole(v1)) return false; } return true; }
      for (var q = 1; q < r.length; q++) if (CYR.test(r[q]) && !(depth < 3 && whole(r[q]))) return false;
      return true; };
    for (var i = 0; i < lists.length; i++) { var l = lists[i]; if (!l) continue;
      for (var j = 0; j < l.length; j++) { if (it && l[j].w <= it.w) break; var r = k.match(l[j].re); if (r && fits(l[j], r)) { it = l[j]; m = r; break; } } }
    if (!it) return null;
    return it.to.replace(/\{(\d+)\}/g, function (x, n) { var v = m[it.ids.indexOf(+n) + 1]; if (v == null) return x; v = num(v); var tv = depth < 3 && CYR.test(v) && look(v, depth + 1); return tv ? v.match(/^\s*/)[0] + tv + v.match(/\s*$/)[0] : v; });   // « за сегодня» keeps its space
  };
  // a line glued from known pieces in code («🎁 » + line, sentence + sentence, «Рывок · Деление», «след «Звёздная пыль»»): translated piece by piece
  var Q = (LANGS[L] && LANGS[L].q) || '«»';
  var LEVELS = [/((?:[.!?…])\s+(?=[А-ЯЁA-Z«"0-9]))/, /((?:[.!?…])\s+(?=[А-ЯЁA-Z«"0-9])|\s+[·•—–]\s+|;\s+)/, /((?:[.!?…])\s+(?=[А-ЯЁA-Z«"0-9])|\s+[·•—–]\s+|;\s+|,\s+(?![^«»]*»)|:\s+(?![^«»]*»))/, /((?:[.!?…])\s+(?=[А-ЯЁA-Z«"0-9])|\s+[·•—–]\s+|;\s+|,\s+|:\s+|«[^«»]*»)/];   // «узор «…», стекло»: commas first, names in quotes stay whole
  var pieces = function (k, depth) {
    for (var lv = 0; lv < LEVELS.length; lv++) {
      var tk = k.split(LEVELS[lv]); if (tk.length < 2) continue;
      for (var z = 1; z < tk.length; z += 2) { var pm = tk[z].match(/^[.!?…]+/); if (pm) { tk[z - 1] += pm[0]; tk[z] = tk[z].slice(pm[0].length); } }   // the full stop stays with its sentence
      var out = '', got = 0, ok = true;
      for (var i = 0; i < tk.length && ok; i++) { var p = tk[i];
        if (i % 2) { var qm = p.match(/^«([^«»]*)»$/);   // separators; a name in quotes is translated inside
          if (qm) { var qt = look(qm[1], depth + 1); if (qt != null) { got++; out += Q.charAt(0) + qt + Q.charAt(1); } else out += p; } else out += p; continue; }
        if (!CYR.test(p)) { out += nums(p); continue; }
        var a = p.match(/^\s*/)[0], b = p.match(/\s*$/)[0], t = look(p, depth + 1);
        if (t != null) { got++; out += a + t + b; } else if (KEEP[norm(p)]) out += p; else ok = false; }   // a nickname among the pieces stays as it is
      if (ok && got) return out;
    }
    return null;
  };
  var look1 = function (k, depth) {
    if (KEEP[k]) return null;
    if (IX.ex[k] != null) return IX.ex[k];
    var t = pat(k, depth); if (t != null) return t;
    if (CYR.test(k) && !/[.!?…]$/.test(k)) { t = IX.ex[k + '.']; if (t == null) t = pat(k + '.', depth); if (t != null) return t.replace(/\.$/, ''); }   // a known sentence shown without its full stop
    var e = k.match(/^([^A-Za-zА-Яа-яЁё«"(]*)([\s\S]*?)([^A-Za-zА-Яа-яЁё»")!?.…]*)$/);   // «🎁 », «0/23 · », « ✓» around a known line
    var dot = k.match(/^(.*[^.!?…])([.!?…])$/);   // a known line with a full stop added in code
    if (dot && CYR.test(dot[1])) { t = look1(dot[1], depth); if (t != null) return t + (/[.!?…]$/.test(t) ? '' : dot[2]); }
    if (e && e[1] && e[3]) { t = look1(k.slice(e[1].length), depth); if (t != null) return nums(e[1]) + t; }   // «− боты дают −15%»: the number at the end belongs to the line
    if (e && (e[1] || e[3]) && CYR.test(e[2])) { t = look1(e[2], depth); if (t != null) return nums(e[1]) + t + nums(e[3]); }
    var rn = k.match(/^([\s\S]*[А-Яа-яЁё»)])(\s+(?:I{1,3}|IV|VI{0,3}|IX|X))$/);   // «Сезоны III», «Выживший II»: a name and its tier
    if (rn) { t = look1(rn[1], depth); if (t != null) return t + rn[2]; }
    var c0 = k.charAt(0), up = c0.toUpperCase(), lo = c0.toLowerCase();   // «эмоция» is known as «Эмоция»: the same line, the case of its first letter kept
    if (CYR.test(c0) && up !== lo) { var alt = (c0 === lo ? up : lo) + k.slice(1); t = IX.ex[alt]; if (t != null && t) return (c0 === lo ? t.charAt(0).toLowerCase() : t.charAt(0).toUpperCase()) + t.slice(1); }
    if (depth >= 3) return null;
    t = pieces(k, depth); if (t != null) return t;
    // «Заголовок: текст», «Название — обновлён: текст»: two known halves around one «:» or «—»
    var sp = /:\s+|\s+[—–]\s+|\s(?=«)/g, mm, n = 0;   // «50-я волна «Спины к спине» на сложности…»: a count, then what it counts
    while ((mm = sp.exec(k)) && n++ < 6) {
      var lh = look(k.slice(0, mm.index), depth + 1); if (lh == null) continue;
      var rh = look(k.slice(mm.index + mm[0].length), depth + 1); if (rh != null) return lh + mm[0] + rh;
    }
    return k.indexOf('·') >= 0 ? pat(k, depth, true) : null;
  };
  var memo = {}, memoN = 0, KEEP = {};
  // nicknames and players' messages go through this on their way to the page: «Спектр» stays «Спектр», also inside «Написать {1}»
  window.kapliKeep = function (v) { if (typeof v === 'string' && CYR.test(v)) { var k = norm(v); KEEP[k] = 1; delete memo[k]; } return v; };
  var look = function (s, depth) {
    if (!IX) { if (!DICT[L]) return null; index(); }   // the dictionary is still loading: nothing to look up yet
    var k = norm(s); if (!k || !CYR.test(k)) return null;
    depth = depth || 0;
    if (!depth && Object.prototype.hasOwnProperty.call(memo, k)) return memo[k];
    var r = look1(k, depth);
    if (!depth) { if (++memoN > 5000) { memo = {}; memoN = 0; } memo[k] = r; }
    return r;
  };
  window.kapliLook = function (s) { return L === 'ru' ? null : look(s, 0); };
  var fill = function (s, p) { return p ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in p ? p[k] : m; }) : s; };
  window.T = function (s, p) { var d = DICT[L]; return fill(L !== 'ru' && d && d[s] != null ? d[s] : (L !== 'ru' && d && look(s, 0)) || s, p); };
  window.kapliSetLang = function (v) {
    if (!LANGS[v]) return;
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (v === L) return false;
    try { if (window.kapliSave) window.kapliSave(); } catch (e) {}
    window.kapliReload(); return true;
  };

  // ---- the page translator: exact lines of text and a few attributes ----
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var skip = function (el) { return !el || (el.closest && el.closest('[translate="no"],script,style,textarea')); };
  var trText = function (n) {
    var v = n.nodeValue; if (!v) return;
    if (!CYR.test(v)) { if (RUNUM.test(v) && !skip(n.parentElement)) { var nv = nums(v); if (nv !== v) n.nodeValue = nv; } return; }   // «100 000» alone in a button
    if (skip(n.parentElement)) return;
    var t = look(v, 0); if (t == null) return;
    n.kapliRu = v;   // the Russian it was: code that picks icons by the Russian words (decorateDrawers) reads it
    var a = v.search(/\S/), b = v.search(/\s*$/); n.nodeValue = v.slice(0, a) + t + v.slice(b);
  };
  var trEl = function (el) {
    if (skip(el)) return;
    for (var i = 0; i < ATTRS.length; i++) { var v = el.getAttribute(ATTRS[i]), t = v && CYR.test(v) && look(v, 0); if (t) el.setAttribute(ATTRS[i], t); }
  };
  var walk = function (root) {
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1 || skip(root)) return;
    trEl(root);
    var w = document.createTreeWalker(root, 5, null), n;   // elements and text
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trEl(n); }
  };
  // ---- text that never becomes page text: drawn on canvas (share cards, charts), alert/confirm/prompt, the tab title ----
  if (L !== 'ru') {
    var trS = function (v) { if (typeof v !== 'string' || !CYR.test(v)) return v; var t = look(v, 0); return t == null ? v : t; };
    var wrap1 = function (o, f, self) { var g = o && o[f]; if (typeof g !== 'function') return;
      o[f] = function () { var a = Array.prototype.slice.call(arguments); a[0] = trS(a[0]); return g.apply(self || this, a); }; };
    ['fillText', 'strokeText', 'measureText'].forEach(function (f) {   // measureText too, so a layout measures the words it will draw
      if (window.CanvasRenderingContext2D) wrap1(CanvasRenderingContext2D.prototype, f);
      if (window.OffscreenCanvasRenderingContext2D) wrap1(OffscreenCanvasRenderingContext2D.prototype, f); });
    ['alert', 'confirm', 'prompt'].forEach(function (f) { wrap1(window, f, window); });
    try { var TD = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
      if (TD && TD.set) Object.defineProperty(document, 'title', { configurable: true, get: function () { return TD.get.call(document); }, set: function (v) { TD.set.call(document, trS(v)); } }); } catch (e) {}
  }
  window.kapliTranslate = function (root) { if (L !== 'ru' && DICT[L]) walk(root || document.body); };
  if (L !== 'ru') document.addEventListener('DOMContentLoaded', function () {
    if (!DICT[L]) return;
    document.title = document.title;   // through the setter above
    walk(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i];
        if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trEl(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  });

  // ---- first launch: choose the language (the phone's language is marked) ----
  if (!stored && document.documentElement.getAttribute('data-lang-pick') !== 'off') document.addEventListener('DOMContentLoaded', function () {   // pages opened from the game (rules, appeal) take the language without asking
    var st = document.createElement('style');
    st.textContent = '.lang-pick{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 50% 40%,#1a1040,#050407 72%);color:#eef;font-family:"Golos Text",system-ui,sans-serif}' +
      '.lang-pick .lp-box{box-sizing:border-box;width:min(744px,100%);text-align:center;max-height:100%;overflow:auto;padding:12px}' +
      '.lang-pick h2{font-family:"Russo One",system-ui,sans-serif;font-weight:400;font-size:clamp(20px,4.6vh,28px);margin:0 0 4px;letter-spacing:.5px}' +
      '.lang-pick p{margin:0 0 clamp(12px,4vh,24px);color:#a9a3d6;font-size:14px}' +
      '.lang-pick .lp-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}' +
      '.lang-pick button{position:relative;font:inherit;font-size:clamp(17px,4.4vh,22px);font-weight:600;color:#fff;padding:clamp(14px,5vh,26px) 12px;border-radius:18px;border:2px solid #3a2f7a;background:#140d30;cursor:pointer;transition:transform .12s,border-color .12s,box-shadow .12s}' +
      '.lang-pick button small{display:block;font-size:12px;font-weight:400;color:#a9a3d6;margin-top:4px}' +
      '.lang-pick button.sug{border-color:#22e6ff;box-shadow:0 0 0 1px #22e6ff,0 0 22px rgba(34,230,255,.35)}' +
      '.lang-pick button:active{transform:scale(.97)}' +
      '.lang-pick button:focus-visible{outline:3px solid #ffd23f;outline-offset:3px}' +
      '.lang-pick .lp-note{margin-top:clamp(10px,3vh,18px);font-size:12.5px;color:#8a84b8}';
    document.head.appendChild(st);
    var box = document.createElement('div'); box.className = 'lang-pick'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'lpTitle'); box.setAttribute('translate', 'no');
    var G = LANGS[guess], E = LANGS.en, both = function (k) { return G[k] + (guess === 'en' ? '' : ' · ' + E[k]); };
    var btn = function (v) { return '<button type="button" data-v="' + v + '"' + (v === guess ? ' class="sug"' : '') + '>' + LANGS[v].name + (v === guess ? '<small>' + G.phone + '</small>' : '') + '</button>'; };
    box.innerHTML = '<div class="lp-box"><h2 id="lpTitle">' + both('t') + '</h2><p>' + both('s') + '</p>' +
      '<div class="lp-row">' + Object.keys(LANGS).map(btn).join('') + '</div><p class="lp-note">' + both('note') + '</p></div>';
    document.body.appendChild(box);
    var sug = box.querySelector('.sug'); if (sug) setTimeout(function () { sug.focus(); }, 50);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (window.kapliSetLang(b.dataset.v) === false) { box.remove(); st.remove(); }
    });
  });
})();
