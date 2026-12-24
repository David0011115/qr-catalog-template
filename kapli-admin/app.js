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

  // ---------- «Ждёт тебя»: what waits for the owner, from every page ----------
  function today() {
    const u = X.updates(), a = X.after(), S = P.mine(), sent = S.sent || {}, q = X.unsent(), n = X.size(q), rows = [], sec = k => X.n3(k, 'раздел', 'раздела', 'разделов'), names = l => l.slice(0, 2).map(x => x.t).join(', ') + (l.length > 2 ? ` и ещё ${l.length - 2}` : '');
    // the first thing is a row, the rest are cells with a number: short enough to see the tiles without scrolling
    const add = (i, c, t, to, n, name) => rows.push({ i, c, t, to, n, name });
    if (a && !a.done) add('flag', 'r', a.bad ? 'Проблема после выхода' : `Проверить ${a.r.ver}: ${a.ok.length} из ${a.list.length}`, 'updates.html#after', '!', 'Выход');
    if (red) add('flag', 'r', `Не прошли проверки: ${red}`, 'updates.html#sum', red, 'Ошибки');
    if (soft) add('flag', 'r', 'Поправить записи, запуску не мешает', 'updates.html#sum', soft, 'Записи');
    if (u.pair) add('link', 'r', `Решить: «${u.pair[0].t}»`, 'updates.html#solve', '!', 'Связка');
    if (u.check.length) add('pick', 't', `Проверить на телефоне: ${sec(u.check.length)}`, 'updates.html#check', u.check.length, 'Проверить');
    if (u.sent.length) add('tool', 'b', `Проверить исправленное: ${names(u.sent)}`, 'updates.html#fixed', u.sent.length, 'Исправлено');
    if (u.wait.length) add('chat', 'v', `Claude исправляет: ${names(u.wait)}`, `updates.html#s-${u.wait[0].id}`, u.wait.length, 'У Claude');
    const you = X.all.filter(x => x.g[0] === 'you' && !window.PLANS.busy(S, x)); if (you.length) add('star', 'g', `Принять решение: ${names(you)}`, 'plans.html', you.length, 'Решить');
    const nu = window.UPDATES.items.filter(x => X.fresh('u:', x)), np = X.all.filter(x => X.fresh('p:', x)); if (nu.length + np.length) add('bulb', 'k', `Новое от Claude: ${names([...nu, ...np])}`, nu.length ? `updates.html#s-${nu[0].id}` : `plans.html#p-${np[0].id}`, nu.length + np.length, 'Новое');
    // what the tiles below already show is not repeated here: the main thing and only what has no tile
    const [f, ...rest] = rows, more = rest.filter(r => !['Проверить', 'Решить', 'Новое'].includes(r.name)), quiet = !f || f.c === 'v' || f.c === 'k';
    const act = f && el('a', 'b main s', { 'Проверить': 'Начать', 'Решить': 'Решить', 'Связка': 'Решить' }[f.name] || 'Открыть'); if (act) { act.href = f.to; act.setAttribute('aria-label', f.t); }
    first = [f ? el('div', 'todo' + (f.c === 'r' && f.n !== '!' ? ' red' : quiet ? ' quiet' : ''), el('span', 'g', el('small', '', 'Начни с этого'), el('b', '', f.t)), act) : el('div', 'todo done', el('span', 'g', el('b', '', 'Всё сделано'), el('small', '', 'Новых дел нет')), I('yes')),
      ...more.map(r => { const o = el('a', 'also', el('span', 'g', r.t), I('next')); o.href = r.to; return o; })];
    if (n) { const b = btn('also send', async () => { if (await X.send()) draw(); }, el('span', 'g', el('b', '', 'Отправить Claude'), el('small', '', X.what(q))), KIT.pill(String(n), 'warn')); b.id = 'all'; first.push(b); }
    const fill = (id, l, none) => $(id).replaceChildren(...(l.length ? l : [none])), fresh = k => el('i', 'new', 'Новое: ' + k);
    fill('vUpd', [u.check.length ? KIT.pill('Проверить: ' + u.check.length, 'warn') : '', nu.length ? fresh(nu.length) : ''].filter(Boolean), KIT.pill('Проверено', 'good'));
    fill('vPlans', [np.length ? fresh(np.length) : '', you.length ? KIT.pill('Решить: ' + you.length, 'warn') : ''].filter(Boolean), 'В планах: ' + P.left());
  }

  // the automatic checks are shown here only when something is wrong
  let red = 0, soft = 0; window.CHECKS.state().then(v => { const on = ['bad', 'part', 'note'].includes(v.k); red = on ? v.bad.length : 0; soft = on ? v.soft.filter(q => q.ok === false).length : 0; if (red || soft) draw(); });

  // ---------- the next update: the drop fills with what was checked, its face tells how things are ----------
  let was = null, first = [];
  function next() {
    const r = X.release(), u = r.u, all = r.a === r.b && !u.pair && !u.sent.length && !u.wait.length && !u.fresh.length, mood = all ? 'joy' : u.fresh.length || u.sent.length || u.wait.length ? 'worry' : r.a ? 'smile' : 'calm', D = 'M50 5C62 27 83 44 83 66a33 33 0 01-66 0C17 44 38 27 50 5z', eye = x => mood === 'joy' ? `<path class="f" d="M${x - 6} 67q6-9 12 0"/>` : `<ellipse class="e" cx="${x}" cy="65" rx="4.6" ry="6.4"/><circle class="s" cx="${x + 1.6}" cy="62.6" r="1.7"/>`, y = 99 - r.pct * .94;
    const t = el('template'); t.innerHTML = `<svg viewBox="0 0 100 104" aria-hidden="true"><defs><clipPath id="dropClip"><path d="${D}"/></clipPath></defs><path class="bg" d="${D}"/><g clip-path="url(#dropClip)"><g class="lvl" style="--y:${y.toFixed(1)}px"><path class="wave" d="M-100 0q12.5-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0V120H-100z"/></g></g><path class="edge" d="${D}"/><g class="face">${eye(38)}${eye(62)}<path class="f" d="${{ joy: 'M40 76q10 12 20 0z', smile: 'M42 77q8 7 16 0', calm: 'M44 79h12', worry: 'M43 81q7-6 14 0' }[mood]}"/></g></svg>`;
    const drop = btn('drop ' + mood, () => { drop.classList.remove('hop'); void drop.offsetWidth; drop.classList.add('hop'); toast({ joy: 'Всё проверено. Можно открывать итог!', worry: u.fresh.length ? 'Есть проблемы. Отправь их, и я займусь.' : u.sent.length ? 'Исправленное ждёт твоей проверки.' : 'Жду исправлений от Claude.', smile: `Уже ${r.pct}%. Продолжим?`, calm: 'Жду первую проверку. Начнём с любого раздела.' }[u.pair && mood !== 'worry' ? 0 : mood] || `Сначала реши: «${u.pair[0].t}». Потом проверим остальное.`); }, t.content); drop.setAttribute('aria-label', `Проверено ${r.pct}%`);
    const go = el('a', 'b main s', u.pair ? 'Решить' : all ? 'Итог' : u.check.length ? r.a ? 'Дальше' : 'Начать' : 'Открыть'); go.href = 'updates.html' + (u.pair ? '#solve' : !all && u.check.length ? '#check' : '');
    const row = (t, a, b) => el('small', '', t + ' ', el('b', '', `${a} из ${b}`));
    $('next').className = 'hero top1'; $('next').replaceChildren(el('div', 'next', drop, el('div', 'g', el('b', 'big', 'Ближайший выпуск'), row('Проверено', r.a, r.b), row('Готовит Claude', r.c, r.d)), all ? go : ''), ...first);
    if (all && was === false) KIT.cheer(22); was = all;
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
  function marks() { const c = X.copied(), need = c.due, v = $('vCopy'); v.replaceChildren(need ? KIT.pill('Сохранить', 'warn') : c.at ? 'От ' + new Date(c.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : KIT.pill('Ещё нет', 'warn')); }
  $('marks').onclick = () => { const c = X.copied(); choose('Копия отметок', `На этом устройстве: ${c.tell}. ${!c.at ? 'Копии ещё нет.' : c.same ? `Копия свежая, ${X.day(c.at)}.` : `Копия от ${X.day(c.at)}, с тех пор есть новое.`}`, [['Сохранить копию', 'main', saveCopy], ['Восстановить', '', restore]]); };
  // ---------- the channel and the services: only links and states, no keys here ----------
  const POST = window.UPDATES.post, CH = 'https://t.me/Kapli_3D';
  const ready = () => POST && !POST.out;
  $('tg').onclick = () => sheet('Канал', s => {
    s.body.append(el('div', 'who c-b', tile('send', 1), el('div', 'g', el('b', '', 'Капли 3D в Telegram'), el('small', '', 'Официальный канал для игроков'))));
    if (POST) { const im = el('img', 'poster'); im.src = POST.pic; im.alt = `Постер выпуска ${POST.ver}`; const d = el('details', 'card', el('summary', '', el('span', 'g', 'Текст поста')), el('p', 'said', POST.text)); s.body.append(block(POST.out ? 'Последний пост' : 'Готовый пост', el('div', 'card', el('div', 'row', el('b', 'g', `Выпуск ${POST.ver}`), POST.out ? KIT.pill(`Вышел ${POST.out}`, 'good') : KIT.pill('Ждёт выхода', 'warn')), im), d)); }
    if (!POST || POST.out) s.body.append(block('Следующий пост', el('p', 'note', I('clock'), el('span', '', 'Напишу вместе с новостью ближайшего выпуска и сначала покажу тебе.'))));
    s.foot.append(KIT.link('Открыть канал', CH, 'main wide'));
  });
  const SRV = [['База данных', 'db', [['Тестовая база', 'Здесь ты запускаешь SQL сначала', 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf'], ['Основная база', 'Настоящие игроки', 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje', 'bad']]], ['Сервер игры', 'cloud', [['Cloudflare', 'Сервер режимов вдвоём', 'https://dash.cloudflare.com/?to=/:account/workers-and-pages']]], ['Код и заливки', 'doc', [['Заливки и проверки', 'Прошла ли последняя заливка', 'https://github.com/David0011115/qr-catalog-template/actions'], ['Файлы проекта', 'Весь код на GitHub', 'https://github.com/David0011115/qr-catalog-template']]]];
  $('srv').onclick = () => sheet('Сервисы', s => { s.body.append(...SRV.map(([h, i, l]) => block(h, el('div', 'group', ...l.map(([t, d, to, c]) => { const a = el('a', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), c ? KIT.pill('Осторожно', c) : '', I('next')); a.href = to; a.target = '_blank'; a.rel = 'noopener'; return el('div', 'rw c-' + (c ? 'r' : 'b'), a); })))), el('p', 'note', I('shield'), el('span', '', 'Здесь только ссылки. Войти нужно на самих сайтах, пароли и ключи тут не хранятся.'))); });
  const draw = () => { today(); next(); marks(); $('vTg').replaceChildren(ready() ? KIT.pill('Пост готов', 'warn') : POST ? 'Пост вышел' : 'Telegram'); $('vSrv').textContent = 'Базы и код'; };
  const themes = document.querySelectorAll('.theme button'), mark = () => themes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.t === 'calm') === document.documentElement.classList.contains('calm')));
  themes.forEach(b => b.onclick = () => { try { localStorage.setItem('kapliadmin:theme', b.dataset.t); } catch (e) {} kitTheme(); mark(); });
  let logo = 'panel'; const own = () => { try { logo = localStorage.getItem('kapliadmin:logo') || 'panel'; } catch (e) {} if (!KA_LOGOS[logo]) logo = 'panel'; }; own();
  const markLogo = () => { $('logo').src = kaLogo(logo); $('logos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === logo)); };
  for (const [k, name] of Object.entries(KA_LOGOS)) {
    const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.k = k; b.title = name; b.setAttribute('aria-label', name); i.alt = ''; i.src = (k === 'panel' ? '' : 'logo/' + k + '/') + 'icon-192.png'; b.append(i);
    b.onclick = () => { if (k === logo) return; logo = k; try { localStorage.setItem('kapliadmin:logo', k); } catch (e) {} markLogo(); $('logoHint').hidden = false; }; $('logos').append(b);
  }
  markLogo();
  if (location.hash === '#copy') { history.replaceState(null, '', location.pathname); setTimeout(saveCopy); }
  if (location.hash === '#plans') location.replace('plans.html');
  // back from a page or after a copy was restored: everything is read again
  const look = () => { kitTheme(); mark(); own(); markLogo(); draw(); };
  draw(); versions(); addEventListener('pageshow', e => { if (e.persisted) { versions(); if (!KIT.busy()) look(); } }); addEventListener('storage', () => { if (!KIT.busy()) look(); });
}
