'use strict';
// «Площадки»: where the game is published and how it lives there. The numbers are collected by GitHub (tools/release/places-facts.mjs, places.json in the branch kapli-checks), this page only reads them.
// The place itself gives no numbers to other sites, so they are as fresh as the last collection, and the page says when it was.
{
  const { el, I, btn, pill, block, ask, link } = KIT, U = window.UPDATES, REPO = 'David0011115/qr-catalog-template', KEEP = 'kapliadmin:places', app = document.getElementById('app');
  // the places where the game is out; the numbers come by the same id
  const OUT = [{ id: 'playdev', t: 'PlayDev', d: 'Kapli 3D', page: 'https://playdev.ru/ru/game/kapli-3d', studio: 'https://playdev.ru/ru/studio' }];
  // the nearest ones, the word is taken from the opinion in plans.js
  const NEXT = [['itch', 'Переделывать игру не нужно'], ['play', 'После первых игроков']];
  const ours = U.archive[0].ver, stores = window.PLANS.groups.flatMap(g => Object.values(g).filter(Array.isArray).flat()).filter(x => x && (x.wh || []).includes('store'));
  const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch (e) { return null; } }, good = d => d && d.places && typeof d.places === 'object' ? d : null;
  const get = (u, h) => fetch(u, { headers: h, cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(r => { if (!r.ok) throw r.status; return r.json(); });
  async function load() {
    let d = null; try { d = await get(`https://api.github.com/repos/${REPO}/contents/places.json?ref=kapli-checks`, { Accept: 'application/vnd.github.raw+json' }); } catch (e) { try { d = await get(`https://raw.githubusercontent.com/${REPO}/kapli-checks/places.json`); } catch (_) {} }
    if (good(d)) try { localStorage.setItem(KEEP, JSON.stringify(d)); } catch (e) {} return good(d);
  }
  const many = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; }, num = n => n == null ? '–' : Number(n).toLocaleString('ru');
  // days are counted by the clock of the collector (UTC+5); a day's launches are the difference of two totals
  const DAY = 864e5, key = t => new Date(t + 5 * 36e5).toISOString().slice(0, 10);
  function week(p) {
    const D = p.days || {}, all = Object.keys(D).sort(), now = Date.now();
    return Array.from({ length: 7 }, (_, i) => { const t = now - (6 - i) * DAY, k = key(t), was = all.filter(q => q < k).pop(); return { k, n: D[k] ? Math.max(0, D[k][0] - (was ? D[was][0] : 0)) : null, d: +k.slice(8), t }; });
  }
  function chart(p) {
    const W = week(p), top = Math.max(1, ...W.map(q => q.n || 0)), last = W[6];
    const bars = el('div', 'bs'), days = el('div', 'ds'); bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', 'Запуски по дням: ' + W.map(q => `${q.d}: ${q.n == null ? 'нет данных' : q.n}`).join(', '));
    W.forEach((q, i) => { const b = el('i', q.n ? 'on' : ''); if (q.n) { b.style.height = Math.max(6, Math.round(q.n / top * 48)) + 'px'; b.append(el('em', '', num(q.n))); } bars.append(b); days.append(el('small', '', i === 6 ? q.d + ' ' + new Date(q.t).toLocaleDateString('ru', { month: 'short' }).replace('.', '').slice(0, 3) : String(q.d))); });
    return el('div', 'gr', el('div', 'grh', el('small', '', 'Запуски по дням'), el('small', '', last.n == null ? 'Сегодня ещё не собирали' : `+${num(last.n)} сегодня`)), bars, days);
  }
  function card(o, p) {
    const im = el('img'); im.src = '../kapli-3d/icon-192.png'; im.alt = ''; im.width = im.height = 54;
    const head = el('div', 'row', im, el('div', 'g', el('b', 'big', o.t), el('small', '', o.d)), p ? p.live ? pill('Опубликована', 'good') : pill('Не открыта', 'bad') : pill('Нет данных', 'warn'));
    const go = el('div', 'two', link('Страница игры', o.page, 'main'), link('Студия', o.studio)), box = el('section', 'hero plc', head); box.id = 'pl-' + o.id;
    if (!p) { box.append(el('p', 'small', 'Числа ещё не пришли. Они собираются несколько раз в день, или сейчас нет связи.'), go); return box; }
    const n = [[num(p.plays), many(p.plays, 'запуск', 'запуска', 'запусков')], [num(p.views), many(p.views, 'просмотр', 'просмотра', 'просмотров')], [p.mark == null ? '–' : Number(p.mark).toLocaleString('ru', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'оценка'], [num(p.revs), many(p.revs || 0, 'отзыв', 'отзыва', 'отзывов')]];
    const late = Date.now() - new Date(p.at) > DAY / 2;
    box.append(el('div', 'nums', ...n.map(([a, b]) => el('div', '', el('b', '', a), el('small', '', b)))), chart(p),
      el('div', 'vr', el('span', '', 'Версия там ', el('b', '', p.ver || '–')), el('span', '', 'у нас ', el('b', '', ours)), !p.ver ? pill('Нет данных', 'warn') : p.ver === ours ? pill('Совпадает', 'good') : pill('Отличается', 'warn')), go,
      el('small', 'at', 'Обновлено ' + window.CHECKS.when(p.at).replace('Сегодня', 'сегодня')), late ? el('div', 'at', pill('Числа старые', 'warn')) : '');
    return box;
  }
  const word = { go: ['Стоит', 'good'], later: ['Позже', ''], no: ['Не сейчас', ''] };
  const row = (t, d, to, p) => { const a = el('a', 'open', el('span', 'g', el('b', '', t), el('small', '', d)), p ? pill(p[0], p[1]) : '', I('next')); a.href = to; return el('div', 'rw', a); };
  const near = NEXT.map(([id, d]) => [stores.find(x => x.id === id), d]).filter(q => q[0]), rest = stores.length - near.length - OUT.length;
  const home = el('a', 'icon', I('back')); home.href = './'; home.setAttribute('aria-label', 'На главный экран');
  const list = el('div'), draw = d => list.replaceChildren(...OUT.map(o => card(o, d && d.places[o.id])));
  const next = block('Следующие', el('div', 'group', ...near.map(([x, d]) => row(x.t.replace(/^Страница на /, ''), d, 'plans.html#p-' + x.id, word[(x.op || {}).v])), rest > 0 ? row(`Ещё ${rest} ${many(rest, 'площадка', 'площадки', 'площадок')}`, 'Почему сейчас нет, в «Планах»', 'plans.html#plan') : '')); next.id = 'next';
  app.append(el('div', 'top', home, el('h1', '', 'Площадки'), ask('places')), list, next);
  const old = good(kept()); if (old) draw(old); else list.append(el('p', 'small', 'Загружаю числа…'));
  const fresh = () => load().then(d => { if (d || !old) draw(d); }); fresh(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') fresh(); });
}
