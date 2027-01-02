  // 2.8.2 (owner): the phone's «Назад» closes the top window, step by step; in a battle it opens the pause; in the main menu the second press leaves the game.
  // Every tap adds one step to the browser's history (a step added without a tap is skipped by Chrome), «Назад» takes one off.
  { const H = window.history, MAX = 6;
    let at = (H.state && H.state.kapliBack) || 0, quiet = 0;
    const seen = el => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const tops = () => [...document.querySelectorAll('.modal, #nwOv, #raidTiers, #leagueRewardPreview, .apv, .theme-full-preview')].filter(seen)
      .map((el, i) => ({ el, i, z: +getComputedStyle(el).zIndex || 0 })).sort((a, b) => b.z - a.z || b.i - a.i).map(x => x.el);
    const card = () => $('overlay').hidden ? null : [...document.querySelectorAll('#overlay .card')].find(seen);
    const atMenu = () => { const c = card(); return !!c && c.id === 'menuCard' && !tops().length; };
    const push = () => { try { H.pushState({ kapliBack: at + 1 }, ''); at++; } catch (e) {} };
    function closeTop(el) {
      const open = () => el.isConnected && seen(el), x = [...el.querySelectorAll('.modal-x, [data-rt-x], #newsOk')].find(seen);   // #newsOk: the news has a button on every tile, so «one button» below never met it
      if (x) { x.click(); return; }
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); if (!open()) return;
      el.click(); if (!open()) return;   // a tap beside the window
      const b = [...el.querySelectorAll('button')].filter(seen); if (b.length === 1) b[0].click();   // «Понятно»; a window that asks for a choice stays
    }
    function back() {   // true: something was closed (or the press was used up); false: the free main menu
      const sp = $('splash'); if (document.querySelector('.lang-pick') || (sp && !sp.hidden && !sp.classList.contains('out'))) return true;
      if (window.kapliPickShut()) return true;
      if (tourI >= 0) { endTour(true); return true; }
      const t = tops(); if (t.length) { closeTop(t[0]); return true; }
      const pick = document.querySelector('.build-picker-menu:not([hidden])'); if (pick && seen(pick)) { pick.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
      const c = card();
      if (!c) { if (running && !paused && !dying) setPause(true); return true; }
      if (c.id === 'pauseCard') return true;   // the battle is not resumed by accident
      if (c.id === 'menuCard') return false;
      const b = c.id === 'resultCard' ? $('menuBtn') : c.querySelector(':scope > .card-back, .card-foot-back'); if (b) b.click();
      return true;
    }
    // Esc on a computer closes the top window too, also the ones that never listened to it. It waits until their own handlers are done and steps in only if nothing has closed.
    // The pause and the results stay: a battle is not resumed and a result is not skipped by accident.
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !e.isTrusted || e.repeat) return;
      if (tourI >= 0 || document.querySelector('dialog[open], .lang-pick, .build-picker-menu:not([hidden])')) return;
      const t = tops()[0], c = card();
      setTimeout(() => {
        if (t) { if (seen(t) && tops()[0] === t) closeTop(t); return; }
        if (!c || !seen(c) || tops().length || ['menuCard', 'pauseCard', 'resultCard'].includes(c.id)) return;
        const b = c.querySelector(':scope > .card-back, .card-foot-back'); if (b) b.click();
      }, 0);
    }, true);
    addEventListener('popstate', e => {
      at = (e.state && e.state.kapliBack) || 0;
      if (quiet) { quiet--; return; }
      let used = true; try { used = back(); } catch (er) { KapliErr.log(er, 'back'); }
      if (used) { if (!at) push(); return; }
      toast('Нажми «Назад» ещё раз, чтобы выйти из игры');
      if (at) { quiet++; H.go(-at); }   // the next press leaves
    });
    addEventListener('pointerup', e => { if (e.isTrusted) setTimeout(() => { if (at < (atMenu() ? 1 : MAX)) push(); }, 0); }, true);
  }
