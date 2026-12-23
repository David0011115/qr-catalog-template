'use strict';
{
  const $ = id => document.getElementById(id);
  const el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
  // the versions are read from the games' own files, so the tiles are never out of date
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => {
    read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/).then(v => { if (v) $('vMain').textContent = 'Версия ' + v; });
    read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/).then(v => { if (v) $('vTest').textContent = 'Сборка ' + v; });
  };
  let n = 0;
  for (const [title, items] of window.PLANS.groups) {
    const ul = el('ul'); ul.className = 'list';
    for (const [name, note] of items) { const li = el('li'); li.append(el('b', name), el('span', note)); ul.append(li); n++; }
    $('plansList').append(el('h2', title), ul);
  }
  $('plansDate').textContent = 'Обновлено ' + window.PLANS.date + '. Чтобы добавить или убрать, напиши Claude в чат.';
  $('vPlans').textContent = 'Пунктов: ' + n;
  const themes = document.querySelectorAll('.theme button');
  const mark = () => themes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.t === 'dark') === document.documentElement.classList.contains('dark')));
  themes.forEach(b => b.onclick = () => { kaTheme(b.dataset.t); try { localStorage.setItem('kapliadmin:theme', b.dataset.t); } catch (e) {} mark(); });
  mark();
  // the panel shares this choice: take it over on the way back
  addEventListener('pageshow', e => { if (!e.persisted) return; let t = null; try { t = localStorage.getItem('kapliadmin:theme'); } catch (_) {} if (t) { kaTheme(t); mark(); } });
  let logo = 'panel'; try { logo = localStorage.getItem('kapliadmin:logo') || logo; } catch (e) {} if (!KA_LOGOS[logo]) logo = 'panel';
  const markLogo = () => { $('logo').src = kaLogo(logo); $('logos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === logo)); };
  for (const [k, name] of Object.entries(KA_LOGOS)) {
    const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.k = k; b.title = name; b.setAttribute('aria-label', name); i.alt = ''; i.src = (k === 'panel' ? '' : 'logo/' + k + '/') + 'icon-192.png'; b.append(i);
    b.onclick = () => { if (k === logo) return; logo = k; try { localStorage.setItem('kapliadmin:logo', k); } catch (e) {} markLogo(); $('logoHint').hidden = false; }; $('logos').append(b);
  }
  markLogo();
  const route = () => { const p = location.hash === '#plans'; $('home').hidden = p; $('plans').hidden = !p; scrollTo(0, 0); };
  addEventListener('hashchange', route); route();
  versions(); addEventListener('pageshow', e => { if (e.persisted) versions(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
