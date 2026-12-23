// 2.7.9: the record's report must reach the server — the Net bridge once passed on only (mode, score) and dropped it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the end of a round sends the record with its report', () => {
  assert.match(read('js/game/06-abilities.js'), /Net\.submitRecord\(mode, score, recReport\(score, coins\)\)/);
});

test('the Net bridge passes the report on to the sender', () => {
  const net = read('js/game/14-net.js');
  assert.match(net, /submitRecord: \(m, v, det\) => \{ submitRecord\(m, v, det\); \}/, 'Net.submitRecord must hand «det» to submitRecord');
  assert.match(net, /async function submitRecord\(m, score, det\)/);
});

// 2.7.15 security fix: the report comes from the player's device and is shown to the staff, so nothing in it may reach the page as markup.
test('a report from the player is reduced to numbers and plain strings', () => {
  const net = read('js/game/14-net.js');
  assert.match(net, /\? recClean\(rec\.details\) : null/, 'recRepOpen must clean the report before using it');
  const src = net.match(/ {4}function recClean\(d\) \{[\s\S]*?\n {4}\}\n/)[0];
  const recClean = new Function(src + 'return recClean;')();
  const M = '<b>x</b>';
  const bad = recClean({ v: M, s: M, t: M, wall: M, peak: M, coins: M, lives: M, g: [M, 5], gs: M, ev: [[M, 'b', M, M], M], st: { kills: M }, ab: { a: M }, up: { a: M }, fps: M, slow: M, dev: { w: M, h: M, dpr: M } });
  for (const k of ['s', 't', 'wall', 'peak', 'coins', 'fps', 'slow']) assert.equal(bad[k], 0, k);
  assert.equal(bad.lives, null); assert.equal(bad.gs, 1); assert.deepEqual(bad.g, [0, 5]);
  assert.deepEqual(bad.ev, [[0, 'b', 0, M]]);
  assert.deepEqual([bad.st.kills, bad.ab.a, bad.up.a, bad.dev.w, bad.dev.h, bad.dev.dpr], [0, 0, 0, 0, 0, 0]);
  assert.doesNotThrow(() => recClean({ g: M, ev: 5, st: null, ab: [], dev: 1 }));
  const ok = { v: '2.7.15', s: 1200, r: false, t: 60, wall: 61, peak: 1300, coins: 5, lives: 2, g: [10, 1300], gs: 1, ev: [[5, 'b', 900, 'Громила']], st: { kills: 3 }, ab: { dash: 4 }, up: { speed: 2 }, skin: 'coral', ch: 'x', pet: 'y', arena: 'z', fps: 60, slow: 1, dev: { ua: 'UA', w: 915, h: 412, dpr: 2.63, q: 'high' } };
  assert.deepEqual(recClean(ok), ok, 'an honest report is shown unchanged');
});
