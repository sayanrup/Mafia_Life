/* ============================================================
   SECOND CHANCE - people who work for the family office

   s.house.office.staff = { ceo: null | { name, skill, does: 'ask' | 'all' },
     books: false, doctor: false }      paid out of the office's own money
   business b.noCeo: you keep this one for yourself. b.moves: what you did
   yourself this year, so nobody does it twice.
   ============================================================ */

const STAFF_PAY = { ceo: 90000, books: 35000, doctor: 45000 };
const CEO_SHARE = 0.02;
const staffOf = s => { const o = s.house && s.house.office; if (!o) return null; if (!o.staff) o.staff = { ceo: null, books: false, doctor: false }; return o.staff; };
const hasDoctor = s => !!(s.house && s.house.office && s.house.office.staff && s.house.office.staff.doctor);
const ceoFor = (s, b) => { const t = s.house && s.house.office && s.house.office.staff; return t && t.ceo && !(b && b.noCeo) ? t.ceo : null; };
const staffCost = s => { const t = staffOf(s); return t ? (t.ceo ? STAFF_PAY.ceo + Math.round(CEO_SHARE * s.person.biz.reduce((x, b) => x + (b.noCeo || !b.last ? 0 : Math.max(0, b.last.profit)), 0)) : 0) + (t.books ? STAFF_PAY.books : 0) + (t.doctor ? STAFF_PAY.doctor : 0) : 0; };
const officeShort = (s, k) => (s.house.office.money < STAFF_PAY[k] ? `The office needs ${fmtMoney(STAFF_PAY[k])} in it.` : null);

registerPopup('ceo_hire', s => {
  const o = s.house && s.house.office;
  if (!o) return null;
  if (!o.names) o.names = [0, 1, 2].map(i => { const g = pick(['male', 'female']); return { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, skill: [rand(45, 60), rand(60, 75), rand(70, 90)][i] }; });
  return { title: 'Who should run it all?', icon: '🧑‍💼', text: `${fmtMoney(STAFF_PAY.ceo)} a year, and 2% of what your businesses make. The office pays.`, options: o.names.map((n, i) => ({ label: n.name, icon: '🧑‍💼', desc: ['Cheerful. Has run a bakery, and a ferry.', 'Three companies, no scandals, one very good coat.', 'Has never once been late. Nobody knows what makes this person laugh.'][i], fx: [[`Judgement ${n.skill}`]], act: 'ceo_take', args: [i], locked: officeShort(s, 'ceo') })), close: 'Back' };
});
registerAct('ceo_take', (s, i) => { const o = s.house && s.house.office; const n = o && o.names && o.names[i]; if (!n || officeShort(s, 'ceo')) return null; staffOf(s).ceo = { name: n.name, skill: n.skill, does: 'ask' }; o.names = null; log(s, `${n.name} is chief executive of the family office.`, 'milestone'); return { ok: true, title: n.name, text: 'They asked for a desk, a door, and a list of everything that you own. It took all afternoon.' }; });
registerPopup('ceo', s => {
  const t = staffOf(s); const c = t && t.ceo;
  if (!c) return null;
  return { title: c.name, icon: '🧑‍💼', text: `Judgement ${c.skill}. Whatever you do yourself first, stays done your way.`, options: [
    { label: 'Only the decisions', icon: '🤔', desc: 'Every business has a question each year, and so do your companies. They answer the ones that you leave.', act: 'ceo_does', args: ['ask'], locked: c.does === 'ask' ? 'What they do now.' : null }, { label: 'Run everything', icon: '🗂️', desc: 'Decisions, the yearly moves, the stock and the training.', act: 'ceo_does', args: ['all'], locked: c.does === 'all' ? 'What they do now.' : null },
    ...s.person.biz.map(b => ({ label: b.noCeo ? `Hand over ${b.name}` : `Keep ${b.name} for yourself`, icon: BIZ_BY_ID[b.type].icon, desc: b.noCeo ? 'You run this one.' : `${c.name.split(' ')[0]} looks after it.`, act: 'ceo_biz', args: [b.id] })), { label: 'Let them go', icon: '👋', act: 'ceo_out' }], close: 'Back' };
});
registerAct('ceo_does', (s, k) => { const t = staffOf(s); if (!t || !t.ceo || !['ask', 'all'].includes(k)) return null; t.ceo.does = k; return { popup: 'ceo' }; });
registerAct('ceo_biz', (s, id) => { const b = bizById(s, id); if (!b) return null; b.noCeo = !b.noCeo; return { popup: 'ceo' }; });
registerAct('ceo_out', s => { const t = staffOf(s); if (!t || !t.ceo) return null; const n = t.ceo.name; t.ceo = null; return { ok: true, title: 'It is yours again', text: `${n} left with a plant, and a very firm handshake. All of the questions are on your desk.` }; });
registerAct('staff_books', s => { const t = staffOf(s); if (!t || (!t.books && officeShort(s, 'books'))) return null; t.books = !t.books; s.person.books.accountant = t.books ? 'office' : 'clerk'; return { ok: true, title: t.books ? 'Your own accountant' : 'Back to the high street', text: t.books ? 'She has taken the shoebox away. She held it at arm\'s length. You will never have to think about it again.' : 'A local accountant does it now. Two pencils.', stay: true }; });
registerAct('staff_doctor', s => { const t = staffOf(s); if (!t || (!t.doctor && officeShort(s, 'doctor'))) return null; t.doctor = !t.doctor; return { ok: true, title: t.doctor ? 'The family doctor' : 'No more house calls', text: t.doctor ? 'She came to the house, looked at all of you in turn, and wrote for a long time about your knee.' : 'She left you a list, underlined.', stay: true }; });

function renderStaff() {
  const o = G.house && G.house.office;
  if (!o) return '';
  const t = staffOf(G);
  return `<div class="card"><h2>Who works for you</h2><p class="small muted">The office pays them, out of its own money.</p>${staffCost(G) ? kvRow('They cost', `${fmtMoney(staffCost(G))} a year`) : ''}<div class="opts" style="margin-top:10px">
    ${optionButton({ label: t.ceo ? t.ceo.name : 'Hire a chief executive', icon: '🧑‍💼', desc: t.ceo ? (t.ceo.does === 'all' ? 'Runs your businesses.' : 'Takes the decisions that you leave.') : 'Takes your business decisions, if you want. Or runs all of it.', fx: t.ceo ? [] : [[`${fmtMoney(STAFF_PAY.ceo)} a year`, 'cost']], act: 'popup_open', args: [t.ceo ? 'ceo' : 'ceo_hire'], locked: t.ceo ? null : officeShort(G, 'ceo') })}
    ${optionButton({ label: t.books ? 'Your accountant: let her go' : 'Hire an accountant', icon: '🧾', desc: t.books ? 'She does your tax every year. You never have to file.' : 'Does your tax, every year, and finds nearly everything.', fx: t.books ? [] : [[`${fmtMoney(STAFF_PAY.books)} a year`, 'cost'], ['Gets back about 26%'], ['Very small risk']], act: 'staff_books', locked: t.books ? null : officeShort(G, 'books') })}
    ${optionButton({ label: t.doctor ? 'The family doctor: let her go' : 'Hire a family doctor', icon: '🩺', desc: t.doctor ? 'Looks after you, and everybody you love.' : 'Finds things early, treats them for nothing, and looks after the whole family.', fx: t.doctor ? [] : [[`${fmtMoney(STAFF_PAY.doctor)} a year`, 'cost'], ['Health +2 a year'], ['The family lives longer']], act: 'staff_doctor', locked: t.doctor ? null : officeShort(G, 'doctor') })}</div></div>`;
}

/* ---------------- What they do, once a year ---------------- */

// How good a reply looks to somebody who only looks at the business.
function replyWorth(r) {
  const v = fx => Object.entries(fx || {}).reduce((t, [k, x]) => t + ({ q: 1, f: 0.8, m: 0.6, s: 1, b: 4, c: -3, bank: 0.9, cash: 0.5, karma: 0.5, worker: 0.15, heat: -4 }[k] || 0) * x + (k === 'quit' ? -7 : k === 'stake' ? -60 : 0), 0);
  return v(r[2]) * Math.min(1, r[1]) + v(r[3]) * (1 - Math.min(1, r[1]));
}
// Runs before the year's books; what you did this year is already counted.
function freshHands(s, fn) { const u = s.used; const g = s.groupUsed; const jail = s.person.prison; s.used = {}; s.groupUsed = {}; s.person.prison = null; try { fn(); } finally { s.used = u; s.groupUsed = g; s.person.prison = jail; } }
function ceoYear(s) {
  let did = 0;
  for (const b of s.person.biz.slice()) {
    const c = runsItself(b) ? null : ceoFor(s, b); // a manager with a vision has it in hand
    if (c) {
      if (b.ask && DECISION_BY_ID[b.ask.id]) { const l = DECISION_BY_ID[b.ask.id].slice(4).map((r, i) => [i, replyWorth(r)]).sort((x, y) => y[1] - x[1]); if (ACTS.biz_answer(s, b.id, chance(0.35 + c.skill / 150) ? l[0][0] : pick(l)[0])) did++; }
      if (c.does === 'all') freshHands(s, () => {
        const mine = b.moves || [];
        const keep = bizCosts(b) * 0.08;
        const l = BIZ_BY_ID[b.type].actions.filter(a => !a[5].heat && !mine.includes(a[0])).sort((x, y) => y[4] - x[4]);
        for (const a of l.slice(0, Math.max(0, Math.min(BIZ_MOVES - mine.length, 1 + Math.round(c.skill / 22))))) if (b.cash - BIZ_BY_ID[b.type].price * a[3] / 100 * Math.pow(1.25, b.level - 1) > keep) { ACTS.biz_do(s, b.id, a[0]); did++; }
        if (!b.stocked) for (let i = 0; i < (BIZ_GOODS[b.type] || []).length; i++) if (b.cash - stockCost(b) * goodAt(b, i).x > keep) ACTS.biz_stock_buy(s, b.id, i);
        if (b.cash > bizCosts(b) * 0.1) ACTS.biz_staff(s, b.id, 'train');
      });
    }
    b.moves = [];
  }
  const c = ceoFor(s);
  if (c && s.corp) for (const x of controlled(s)) if (x.question !== null && x.question !== undefined) { const l = BOARD_QUESTIONS[x.question][1].map((o, i) => [i, (o[1].value || 0) + (o[1].cash || 0) * 100 + ((o[1].karma || 0) < -4 || o[1].heat ? -50 : 0)]).sort((p, q) => q[1] - p[1]); ACTS.corp_answer(s, x.id, l[0][0]); did++; }
  if (did) log(s, `${c.name} took ${did} decision${did > 1 ? 's' : ''} for you this year.`, 'career');
}
// The office lends a business the money for its bills, while there is somebody there to ask.
function officeCovers(s, b, need) { const o = s.house && s.house.office; if (!ceoFor(s, b) || o.money < need * 1.5) return false; o.money -= need; b.cash = 0; b.red = 0; log(s, `The family office paid ${fmtMoney(need)} of bills for ${b.name}.`, 'money'); return true; }
registerSystem({ id: 'officeceo', order: 51.8, init() {}, heir() {}, year(s) { ceoYear(s); } });
registerSystem({
  id: 'officestaff', order: 89.5, init() {}, migrate(s) { staffOf(s); },
  heir(o, ns) { const t = staffOf(ns); if (t && t.books) ns.person.books.accountant = 'office'; },
  year(s) {
    const t = staffOf(s);
    const p = s.person;
    if (!t) { if (p.books && p.books.accountant === 'office') p.books.accountant = 'clerk'; return; }
    const o = s.house.office;
    const due = staffCost(s);
    if (due > o.money) { if (due) log(s, 'The family office could not pay the people who work there. They have all gone home.', 'money'); Object.assign(t, { ceo: null, books: false, doctor: false }); if (p.books.accountant === 'office') p.books.accountant = 'clerk'; return; }
    o.money -= due;
    if (t.doctor && !p.prison) {
      if (p.stats.health < 90) adjust(s, { health: 2 });
      const found = [];
      for (const c of p.medical.conditions.slice()) { const d = CONDITIONS_BY_ID[c.id]; if (!d) continue; if (!c.known) { c.known = true; found.push(d.label.toLowerCase()); } if (c.treated) continue; if (d.treat !== 'cure') c.treated = true; else if (chance(d.success || 0.9)) p.medical.conditions = p.medical.conditions.filter(x => x !== c); }
      if (found.length) log(s, `The family doctor found it early: ${found.join(', ')}. She is looking after it.`, 'health');
    }
  }
});
