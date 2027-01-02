  renderAll();
  if (save.notice27 && save.notice27.length) whenFree(() => {   // 2.7: what changed in your collection
    tutModal('Коллекция обновлена', `<p>Скины, рамки и титулы переработаны. Что изменилось у тебя:</p><ul>${save.notice27.map(l => `<li>${escHtml(l)}</li>`).join('')}</ul>`, [['n27Ok', 'Понятно', 'btn']]);
    document.addEventListener('click', function f(e) { if (e.target.id === 'n27Ok') { $('tutModal').hidden = true; document.removeEventListener('click', f); } });
    delete save.notice27; persist();
  }, 5);
  try { hcRewardCheck(false); } catch (e) {}   // 2.7.5: rewards earned before this version had their own windows (none after the reset)
  if (save.noticeHc && save.noticeHc.length) whenFree(() => {   // 2.7.5: what the new «Хардкор» took back
    tutModal('«Хардкор» стал сложнее', `<p>Планка режима выросла до 250 000: капля делится на 100 000, победа — обе половины по 125 000. Рост медленнее, вех больше, боты сильнее.</p><p>Награды «Хардкора» из 2.7 сброшены без возмещения — их можно получить заново: ${save.noticeHc.map(escHtml).join(', ')}. Каждая награда теперь приходит отдельным окном.</p>`, [['nHcOk', 'Понятно', 'btn']]);
    document.addEventListener('click', function f(e) { if (e.target.id === 'nHcOk') { $('tutModal').hidden = true; document.removeEventListener('click', f); } });
    delete save.noticeHc; persist();
  }, 6);
  if (ONLINE_SOON && (seasonNotice || chaosNotice)) { persist(); whenFree(() => {   // the leagues have just closed: what was paid, said once
    tutModal('Лиги на паузе', `<p>Готовим бои с живыми соперниками, поэтому лиги и Хаос-лига пока закрыты.</p><ul>${[seasonNotice, chaosNotice].filter(Boolean).map(l => `<li>${l}</li>`).join('')}</ul><p>Очки, значки и награды сохранены.</p>`, [['lgOffOk', 'Понятно', 'btn']]);
    document.addEventListener('click', function f(e) { if (e.target.id === 'lgOffOk') { $('tutModal').hidden = true; document.removeEventListener('click', f); } });
  }, 4); }
  else if (seasonNotice) { persist(); setTimeout(() => toast('Сезон завершён! Награда начислена'), 800); }
  if (save.recapShow) recapWatch();
  setGameUi(false);
  requestAnimationFrame(frame);
  try { evoCheck(true); } catch (e) { KapliErr.log(e, "evo"); }
  Net.boot();
  // ---- a new day without a restart, and the real time instead of the phone's clock ----
  function dayTick() {
    if (running || tabLost) return;   // a battle ends on the day it began
    const d = gameDay(), fresh = d !== today;
    if (!fresh && !(save.dailyChestDay > today || save.qSwapDay > today)) return;
    today = d; dailyMod = dailyModOf();
    for (const k of ['dailyChestDay', 'qSwapDay']) if (save[k] > today) save[k] = today;   // taken «tomorrow» with the clock ahead: today's one is used, the next comes tomorrow
    if (save.qDay && save.qDay.d > today) save.qDay.d = today;
    persist(); renderAll(); if (!chestBusy) renderChest();
  }
  let clockAt = -1e9;
  async function clockSync() {
    if (performance.now() - clockAt < 6e5) return; clockAt = performance.now();
    try {
      const t0 = performance.now(), r = await fetch('manifest.json?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      const at = Date.parse(r.headers.get('date') || ''), half = (performance.now() - t0) / 2;
      if (r.ok && at > 0 && half < 5000 && !(+r.headers.get('age') > 60)) { const off = at + half - Date.now(); clockOff = Math.abs(off) > 12e4 ? off : 0; }   // up to two minutes is not worth a correction
    } catch (e) {}   // no network: the phone's clock stays
    dayTick();
  }
  clockSync(); setInterval(dayTick, 20000);
  setInterval(() => { if (!chestBusy && !$('chestCard').hidden && !$('overlay').hidden && $('reveal').hidden && dayUsed(save.dailyChestDay)) renderChest(); }, 60000);   // the time left on the daily chest goes on
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clockSync(); dayTick(); } });
  // 2.7: a new version is applied only in the main menu with no window open — never in a round, a pause, a death or the result screen
  // `dying` is not asked: it stays set after a round until the next one starts (2.8.1: because of it the new version waited for the game to be closed)
  window.kapliBusy = () => { try { return running || paused || $('menuCard').hidden || !$('tour').hidden || !!document.querySelector('.modal:not([hidden])'); } catch (e) { return false; } };
  window.kapliSave = () => { try { persist(); } catch (e) {} };
