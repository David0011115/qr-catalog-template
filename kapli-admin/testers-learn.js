'use strict';
// «Тренировка» на «Тестировщиках»: the owner goes the whole way with an invented tester. The screens are the real ones (testers.js), the base is this file: it lives in memory, nothing is sent, copied or kept.
// make(jobs of tester-data.js) gives rpc with the names of 072-testers.sql and the steps. A step is done when the thing itself is done, so the order cannot be lost.
window.TLEARN = { make(tasks) {
  const now = () => new Date().toISOString(), L = { give: [], jobs: [], people: [], reports: [], need: {}, linked: false, phone: false, read: false }, P = () => L.people[0], copy = v => JSON.parse(JSON.stringify(v));
  const S = [
    ['plus', 'Назначь человека', 'Нажми «Назначить». Ник уже вписан, это выдуманный игрок.', 'Испытательный срок можно снять сразу или потом. Нажми кнопку внизу.', () => !!P()],
    ['send', 'Отправь ему ссылку', 'Нажми «Ссылка». По-настоящему ты вставишь её в личное сообщение человеку.', '', () => L.linked],
    ['shield', 'Открой его телефон', 'Он вошёл, и сверху появилась строка «Новый телефон». Нажми на неё.', 'Нажми «Открыть» рядом с телефоном. Незнакомый телефон не открывай: спроси человека, его ли он.', () => L.phone],
    ['pick', 'Дай задание', 'Он принял обязанности. Нажми «Дать задания». Шаги в них уже написаны, ты только выбираешь.', 'Нажми на название, чтобы увидеть шаги. Потом «Дать» и «Отправить».', () => L.jobs.length > 0],
    ['eye', 'Прочитай ответы', 'Он всё проверил. Нажми на его ник в списке «В роли».', 'Ниже «Ответы». Нажми на задание: видно каждый шаг. Потом вернись назад.', () => L.read],
    ['flag', 'Разбери поломку', 'Сверху строка «Новая поломка». Открой её.', 'Нажми «Передать Claude». По-настоящему текст скопируется, и ты вставишь его в чат.', () => L.reports.some(r => r.status !== 'new')],
    ['user', 'Сними с роли', 'Это бывает редко, но знать нужно. Открой его карточку.', 'Самая нижняя строка, «Снять с роли…». Нужны пункт правил и причина, человек их увидит.', () => P().state === 'ended'],
  ];
  const F = {
    list: () => L,
    set: b => { if (b.p_need) L.need = b.p_need; if (b.p_jobs) { L.jobs = Object.keys(b.p_jobs); const v = L.jobs[0], n = v && tasks[v].s.length, p = P(); if (v && p && p.state === 'ok' && !p.answers.length) {
      p.answers = tasks[v].s.map((s, i) => ({ ver: v, step: i, k: i === n - 1 ? 'n' : 'y', text: i === n - 1 ? 'Нажимаю, ничего не происходит' : '', at: now() }));
      L.reports = [{ id: 1, nick: p.nick, ver: v, step: n - 1, text: 'Нажимаю, ничего не происходит', how: 'Открыть игру и сделать этот шаг, так каждый раз', info: 'Android 14, Chrome', status: 'new', reply: '', at: now(), pics: 0 }]; } } return true; },
    grant: b => { if (P() && P().state !== 'ended') return 'already'; L.people = [{ id: 'd', nick: b.p_nick, by: '', state: 'new', granted_at: now(), freeze_at: new Date(Date.now() + 3 * 864e5).toISOString(), trial_until: b.p_trial ? new Date(Date.now() + b.p_trial * 864e5).toISOString() : null, accepted_at: null, devices: [], answers: [] }]; return 'ok'; },
    device: b => { const p = P(), q = p.devices[0]; q.status = b.p_ok ? 'ok' : 'off'; if (b.p_ok) { L.phone = true; p.state = 'ok'; p.accepted_at = now(); p.freeze_at = null; } return true; },
    act: b => { const p = P(); if (b.p_act === 'off') Object.assign(p, { state: 'ended', how: 'off', point: b.p_point, why: b.p_text, ended_at: now(), devices: [] }); else if (b.p_act === 'trial') p.trial_until = b.p_days ? new Date(Date.now() + b.p_days * 864e5).toISOString() : null; else if (b.p_act === 'more') p.freeze_at = new Date(Date.now() + 3 * 864e5).toISOString(); return true; },
    report: b => { L.reports[0].status = b.p_status; return true; },
    pics: () => [],
  };
  return { L, steps: S, at: () => { const i = S.findIndex(s => !s[4]()); return i < 0 ? S.length : i; }, signed: () => true, leave() {}, rpc: async (n, b = {}) => copy(F[n.slice(6)](b)),
    link() { const p = P(); if (!p || p.state === 'ended') return false; L.linked = true; if (!p.devices.length) p.devices = [{ id: 1, name: 'Android 14, Chrome', status: 'wait', at: now() }]; return true; } };
} };
