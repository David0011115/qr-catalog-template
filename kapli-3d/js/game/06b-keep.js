  // 2.8.2 (owner): a battle that was cut off (the game closed, the phone killed it, a crash) still counts. While a round goes, its numbers are written
  // down every few seconds; the next launch finds them and counts the round as finished — paid like a defeat, by the LAST note, never by the best moment.
  // Not for the tutorial and matches for two (the server leads those). A record is not set and does not go to the rating.
  const RoundKeep = (() => {
    const KEY = 'kapli3d-round', LOCK = 'kapli3d-round:' + location.pathname, EVERY = 4000;
    let own = false, seq = 0, drop = null;
    const owner = () => (save.wal && save.wal.uid) || '';
    const clear = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
    // two tabs: only the one that holds the lock writes, and a live battle of another tab is never counted here
    const hold = got => { if (!navigator.locks) { got(); return () => {}; }
      let free = null, off = false; navigator.locks.request(LOCK, () => { if (off) return; got(); return new Promise(r => { free = r; }); }).catch(() => {});
      return () => { off = true; if (free) free(); }; };
    const plain = o => { const r = {}; for (const k in o) { const v = o[k]; if (k === 'ev' || k === 'bites' || k === 'achGot' || k === 'rwd' || typeof v === 'function') continue; r[k] = v; } return r; };
    function note() {
      if (!own || !running || dying || !stats || stats.tutorial || stats.ended) return;
      const m = Math.round(total(player)); if (!(m > 0)) return;
      try { localStorage.setItem(KEY, JSON.stringify({ v: 1, at: Date.now(), who: owner(), mode, mass: m, crownT: player.crownT || 0, stats: plain(stats), build: runBuild, done: [...doneQuests],
        hc: ModeX.hcK('coins'), day: ModeX.dayK(), season: save.season.id, chaos: save.chaos.id })); } catch (e) {}
    }
    function start() {
      stop(); if (stats.tutorial || DuoM.on || isDuoMode(mode)) return;
      const my = ++seq; drop = hold(() => { if (my === seq) { own = true; note(); } });
    }
    function stop() { seq++; if (own) clear(); own = false; if (drop) { drop(); drop = null; } }
    setInterval(note, EVERY);
    document.addEventListener('visibilitychange', () => { if (document.hidden) note(); });

    // ---- the next launch ----
    const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === 1 && o.stats && MODES[o.mode] && !isDuoMode(o.mode) ? o : null; } catch (e) { return null; } };
    function restore(again) {
      if (running || !read()) return;
      if (!navigator.locks) return count();
      navigator.locks.request(LOCK, { ifAvailable: true }, l => { if (l) count(); else if (!again) setTimeout(() => restore(true), 4000); }).catch(() => {});
    }
    function count() {
      const o = read(); if (!o || running) return;
      if (o.who !== owner()) return;   // another account's battle: it waits for its owner
      clear();   // first of all: whatever happens below, it is never counted twice
      const old = [mode, stats, runBuild, doneQuests, history, U, player.crownT], c0 = save.coins, x0 = save.xp, ch0 = save.chests;
      try {
        mode = o.mode; runBuild = Array.isArray(o.build) ? o.build : []; doneQuests = new Set((o.done || []).filter(id => save.quests.includes(id))); history = [o.mass]; player.crownT = o.crownT || 0;
        stats = { ...o.stats, broken: { hc: o.hc || 1, day: o.day || 1 }, maxMass: o.mass, win: false, timedWin: false, hcVictory: false, finalRank: 0, modeBonus: 0, endTitle: 'Бой прерван', achGot: [], ev: [], ended: false };
        if (stats.ranked && (stats.chaos ? o.chaos !== save.chaos.id : o.season !== save.season.id)) stats.ranked = stats.chaos = false;   // its season is over
        U = stats.ranked ? ZERO_UP : save.up;
        endRound();
      } catch (e) { KapliErr.log(e, 'round-keep'); }
      finally { [mode, stats, runBuild, doneQuests, history, U, player.crownT] = old; running = false; }
      const n = Math.max(0, save.coins - c0), x = Math.max(0, save.xp - x0), name = MODES[o.mode].name;
      renderAll();
      whenFree(() => {
        tutModal('Бой прерван', `<p>${T('Игра закрылась во время боя в режиме «{1}». Бой засчитан как поражение, награда посчитана по последнему сохранению.', { 1: T(name) })}</p>` +
          `<p><b>${T('Начислено {1} ◆ и {2} опыта', { 1: fmtN(n), 2: fmtN(x) })}</b>${save.chests > ch0 ? ' ' + T('И сундук: он в меню «Награды».') : ''}</p>`, [['rkOk', 'Понятно', 'btn']]);
        document.addEventListener('click', function f(e) { if (e.target.id === 'rkOk') { $('tutModal').hidden = true; document.removeEventListener('click', f); } });
      }, 4);
    }
    return { start, stop, note, restore };
  })();
