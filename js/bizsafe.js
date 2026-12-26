/* ============================================================
   SECOND CHANCE - a business in trouble, and the ones you have had

   A business never just disappears. When it cannot pay its bills and you
   cannot cover them, you are asked what to do (event biz_trouble), every
   year. Only after three such years does it go under, and then a screen
   says so. Every one that ends is kept in person.bizPast:
     [{ name, type, from, age, how, got }]
   ============================================================ */

const BIZ_ENDS = { sold: 'Sold', closed: 'You closed it', broke: 'It went under', voted: 'The owners voted you out', bid: 'Sold to a bidder', family: 'It went to somebody else in the family' };
function rememberBiz(s, b, how, got) {
  const p = s.person;
  p.bizPast = p.bizPast || [];
  p.bizPast.unshift({ name: b.name, type: b.type, years: b.years, age: p.age, how, got: Math.round(got || 0) });
  if (p.bizPast.length > 30) p.bizPast.pop();
  // Anything that you did not choose yourself is said out loud.
  if (how === 'broke' || how === 'voted') { p.bizNews = { name: b.name, how, why: b.last ? b.last.why : '', got: Math.round(got || 0) }; if (!s.eventQueue.includes('biz_gone')) s.eventQueue.push('biz_gone'); }
}
const bizInTrouble = s => (s.person.biz || []).filter(b => b.cash < 0).sort((a, b) => a.cash - b.cash)[0] || null;
const TROUBLE_YEARS = 3;

// Called once a year, after the bills (js/business.js). True when it has gone.
function billsDue(s, b) {
  const p = s.person;
  if (b.cash >= 0) { b.red = 0; return false; }
  if (b.listed) { rightsIssue(s, b); return false; }
  const need = -b.cash;
  if (p.money >= need) {
    p.money -= need; b.cash = 0; b.invested += need; b.red = 0; b.covered = need;
    log(s, `You covered ${fmtMoney(need)} for ${b.name} out of your own pocket.`, 'money');
    return false;
  }
  if (officeCovers(s, b, need)) return false;
  b.red = (b.red || 0) + 1;
  if (b.red >= TROUBLE_YEARS) {
    p.biz = p.biz.filter(x => x !== b);
    p.debt += Math.round(need * 0.4);
    adjust(s, { happiness: -15, stress: 10 });
    log(s, `${b.name} went under, after ${TROUBLE_YEARS} years without paying its bills.`, 'milestone');
    rememberBiz(s, b, 'broke', 0);
    return true;
  }
  b.cash = -Math.round(need * 1.08);
  log(s, `${b.name} cannot pay its bills. It owes ${fmtMoney(-b.cash)}.`, 'money');
  if (!s.eventQueue.includes('biz_trouble')) s.eventQueue.push('biz_trouble');
  return false;
}
const troubled = (s, c) => s.person.biz.find(b => b.id === c.id);
const settled = 'It had already been settled.';
const smallerCash = b => Math.round(BIZ_BY_ID[b.type].price * 0.4 * Math.pow(1.32, b.level - 2));
const BIZ_TROUBLE = {
  id: 'biz_trouble', milestone: true, minAge: 18, maxAge: 120,
  setup: s => { const b = bizInTrouble(s); return b ? { id: b.id, name: b.name, owe: -b.cash, left: TROUBLE_YEARS - b.red, credit: s.person.bank.credit, level: b.level } : { id: null, name: 'The business', owe: 0, left: 0, credit: 0, level: 1 }; },
  title: 'The red envelopes',
  text: (s, c) => (c.id ? `${c.name} owes ${fmtMoney(c.owe)}, and you do not have it. ${c.left > 1 ? 'You have two more years to put it right.' : 'This is the last year. If nothing changes, it will be gone by the next one.'}` : 'They have all been paid. You keep one, as a bookmark.'),
  choices: [
    { label: (s, c) => `Borrow ${fmtMoney(c.owe)}, and pay everybody`, cond: (s, c) => c.id && c.credit >= 420, effect: (s, c) => { const b = troubled(s, c); if (!b) return settled; s.person.debt += Math.round(-b.cash * 1.04); b.cash = Math.round(bizCosts(b) * 0.05); s.person.debt += b.cash; b.red = 0; return 'It is not gone. It is just somewhere else now, with your name on it.'; } },
    { label: 'Make it smaller', cond: (s, c) => c.id && c.level > 1, effect: (s, c) => { const b = troubled(s, c); if (!b || b.level < 2) return settled; b.cash += smallerCash(b); b.level--; b.morale = clamp(b.morale - 8, 0, 100); if (b.cash >= 0) b.red = 0; return `You let the upstairs go. ${b.name} is level ${b.level} now. ${b.cash >= 0 ? 'The bills are paid.' : `It still owes ${fmtMoney(-b.cash)}.`}`; } },
    { label: 'Cut everything that can be cut', cond: (s, c) => !!c.id, effect: (s, c) => { const b = troubled(s, c); if (!b) return settled; b.cost -= 6; b.morale = clamp(b.morale - 14, 0, 100); b.quality = clamp(b.quality - 6, 0, 100); b.cash += Math.round(bizCosts(b) * 0.12); if (b.cash >= 0) b.red = 0; return `There are no biscuits any more. ${b.cash >= 0 ? 'But the bills are paid.' : `It still owes ${fmtMoney(-b.cash)}.`}`; } },
    { label: 'Sell it, for what they will give', cond: (s, c) => !!c.id, effect: (s, c) => { const b = troubled(s, c); if (!b) return settled; const owe = -Math.min(0, b.cash); const got = Math.round((bizValue(Object.assign({}, b, { cash: 0 })) * 0.7 - owe) * b.own / 100); s.person.biz = s.person.biz.filter(x => x !== b); if (got >= 0) s.person.money += got; else s.person.debt += -got; rememberBiz(s, b, 'sold', got); log(s, `You sold ${b.name} to pay what it owed.`, 'milestone'); return got >= 0 ? `Everybody was paid, and ${fmtMoney(got)} was left for you.` : `It was not quite enough. You owe ${fmtMoney(-got)}.`; } },
    { label: 'Carry on, and hope', effect: (s, c) => (c.id ? 'You put them in a drawer. The drawer is quite full.' : 'Good.') }
  ]
};
const BIZ_GONE = {
  id: 'biz_gone', milestone: true, minAge: 18, maxAge: 120,
  setup: s => s.person.bizNews || { name: 'The business', how: 'broke', why: '', got: 0 },
  title: (s, c) => `${c.name} is gone`,
  text: (s, c) => (c.how === 'voted' ? `The other owners met without you. It took eleven minutes. Your part came to ${fmtMoney(c.got)}. You can see it under Work, Businesses, with the ones that you have had.` : `Three years of bills, and nothing to pay them with. The chairs were sold in lots of ten. ${c.why} You can see it under Work, Businesses, with the ones that you have had.`),
  choices: [{ label: 'Keep the sign', effect: s => { s.person.bizNews = null; adjust(s, { happiness: 2 }); return 'It is in the garage. It still lights up, if you hit it.'; } }, { label: 'Start again, one day', effect: s => { s.person.bizNews = null; adjust(s, { smarts: 2, stress: -4 }); return 'You wrote down everything that you would do differently. It was two pages, and mostly about chairs.'; } }]
};
for (const e of [BIZ_TROUBLE, BIZ_GONE]) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

function renderTrouble(b) {
  if (b.cash >= 0) return '';
  return `<div class="opts">${optionButton({ label: `It owes ${fmtMoney(-b.cash)}`, icon: '🧧', desc: `Year ${b.red || 1} of ${TROUBLE_YEARS}. Put money in, or it goes under.`, act: 'popup_open', args: ['biz_money', b.id] })}</div>`;
}
function renderBizPast(s) {
  const l = s.person.bizPast || [];
  if (!l.length) return '';
  return `<div class="card"><h2>Businesses you have had</h2>${l.map(x => kvRow(`${esc(x.name)}, ${BIZ_BY_ID[x.type] ? BIZ_BY_ID[x.type].name.toLowerCase() : 'business'}`, `${BIZ_ENDS[x.how] || 'Gone'}, at ${x.age}${x.got > 0 ? ` for ${shortMoney(x.got)}` : ''}`)).join('')}</div>`;
}
registerSystem({ id: 'bizsafe', order: 52.5, init(s) { s.person.bizPast = []; }, migrate(s) { s.person.bizPast = s.person.bizPast || []; }, heir(o, ns) { ns.person.bizPast = ns.person.bizPast || []; } });

/* ---------------- A full-time job and day classes, both at once ----------------
   Other rules stop this; if it happens anyway (an offer, a contract, an old save), you choose. */
const STUDY_CLASH = {
  id: 'study_clash', milestone: true, minAge: 16, maxAge: 120, title: 'Two places at nine o\'clock',
  text: 'You work full time, and your classes are in the daytime. You cannot be in both.',
  choices: [
    { label: 'Move to night school', effect: s => { if (dayStudent(s)) studyMode(s, 'night'); return 'One year longer, and very good coffee.'; } }, { label: 'Move online', cond: s => !NO_ONLINE.includes(s.person.education.program), effect: s => { if (dayStudent(s)) studyMode(s, 'online'); return 'Your professor is a small square now.'; } },
    { label: 'Leave the course', effect: s => { const e = s.person.education; if (e.enrolled === 'college') { e.enrolled = null; if (!e.program) e.major = null; e.program = null; } return 'You gave back the library card. It had never been used.'; } }]
};
const dayStudent = s => s.person.education.enrolled === 'college' && !s.person.education.evening;
EVENTS.push(STUDY_CLASH); EVENTS_BY_ID.study_clash = STUDY_CLASH;
registerSystem({ id: 'study_clash', order: 88, init() {}, heir() {}, year(s) { if (worksFull(s) && dayStudent(s) && !s.eventQueue.includes('study_clash')) s.eventQueue.unshift('study_clash'); } });
