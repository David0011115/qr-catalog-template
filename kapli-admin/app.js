'use strict';
{
  const { $, el, I, btn, tile, block, sheet, ask, toast, choose } = KIT, X = window.STATE, P = window.PLANS;
  // the versions are read from the games' own files, so the tiles are never out of date
  const read = (url, re) => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => (t.match(re) || [])[1] || '').catch(() => '');
  const versions = () => {
    read('../kapli-3d/js/app.js', /APP_LABEL\s*=\s*'([^']+)'/).then(v => { if (v) $('vMain').textContent = 'Версия ' + v; });
    read('../kapli-3d-test/sw.js', /CACHE\s*=\s*"kapli3dtest-v(\d+)"/).then(v => { if (v) $('vTest').textContent = 'Сборка ' + v; });
  };
  $('top').append(ask('home'));

  // ---------- «Сегодня»: what waits for the owner, from every page ----------
  function today() {
    const u = X.updates(), a = X.after(), S = P.mine(), sent = S.sent || {}, q = X.unsent(), n = X.size(q), T = $('today'), rows = [], sec = k => X.n3(k, 'раздел', 'раздела', 'разделов'), names = l => l.slice(0, 2).map(x => x.t).join(', ') + (l.length > 2 ? ` и ещё ${l.length - 2}` : '');
    // the first thing is a row, the rest are cells with a number: short enough to see the tiles without scrolling
    const add = (i, c, t, to, n, name) => rows.push({ i, c, t, to, n, name });
    if (a && !a.done) add('flag', 'r', a.bad ? 'Проблема после выхода' : `Проверить версию ${a.r.ver}: ${a.ok.length} из ${a.list.length}`, 'updates.html#after', '!', 'Выход');
    if (u.pair) add('link', 'r', `Решить: «${u.pair[0].t}»`, 'updates.html#solve', '!', 'Связка');
    if (u.check.length) add('pick', 't', `Проверить на телефоне: ${sec(u.check.length)}`, 'updates.html#check', u.check.length, 'Проверить');
    if (u.sent.length) add('tool', 'b', `Проверить исправленное: ${names(u.sent)}`, 'updates.html#fixed', u.sent.length, 'Исправлено');
    const you = X.all.filter(x => x.g[0] === 'you' && x.st !== 'work' && !sent[x.id]); if (you.length) add('star', 'g', `Принять решение: ${names(you)}`, 'plans.html', you.length, 'Решить');
    const nu = window.UPDATES.items.filter(x => X.fresh('u:', x)), np = X.all.filter(x => X.fresh('p:', x)); if (nu.length + np.length) add('bulb', 'k', `Новое от Claude: ${names([...nu, ...np])}`, nu.length ? `updates.html#s-${nu[0].id}` : `plans.html#p-${np[0].id}`, nu.length + np.length, 'Новое');
    const [f, ...rest] = rows, go = (r, c, ...x) => { const o = el('a', c, ...x); o.href = r.to; return o; }, line = (t, s) => el('span', 'g', el('small', '', s), el('b', '', t)), box = el('div', 'hero today', f ? go(f, 'open c-' + f.c, tile(f.i), line(f.t, 'Сегодня, начни с этого'), I('back')) : el('div', 'open c-k', tile('yes'), line('Всё сделано', 'Сегодня')));
    const cells = rest.map(r => { const o = go(r, '', el('b', '', String(r.n)), el('small', '', r.name)); o.setAttribute('aria-label', r.n === '!' ? r.t : `${r.t} (${r.n})`); return o; });
    if (n) { const b = btn('', async () => { if (await X.send()) draw(); }, el('b', '', String(n)), el('small', '', 'Отправить')); b.id = 'all'; b.setAttribute('aria-label', `Отправить всё новое: ${X.what(q)}`); b.title = X.what(q); cells.push(b); }
    if (cells.length) box.append(el('div', 'cells', ...cells));
    T.replaceChildren(box); $('vPlans').textContent = 'В планах: ' + P.left(); $('vUpd').textContent = u.check.length ? 'Проверить: ' + u.check.length : 'Всё проверено';
  }

  // ---------- a copy of the marks: a text file, so a phone can also share it ----------
  function saveCopy() {
    const d = new Date(), z = n => String(n).padStart(2, '0'), text = X.pack(), name = `kapli-admin-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`, f = new File([text], name, { type: 'text/plain' }), can = !!(navigator.canShare && navigator.canShare({ files: [f] })), ok = () => { X.kept(); draw(); };
    try { navigator.storage?.persist?.(); } catch (e) {}
    sheet('Сохранить копию', s => {
      s.body.append(el('div', 'who c-v', tile('save', 1), el('div', 'g', el('b', '', 'Копия отметок'), el('small', '', X.copied().tell))), el('p', '', 'Файл пригодится, если очистишь браузер, сменишь телефон или захочешь открыть отметки на ПК.'), el('p', 'note rep', I('shield'), el('span', '', 'Внутри твои заметки и идеи. Не выкладывай файл в открытый доступ.')));
      s.foot.append(btn('b main wide', () => { const a = el('a'), u = URL.createObjectURL(f); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); ok(); toast('Файл сохранён в загрузки.'); }, 'Сохранить файл'));
      if (can) s.foot.append(btn('b wide', () => navigator.share({ files: [f], title: 'Копия «Капли Админ»' }).then(() => { ok(); toast('Копия отправлена.'); }, e => { if (e.name !== 'AbortError') toast('Не отправилось. Сохрани файл.'); }), 'Отправить себе'));
    });
  }
  function restore() {
    sheet('Восстановить', s => {
      const file = el('input'), t = el('textarea'), say = el('p', 'note bad', I('info'), el('span')), use = btn('b wide', () => take(t.value), 'Восстановить из текста'); file.type = 'file'; file.accept = '.txt,.json,text/plain,application/json'; file.hidden = true; file.id = 'file'; say.hidden = true; say.setAttribute('role', 'alert'); use.disabled = true;
      const take = text => { const c = X.open(text); if (!c) { say.hidden = false; say.lastChild.textContent = 'Это не копия «Капли Админ» или файл повреждён. Отметки не изменились.'; return; } say.hidden = true; const w = new Date(c.at); choose('Заменить отметки?', `Копия${isNaN(w) ? '' : ` от ${w.toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`}: ${c.tell}. Сейчас на устройстве: ${X.copied().tell}.`, [['Заменить', 'main', () => { const good = X.apply(c.data); history.back(); if (!good) return toast('Не получилось: браузер не дал сохранить.'); look(); toast('Отметки восстановлены.', 'Вернуть', () => { X.undo(); look(); toast('Вернул как было.'); }); }]]); };
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; let x = ''; try { x = f.size > 2e6 ? '' : await f.text(); } catch (e) {} take(x); };
      t.placeholder = 'Или вставь сюда текст из файла'; t.oninput = () => { use.disabled = !t.value.trim(); }; t.setAttribute('aria-label', 'Текст копии');
      s.body.append(el('p', '', 'Выбери файл kapli-admin с датой. Перед заменой покажу, что внутри.'), say, file, t); s.foot.append(btn('b main wide', () => file.click(), 'Выбрать файл'), use);
    });
  }
  function marks() { const c = X.copied(), need = c.some > 4 && !c.same && Date.now() - c.at > 7 * 864e5, v = $('vCopy'); v.textContent = need ? 'Пора сохранить' : c.at ? 'От ' + new Date(c.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : 'Ещё нет'; v.classList.toggle('need', need); }
  $('marks').onclick = () => { const c = X.copied(); choose('Копия отметок', `На этом устройстве: ${c.tell}. ${!c.at ? 'Копии ещё нет.' : c.same ? `Копия свежая, ${X.day(c.at)}.` : `Копия от ${X.day(c.at)}, с тех пор есть новое.`}`, [['Сохранить копию', 'main', saveCopy], ['Восстановить', '', restore]]); };
  const draw = () => { today(); marks(); };
  const themes = document.querySelectorAll('.theme button'), mark = () => themes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.t === 'calm') === document.documentElement.classList.contains('calm')));
  themes.forEach(b => b.onclick = () => { try { localStorage.setItem('kapliadmin:theme', b.dataset.t); } catch (e) {} kitTheme(); mark(); });
  let logo = 'panel'; const own = () => { try { logo = localStorage.getItem('kapliadmin:logo') || 'panel'; } catch (e) {} if (!KA_LOGOS[logo]) logo = 'panel'; }; own();
  const markLogo = () => { $('logo').src = kaLogo(logo); $('logos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === logo)); };
  for (const [k, name] of Object.entries(KA_LOGOS)) {
    const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.k = k; b.title = name; b.setAttribute('aria-label', name); i.alt = ''; i.src = (k === 'panel' ? '' : 'logo/' + k + '/') + 'icon-192.png'; b.append(i);
    b.onclick = () => { if (k === logo) return; logo = k; try { localStorage.setItem('kapliadmin:logo', k); } catch (e) {} markLogo(); $('logoHint').hidden = false; }; $('logos').append(b);
  }
  markLogo();
  if (location.hash === '#plans') location.replace('plans.html');
  // back from a page or after a copy was restored: everything is read again
  const look = () => { kitTheme(); mark(); own(); markLogo(); draw(); };
  draw(); versions(); addEventListener('pageshow', e => { if (e.persisted) { versions(); if (!KIT.busy()) look(); } }); addEventListener('storage', () => { if (!KIT.busy()) look(); });
}
