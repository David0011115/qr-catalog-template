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
    const add = (i, c, t, to, n, name, why) => rows.push({ i, c, t, to, n, name, why }); // why: a line over the name, when the number may be taken for the next release
    if (a && !a.done) add('flag', 'r', a.bad ? 'Проблема после выхода' : `Проверить ${a.r.ver}: ${a.ok.length} из ${a.list.length}`, 'updates.html#after', '!', 'Выход', 'Уже вышла, проверка в основной игре');
    if (red) add('flag', 'r', `Не прошли проверки: ${red}`, 'updates.html#sum', red, 'Ошибки');
    if (soft) add('flag', 'r', 'Поправить записи, запуску не мешает', 'updates.html#sum', soft, 'Записи');
    if (u.pair) add('link', 'r', `Решить: «${u.pair[0].t}»`, 'updates.html#solve', '!', 'Связка');
    if (u.check.length) add('pick', 't', `Проверить в тестовой игре: ${sec(u.check.length)}`, 'updates.html#check', u.check.length, 'Проверить');
    if (u.sent.length) add('tool', 'b', `Проверить исправленное: ${names(u.sent)}`, 'updates.html#fixed', u.sent.length, 'Исправлено');
    if (u.wait.length) add('chat', 'v', `Claude исправляет: ${names(u.wait)}`, `updates.html#s-${u.wait[0].id}`, u.wait.length, 'У Claude');
    const you = X.all.filter(x => x.g[0] === 'you' && !window.PLANS.busy(S, x)); if (you.length) add('star', 'g', `Принять решение: ${names(you)}`, 'plans.html', you.length, 'Решить');
    const nu = window.UPDATES.items.filter(x => X.fresh('u:', x)), np = X.all.filter(x => X.fresh('p:', x)), all = NEWS.count();
    // what the tiles below already show is not repeated here: the main thing and only what has no tile
    const [f, ...rest] = rows, more = rest.filter(r => !['Проверить', 'Решить'].includes(r.name)), quiet = !f || f.c === 'v' || f.c === 'k';
    const act = f && el('a', 'b main s', { 'Проверить': 'Начать', 'Решить': 'Решить', 'Связка': 'Решить' }[f.name] || 'Открыть'); if (act) { act.href = f.to; act.setAttribute('aria-label', f.t); }
    first = [f ? el('div', 'todo' + (f.c === 'r' && f.n !== '!' ? ' red' : quiet ? ' quiet' : ''), f.why ? el('small', 'why', f.why) : '', el('span', 'g', el('small', '', 'Начни с этого'), el('b', '', f.t)), act) : el('div', 'todo done', el('span', 'g', el('b', '', 'Всё сделано'), el('small', '', 'Новых дел нет')), I('yes')),
      ];
    chips = more.map(r => { const o = el('a', 'chip' + (r.c === 'r' ? ' bad' : r.c === 'v' ? '' : ' warn'), r.name, r.n === '!' ? '' : el('b', '', String(r.n))); o.href = r.to; o.setAttribute('aria-label', r.t); return o; });
    if (all) { const b = btn('chip new', () => NEWS.open({}, draw), 'Новое', el('b', '', String(all))); b.id = 'news1'; b.setAttribute('aria-label', `Новое: ${all}. Показать, что и где`); chips.push(b); }
    if (n) { const b = btn('chip warn', async () => { if (await X.send()) draw(); }, 'Отправить Claude', el('b', '', String(n))); b.id = 'all'; b.setAttribute('aria-label', `Отправить Claude: ${X.what(q)}`); chips.push(b); }
    const fill = (id, l, none) => $(id).replaceChildren(...(l.length ? l : [none])), fresh = k => { return el('i', 'new cnt', 'Новое ' + k); };
    fill('vUpd', [u.check.length ? KIT.pill('Проверить: ' + u.check.length, 'warn') : '', nu.length ? fresh(nu.length) : ''].filter(Boolean), KIT.pill('Проверено', 'good'));
    fill('vPlans', [np.length ? fresh(np.length) : '', you.length ? KIT.pill('Решить: ' + you.length, 'warn') : ''].filter(Boolean), 'В планах: ' + P.left());
  }

  // the automatic checks are shown here only when something is wrong
  let red = 0, soft = 0; window.CHECKS.state().then(v => { const on = ['bad', 'part', 'note'].includes(v.k); red = on ? v.bad.length : 0; soft = on ? v.soft.filter(q => q.ok === false).length : 0; if (red || soft) draw(); });

  // ---------- the next update: the drop fills with what was checked, its face tells how things are ----------
  let was = null, first = [], chips = [];
  function next() {
    const r = X.release(), u = r.u, all = r.a === r.b && !u.pair && !u.sent.length && !u.wait.length && !u.fresh.length, mood = all ? 'joy' : u.fresh.length || u.sent.length || u.wait.length ? 'worry' : r.a ? 'smile' : 'calm', G = window.GUIDE, look = G.night() && mood !== 'joy' && mood !== 'worry' ? 'sleep' : mood;
    const say = u.pair && mood !== 'worry' ? `Сначала реши: «${u.pair[0].t}». Потом проверим остальное.` : { joy: 'Всё проверено. Можно открывать итог!', worry: u.fresh.length ? 'Есть проблемы. Отправь их, и Claude займётся.' : u.sent.length ? 'Исправленное ждёт твоей проверки.' : 'Жду исправлений от Claude.', smile: `Проверено уже ${r.pct}%. Продолжим?`, calm: 'Жду первую проверку. А пока спроси, где что лежит.' }[mood];
    let drop = G.figure(look, r.pct, b => { G.hop(b); setTimeout(() => G.open({ mood, pct: r.pct, say }), 180); }); drop.setAttribute('aria-label', `Капля, открыть гид. Проверено ${r.pct}%`);
    const fig = drop, pin = G.pinned(); if (pin) { drop = el('span', 'withpin', fig, G.sticker(pin, 'pin')); }
    const gift = G.gifts(); if (gift.length) { const b = btn('chip new', () => G.open({ mood, pct: r.pct, say }, 'my'), 'Капле подарок'); b.setAttribute('aria-label', 'Капле подарок: ' + gift.join(', ')); chips.push(b); }
    // it notices what was done since the last look: a check, or a release that came out
    const old = G.store(), ver = window.UPDATES.archive[0].ver; if (old.ver && old.ver !== ver) { KIT.cheer(22); toast(`Вышла версия ${ver}. Ура!`); } else if (old.a !== undefined && r.a > old.a) setTimeout(() => G.hop(fig), 350); G.store({ a: r.a, ver });
    { const U = window.UPDATES, s = X.get('kapliadmin:updates'), rl = U.rels(s)[0], l = rl ? window.AUDITS.near(U.items.filter(x => U.has(s, x)).map(x => x.id), rl.id, s.aud) : [], n = l.length; if (n) { const a = el('a', 'chip' + (l.some(p => p.soon) ? ' warn' : ''), 'Из аудита', el('b', '', String(n))); a.href = 'updates.html#near'; a.setAttribute('aria-label', `Из аудита желательно сделать до выпуска: ${n}`); chips.push(a); } }
    if (X.copied().due) chips.push(btn('chip warn', copies, 'Обновить копию'));
    const go = el('a', 'b main s', u.pair ? 'Решить' : all ? 'Итог' : u.check.length ? r.a ? 'Дальше' : 'Начать' : 'Открыть'); go.href = 'updates.html' + (u.pair ? '#solve' : !all && u.check.length ? '#check' : '');
    const row = (t, a, b) => el('small', '', t + ' ', el('b', '', `${a} из ${b}`));
    $('next').className = 'hero top1'; $('next').replaceChildren(el('div', 'next', drop, el('div', 'g', G.season() ? el('small', 'fest', G.season().line) : '', el('b', 'big', 'Ближайший выпуск'), row('Проверено', r.a, r.b), row('Готовит Claude', r.c, r.d)), all ? go : ''), ...first, chips.length ? el('div', 'chipbar', ...chips) : '');
    if (all && was === false) KIT.cheer(22); was = all;
  }

  // ---------- copies of the marks: one sheet, the store on this device and a file outside it ----------
  const when = at => { const w = new Date(at); return isNaN(w) ? '' : w.toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
  // q: a copy from the store; without it the marks as they are now
  function saveFile(q, then) {
    const d = new Date(q ? q.at : Date.now()), z = n => String(n).padStart(2, '0'), name = `kapli-admin-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`, f = new File([X.pack(q)], name, { type: 'text/plain' }), can = !!(navigator.canShare && navigator.canShare({ files: [f] })), ok = () => { if (!q) X.kept(); draw(); then?.(); };
    const down = () => { const a = el('a'), u = URL.createObjectURL(f); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); ok(); toast('Файл сохранён в загрузки.'); }, share = () => navigator.share({ files: [f], title: 'Копия «Капли Админ»' }).then(() => { ok(); toast('Копия отправлена.'); }, e => { if (e.name !== 'AbortError') toast('Не отправилось. Сохрани в загрузки.'); });
    choose('Копия файлом', 'Внутри твои заметки и идеи: не выкладывай файл в открытый доступ. Удобное место: «Избранное» в Telegram.', [...(can ? [['Отправить себе', 'main', share]] : []), ['Сохранить в загрузки', can ? '' : 'main', down]]);
  }
  // c: {at, tell, data}. The marks of now go to the store first, so nothing is lost by a wrong tap
  const swap = c => choose('Заменить отметки?', `Копия${when(c.at) ? ' от ' + when(c.at) : ''}: ${c.tell}. Сейчас на устройстве: ${X.copied().tell}. Нынешние отметки сначала лягут в хранилище.`, [['Заменить', 'main', () => { X.stash(0, 'Перед заменой'); const good = X.apply(c.data); history.back(); if (!good) return toast('Не получилось: браузер не дал сохранить.'); look(); toast('Отметки восстановлены.', 'Вернуть', () => { X.undo(); look(); toast('Вернул как было.'); }); }]]);
  function copies() {
    sheet('Копия отметок', s => {
      const file = el('input'), say = el('p', 'note bad', I('info'), el('span')); file.type = 'file'; file.accept = '.txt,.json,text/plain,application/json'; file.hidden = true; file.id = 'file'; say.hidden = true; say.setAttribute('role', 'alert');
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; let x = ''; try { x = f.size > 2e6 ? '' : await f.text(); } catch (e) {} const c = X.open(x); say.hidden = !!c; if (c) swap(c); else say.lastChild.textContent = 'Это не копия «Капли Админ» или файл повреждён. Отметки не изменились.'; };
      const fill = () => {
        const c = X.copied(), l = X.vault(), out = !c.at ? KIT.pill('Файла ещё нет', 'warn') : c.due ? KIT.pill('Пора обновить', 'warn') : KIT.pill(c.same ? 'Файл свежий' : 'Файл есть', 'ok');
        const row = q => el('div', 'rw', btn('open', () => choose('Копия от ' + when(q.at), q.tell + '.', [['Восстановить', 'main', () => swap(q)], ['Отправить файлом', '', () => saveFile(q)], ['Удалить', '', () => { X.unstash(q.at); fill(); toast('Копия удалена.'); }]]), el('span', 'g', el('b', '', when(q.at)), el('small', '', q.tell)), KIT.pill(q.why || (q.own ? 'Твоя' : 'Авто'), ''), I('next')));
        s.body.replaceChildren(el('div', 'who c-v', tile('save', 1), el('div', 'g', el('b', '', 'Сейчас отмечено'), el('small', '', c.tell))), say,
          KIT.block('Хранилище на телефоне', l.length ? el('div', 'group', ...l.map(row)) : el('p', 'note', I('info'), el('span', '', 'Пока пусто. Нажми «Сохранить копию», а раз в день приложение сохранит её само.')), el('p', 'small', 'Новые сверху. Хранятся три твоих и три автоматических, самые старые уходят сами.')),
          KIT.block('Файл на случай потери телефона', el('div', 'card outer', el('div', 'row', el('span', 'g', c.at ? 'Последний ' + X.day(c.at) : 'Хранилище пропадёт вместе с данными браузера, файл останется'), out), el('div', 'tags', btn('b s', () => saveFile(null, fill), 'Сохранить файлом'), btn('b s', () => file.click(), 'Восстановить из файла')))), file);
      };
      fill(); s.foot.append(btn('b main wide', () => { try { navigator.storage?.persist?.(); } catch (e) {} const r = X.stash(1); fill(); toast(r === 'new' ? 'Копия в хранилище.' : r ? 'С прошлой копии ничего не изменилось.' : 'Браузер не дал сохранить. Сделай копию файлом.'); }, 'Сохранить копию'));
    });
  }
  const copyPill = () => { const c = X.copied(); return c.due ? KIT.pill('Обновить файл', 'warn') : c.at ? 'Файл от ' + new Date(c.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : KIT.pill('Нет файла', 'warn'); };
  // settings: what is touched once a month lives here, not on the main screen
  const pane = $('look'), logos = $('logos'), logoHint = $('logoHint'), later = f => { addEventListener('popstate', () => setTimeout(f, 30), { once: true }); history.back(); };
  $('cog').onclick = () => sheet('Настройки', s => { pane.hidden = false; mark(); const copy = btn('open', () => later(copies), tile('save'), el('span', 'g', el('b', '', 'Копия отметок'), el('small', '', 'Хранилище и файл')), copyPill(), I('next')); copy.id = 'marks'; s.body.append(el('div', 'group', el('div', 'rw c-v', copy), el('div', 'rw c-o', btn('open', () => later(() => window.GUIDE.open({}, 'my')), tile('drop'), el('span', 'g', el('b', '', 'Капля'), el('small', '', 'Вибрация, звук, праздник, скины')), I('next')))), block('Оформление и логотип', pane)); });
  X.stash();
  // ---------- the channel and the services: only links and states, no keys here ----------
  const POST = window.UPDATES.post, CH = 'https://t.me/Kapli_3D';
  const ready = () => POST && !POST.out;
  $('tg').onclick = () => sheet('Канал', s => {
    s.body.append(el('div', 'who c-b', tile('send', 1), el('div', 'g', el('b', '', 'Капли 3D в Telegram'), el('small', '', 'Официальный канал для игроков'))));
    if (POST) { const im = POST.pic ? el('img', 'poster') : ''; if (im) im.src = POST.pic; if (im) im.alt = `Постер выпуска ${POST.ver}`; const d = el('details', 'card', el('summary', '', el('span', 'g', 'Текст поста')), el('p', 'said', POST.text)); s.body.append(block(POST.out ? 'Последний пост' : 'Готовый пост', el('div', 'card', el('div', 'row', el('b', 'g', `Выпуск ${POST.ver}`), POST.out ? KIT.pill(`Вышел ${POST.out}`, 'good') : KIT.pill('Ждёт выхода', 'warn')), im), d)); }
    if (!POST || POST.out) s.body.append(block('Следующий пост', el('p', 'note', I('clock'), el('span', '', 'Напишу вместе с новостью ближайшего выпуска и сначала покажу тебе.'))));
    s.foot.append(KIT.link('Открыть канал', CH, 'main wide'));
  });
  const SRV = [['База данных', 'db', [['Файлы SQL', 'Что делает каждый и где стоит', 'sql.html', 'in'], ['Тестовая база', 'Здесь ты запускаешь SQL сначала', 'https://supabase.com/dashboard/project/kccwtpveezsrgwfnflhf'], ['Основная база', 'Настоящие игроки', 'https://supabase.com/dashboard/project/kprkslsptcnxajdllwje', 'bad']]], ['Сервер игры', 'cloud', [['Cloudflare', 'Сервер режимов вдвоём', 'https://dash.cloudflare.com/?to=/:account/workers-and-pages']]], ['Код и заливки', 'doc', [['Заливки и проверки', 'Прошла ли последняя заливка', 'https://github.com/David0011115/qr-catalog-template/actions'], ['Файлы проекта', 'Весь код на GitHub', 'https://github.com/David0011115/qr-catalog-template']]]];
  $('srv').onclick = () => sheet('Сервисы', s => { s.body.append(...SRV.map(([h, i, l]) => block(h, el('div', 'group', ...l.map(([t, d, to, c]) => { const a = el('a', 'open', tile(i), el('span', 'g', el('b', '', t), el('small', '', d)), c === 'bad' ? KIT.pill('Осторожно', c) : '', I('next')); a.href = to; if (c !== 'in') { a.target = '_blank'; a.rel = 'noopener'; } return el('div', 'rw c-' + (c === 'bad' ? 'r' : c ? 't' : 'b'), a); })))), el('p', 'note', I('shield'), el('span', '', 'Войти нужно на самих сайтах, пароли и ключи тут не хранятся.'))); });
  window.GUIDE.drawn = () => draw();
  const draw = () => { today(); next(); $('vTg').replaceChildren(ready() ? KIT.pill('Пост готов', 'warn') : POST ? 'Пост вышел' : 'Telegram'); $('vSrv').textContent = 'Базы и код'; { const n = window.RULES.wait(X.get(X.K.r).a).length; $('vRules').replaceChildren(n ? KIT.pill('Решить: ' + n, 'warn') : 'Всё решено'); } window.GUIDE.snow(); };
  const themes = document.querySelectorAll('.theme button'), mark = () => themes.forEach(b => b.setAttribute('aria-pressed', (b.dataset.t === 'calm') === document.documentElement.classList.contains('calm')));
  themes.forEach(b => b.onclick = () => { try { localStorage.setItem('kapliadmin:theme', b.dataset.t); } catch (e) {} kitTheme(); mark(); });
  let logo = 'panel'; const own = () => { try { logo = localStorage.getItem('kapliadmin:logo') || 'panel'; } catch (e) {} if (!KA_LOGOS[logo]) logo = 'panel'; }; own();
  const markLogo = () => { $('logo').src = kaLogo(logo); logos.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === logo)); };
  for (const [k, name] of Object.entries(KA_LOGOS)) {
    const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.k = k; b.title = name; b.setAttribute('aria-label', name); i.alt = ''; i.src = (k === 'panel' ? '' : 'logo/' + k + '/') + 'icon-192.png'; b.append(i);
    b.onclick = () => { if (k === logo) return; logo = k; try { localStorage.setItem('kapliadmin:logo', k); } catch (e) {} markLogo(); logoHint.hidden = false; }; logos.append(b);
  }
  markLogo();
  if (location.hash === '#copy') { history.replaceState(null, '', location.pathname); setTimeout(copies); }
  // from the test game: a problem was written there, and only a tap may copy it
  if (location.hash === '#send') { history.replaceState(null, '', location.pathname); const q = X.unsent(); if (X.size(q)) setTimeout(() => choose('Отправить Claude?', `Ещё не отправлено: ${X.what(q)}. Текст скопируется, вставь его в чат.`, [['Отправить', 'main', async () => { if (await X.send()) draw(); }]])); }
  if (location.hash === '#plans') location.replace('plans.html');
  // back from a page or after a copy was restored: everything is read again
  const look = () => { kitTheme(); mark(); own(); markLogo(); draw(); };
  // a phone may count the height together with its status bar: what does not fit is taken from the rows of tiles
  const fit = () => { const a = $('app'), d = document.documentElement; if (innerWidth > innerHeight || innerWidth > 599) { a.style.minHeight = ''; a.classList.remove('nocap'); a.style.removeProperty('--ic'); return; }
    for (const ic of ['', '42px', '40px', '34px']) { a.style.minHeight = ''; a.classList.toggle('nocap', ic === '40px' || ic === '34px'); ic ? a.style.setProperty('--ic', ic) : a.style.removeProperty('--ic'); const over = d.scrollHeight - d.clientHeight; if (over <= 0) return; a.style.minHeight = a.offsetHeight - over + 'px'; if (d.scrollHeight <= d.clientHeight) return; } };
  new ResizeObserver(fit).observe($('next')); new MutationObserver(fit).observe($('app'), { childList: true, characterData: true, subtree: true }); // a label or a reminder that came later addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit); addEventListener('load', fit);
  draw(); versions(); addEventListener('pageshow', e => { if (e.persisted) { versions(); if (!KIT.busy()) look(); } }); addEventListener('storage', () => { if (!KIT.busy()) look(); });
}
