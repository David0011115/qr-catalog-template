/* Капли 3D · languages. The game is written in Russian; another language is a dictionary keyed by the Russian text
   (js/i18n/<lang>.js fills KAPLI_DICT[lang]). A missing line simply stays in Russian, so the game can be translated part by part.
   - T('Текст {n}', { n: 5 }) in code: the translated text with its values put in;
   - plain text in the page (HTML and what the code writes into it) is swapped by the page translator below when it matches a line exactly;
   - anything inside translate="no" (chat, nicknames, language names) is never touched.
   The choice lives in localStorage («kapli3d-lang»): it is needed before the save and the game load. */
(function () {
  var KEY = 'kapli3d-lang', LANGS = { ru: 'Русский', en: 'English' };
  var dev = ((navigator.languages && navigator.languages[0]) || navigator.language || 'ru').toLowerCase();
  // the phone's language suggests the first choice; Russian for the languages where players usually read it
  var guess = /^(ru|be|kk|ky|uk|uz|tg|hy|az|tk|mo|ro-md)/.test(dev) ? 'ru' : 'en';
  var stored = null; try { stored = localStorage.getItem(KEY); } catch (e) {}
  var L = LANGS[stored] ? stored : guess;
  window.KAPLI_LANG = L; window.KAPLI_LANGS = LANGS;
  document.documentElement.lang = L;
  var DICT = window.KAPLI_DICT = window.KAPLI_DICT || {};
  if (L !== 'ru') document.write('<script src="js/i18n/' + L + '.js"><\/script>');   // loads before the game (the page is still being read)

  var fill = function (s, p) { return p ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in p ? p[k] : m; }) : s; };
  window.T = function (s, p) { var d = DICT[L]; return fill(L !== 'ru' && d && d[s] != null ? d[s] : s, p); };
  window.kapliSetLang = function (v) {
    if (!LANGS[v]) return;
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (v === L) return false;
    try { if (window.kapliSave) window.kapliSave(); } catch (e) {}
    location.reload(); return true;
  };

  // ---- the page translator: exact lines of text and a few attributes ----
  var CYR = /[А-Яа-яЁё]/, ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var skip = function (el) { return !el || (el.closest && el.closest('[translate="no"],script,style,textarea')); };
  var trText = function (n) {
    var v = n.nodeValue; if (!v || !CYR.test(v) || skip(n.parentElement)) return;
    var d = DICT[L], k = v.trim(), t = d[k]; if (t == null) return;
    var a = v.indexOf(k); n.nodeValue = v.slice(0, a) + t + v.slice(a + k.length);
  };
  var trEl = function (el) {
    if (skip(el)) return; var d = DICT[L];
    for (var i = 0; i < ATTRS.length; i++) { var v = el.getAttribute(ATTRS[i]); if (v && CYR.test(v) && d[v.trim()] != null) el.setAttribute(ATTRS[i], d[v.trim()]); }
  };
  var walk = function (root) {
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1 || skip(root)) return;
    trEl(root);
    var w = document.createTreeWalker(root, 5, null), n;   // elements and text
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trEl(n); }
  };
  window.kapliTranslate = function (root) { if (L !== 'ru' && DICT[L]) walk(root || document.body); };
  if (L !== 'ru') document.addEventListener('DOMContentLoaded', function () {
    if (!DICT[L]) return;
    document.title = DICT[L][document.title] || document.title;
    walk(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i];
        if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trEl(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  });

  // ---- first launch: choose the language (the phone's language is marked) ----
  if (!stored) document.addEventListener('DOMContentLoaded', function () {
    var st = document.createElement('style');
    st.textContent = '.lang-pick{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 50% 40%,#1a1040,#050407 72%);color:#eef;font-family:"Golos Text",system-ui,sans-serif}' +
      '.lang-pick .lp-box{width:min(560px,100%);text-align:center}' +
      '.lang-pick h2{font-family:"Russo One",system-ui,sans-serif;font-weight:400;font-size:clamp(20px,4.6vh,28px);margin:0 0 4px;letter-spacing:.5px}' +
      '.lang-pick p{margin:0 0 clamp(12px,4vh,24px);color:#a9a3d6;font-size:14px}' +
      '.lang-pick .lp-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
      '.lang-pick button{position:relative;font:inherit;font-size:clamp(17px,4.4vh,22px);font-weight:600;color:#fff;padding:clamp(14px,5vh,26px) 12px;border-radius:18px;border:2px solid #3a2f7a;background:#140d30;cursor:pointer;transition:transform .12s,border-color .12s,box-shadow .12s}' +
      '.lang-pick button small{display:block;font-size:12px;font-weight:400;color:#a9a3d6;margin-top:4px}' +
      '.lang-pick button.sug{border-color:#22e6ff;box-shadow:0 0 0 1px #22e6ff,0 0 22px rgba(34,230,255,.35)}' +
      '.lang-pick button:active{transform:scale(.97)}' +
      '.lang-pick button:focus-visible{outline:3px solid #ffd23f;outline-offset:3px}' +
      '.lang-pick .lp-note{margin-top:clamp(10px,3vh,18px);font-size:12.5px;color:#8a84b8}';
    document.head.appendChild(st);
    var box = document.createElement('div'); box.className = 'lang-pick'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'lpTitle'); box.setAttribute('translate', 'no');
    var btn = function (v, sub) { return '<button type="button" data-v="' + v + '"' + (v === guess ? ' class="sug"' : '') + '>' + LANGS[v] + '<small>' + sub + '</small></button>'; };
    box.innerHTML = '<div class="lp-box"><h2 id="lpTitle">Язык игры · Game language</h2><p>Выбери язык · Choose your language</p>' +
      '<div class="lp-row">' + btn('ru', guess === 'ru' ? 'язык телефона' : 'Russian') + btn('en', guess === 'en' ? 'your phone’s language' : 'английский') + '</div>' +
      '<p class="lp-note">Язык можно сменить в Настройках · You can change it later in Settings</p></div>';
    document.body.appendChild(box);
    var sug = box.querySelector('.sug'); if (sug) setTimeout(function () { sug.focus(); }, 50);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (window.kapliSetLang(b.dataset.v) === false) { box.remove(); st.remove(); }
    });
  });
})();
