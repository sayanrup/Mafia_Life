/* ============================================================
   SECOND CHANCE - dynasty: who comes after you
   The will, tax, the family trust, the funeral, the timeline, and
   continuing as a child, grandchild, sibling, niece or nephew.

   person.will = { mode: 'equal'|'most'|'all', heirId, charity: 0-0.25,
     guardianId, letter, homes: { homeId: personId } }
   person.trust = null | { money, rule: 18|25|'degree' }
   person.trustFund = null | { money, rule, from }   (what you will get)
   person.moods = [happiness at each age]
   Children and siblings have families: people with role 'grandchild'
   or 'nibling' and a parentId.
   ============================================================ */

const HEIR_KINDS = { child: ['child', 1], grandchild: ['grandchild', 0.9], sibling: ['brother or sister', 0.6], nibling: ['niece or nephew', 0.4] };
const DEATH_FREE = 1000000;
const DEATH_TAX = 0.35;
const TRUST_TAX = 0.15;

function heirCandidates(s) {
  return Object.keys(HEIR_KINDS).flatMap(r => livingPeople(s, r).filter(n => n.age < 78));
}
// Who inherits if nobody says otherwise: the closest kind of relative you have.
function inheritorsOf(s) {
  for (const r of Object.keys(HEIR_KINDS)) { const l = livingPeople(s, r); if (l.length) return l; }
  return [];
}
function willOf(s) { return Object.assign({ mode: s.person.will && s.person.will.heirId ? 'most' : 'equal', heirId: null, charity: 0, guardianId: null, letter: null, homes: {} }, s.person.will || {}); }

// What one person gets: { cut, tax, contested }. `cut` is a share of everything.
function inheritance(s, n) {
  const w = willOf(s);
  const list = inheritorsOf(s);
  const inLine = list.some(x => x.id === n.id);
  const count = list.length + (inLine ? 0 : 1);
  const named = w.heirId && list.some(x => x.id === w.heirId);
  let cut = 1 / count;
  let contested = false;
  if (named && inLine && list.length > 1) {
    if (w.mode === 'most') cut = n.id === w.heirId ? 0.6 : 0.4 / (list.length - 1);
    if (w.mode === 'all') {
      // Somebody close who was left with nothing goes to a lawyer.
      contested = list.some(x => x.id !== w.heirId && x.closeness >= 25);
      cut = n.id === w.heirId ? (contested ? 0.85 : 1) : (contested ? 0.15 / (list.length - 1) : 0);
    }
  }
  cut *= (1 - w.charity) * (HEIR_KINDS[n.role] || ['', 1])[1];
  const value = Math.max(0, netWorth(s) - officeWorth(s)) * cut;
  return { cut, value, tax: Math.round(Math.max(0, value - DEATH_FREE) * DEATH_TAX), contested };
}
// Used by the other systems while an heir takes over (set in continueAsHeir).
function heirCut(oldS) { return oldS.inherit ? oldS.inherit.cut : 1; }
function heirEvery(oldS) { return Math.max(1, Math.min(9, Math.round(1 / Math.max(0.1, heirCut(oldS))))); }
function heirGetsHome(oldS, h, i) {
  const to = willOf(oldS).homes[h.id];
  if (to && oldS.people.some(n => n.id === to && n.alive)) return to === oldS.inherit.id;
  return i % heirEvery(oldS) === 0;
}

/* ---------------- Continue as somebody else ---------------- */

const KIN_WORD = { child: 'child', grandchild: 'grandchild', sibling: 'sibling', nibling: 'family' };
function continueAsHeir(s, id) {
  const old = s.person;
  const heir = s.people.find(n => n.id === id && n.alive && HEIR_KINDS[n.role]);
  if (!heir) return null;
  const plan = Object.assign({ id }, inheritance(s, heir));
  const worth = netWorth(s);
  s.lineage.push({ name: fullName(old), born: old.birthYear, died: s.year, age: old.age, cause: old.cause, netWorth: worth, job: old.job ? jobTitle(old.job) : old.retired ? 'Retired' : 'None', children: heirsOf(s).length, look: old.look, milestones: Object.keys(old.miles || {}).length });

  const ns = {
    version: SAVE_VERSION, generation: (s.generation || 1) + 1, year: s.year,
    person: freshPlayer({ first: heir.first, last: heir.last, gender: heir.gender, age: heir.age, city: old.city, background: worth > 500000 ? 'wealthy' : worth > 80000 ? 'middle' : worth > 5000 ? 'working' : 'poor', birthYear: s.year - heir.age }),
    people: [], log: [], used: {}, groupUsed: {}, pendingEvent: null, eventQueue: [], eventHistory: {}, jobBoard: [], lineage: s.lineage, familyWealth: 0, banner: null, journal: ''
  };
  const p = ns.person;
  // They take after the family a little, and after how close you were.
  p.iq = clamp(Math.round((p.iq + (old.iq || 100)) / 2 + rand(-8, 8)), 70, 145);
  if (p.age >= 8) p.flags.iqKnown = true;
  for (const k of ['smarts', 'looks', 'creative']) p.stats[k] = clamp(Math.round((p.stats[k] + (old.stats[k] || 30)) / 2 + rand(-8, 8)), 5, 95);
  // A child you raised brings what you gave them.
  const kid = heir.role === 'child' ? heir.kid : null;
  if (kid) { for (const k of ['smarts', 'creative', 'fitness', 'looks']) p.stats[k] = clamp(kid.st[k], 5, 97); p.stats.crime = kid.st.street; p.stats.karma = clamp(35 + Math.round(kid.up / 3), 5, 95); p.stats.happiness = kid.st.joy; }
  else if (heir.role === 'child') p.stats.happiness = clamp(Math.round(p.stats.happiness + (heir.closeness - 50) / 4), 20, 100);
  p.money = Math.round(Math.max(0, old.money - old.debt) * plan.cut);

  if (old.crime && old.crime.state) {
    p.crime.inherit = { state: old.crime.state, dirtyCash: old.crime.state.player.cash.dirty, from: old.first };
    log(ns, `${old.first}'s criminal operation is still out there, waiting for someone to take it over.`, 'crime');
  }

  // The family, seen from where they stand.
  const alive = s.people.filter(n => n.alive && n.id !== heir.id);
  const add = (n, role, lo, hi) => ns.people.push(Object.assign({}, n, { role, closeness: lo === undefined ? n.closeness : rand(lo, hi) }));
  const asParent = n => (n.gender === 'male' ? 'father' : 'mother');
  if (heir.role === 'child') {
    for (const n of alive) {
      if (n.role === 'spouse' || n.role === 'partner') add(n, asParent(n), 55, 90);
      else if (n.role === 'child') add(n, 'sibling', 45, 85);
      else if (n.role === 'grandchild') add(n, n.parentId === heir.id ? 'child' : 'nibling', n.parentId === heir.id ? 60 : 35, n.parentId === heir.id ? 95 : 65);
    }
  } else if (heir.role === 'sibling') {
    for (const n of alive) {
      if (n.role === 'mother' || n.role === 'father' || n.role === 'sibling') add(n, n.role, 40, 85);
      else if (n.role === 'child') add(n, 'nibling', 35, 65);
      else if (n.role === 'nibling') add(n, n.parentId === heir.id ? 'child' : 'nibling', 45, 90);
    }
  } else {
    for (const n of alive) {
      if (n.id === heir.parentId) add(n, asParent(n), 55, 92);
      else if (n.role === heir.role && n.parentId === heir.parentId) add(n, 'sibling', 45, 85);
    }
  }
  adultStart(ns, kid);
  const word = { child: `child of ${old.first}`, grandchild: `${old.first}'s grandchild`, sibling: `${old.first}'s ${roleLabel(heir).toLowerCase()}`, nibling: `${old.first}'s ${roleLabel(heir).toLowerCase()}` }[heir.role];
  log(ns, `You are ${fullName(heir)}, ${word}. Generation ${ns.generation} begins at age ${heir.age}.`, 'milestone');
  if (p.money > 0) log(ns, `You inherited ${fmtMoney(p.money)} from ${old.first}.`, 'money');
  if (plan.contested) log(ns, 'The will went to court. It took a year, and two of you no longer speak.', 'family');
  p.childId = heir.id;

  s.inherit = plan;
  runHook('heir', s, ns);
  delete s.inherit;

  // The state takes its share from cash, then savings. What is left is a debt.
  if (plan.tax > 0) {
    let due = plan.tax;
    const cash = Math.min(p.money, due); p.money -= cash; due -= cash;
    const sav = Math.min(p.bank.savings, due); p.bank.savings -= sav; due -= sav;
    p.debt += due;
    log(ns, `Inheritance tax: ${fmtMoney(plan.tax)}.${due > 0 ? ` You still owe ${fmtMoney(due)} of it.` : ''}`, 'money');
  }
  const t = old.trust;
  if (t && t.money > 0) { p.trustFund = { money: Math.round(t.money * plan.cut), rule: t.rule, from: old.first }; log(ns, `${old.first} left you ${fmtMoney(p.trustFund.money)} in a trust. ${TRUST_RULES[t.rule]}`, 'money'); }
  const w = willOf(s);
  if (w.letter !== null && LETTERS[w.letter]) { log(ns, `There was a letter. ${LETTERS[w.letter][1]}`, 'family'); adjust(ns, LETTERS[w.letter][2]); }
  if (p.age < 18) {
    const g = s.people.find(n => n.id === w.guardianId && n.alive);
    if (g && !ns.people.some(n => ['mother', 'father'].includes(n.role))) { const x = ns.people.find(n => n.id === g.id); if (x) x.closeness = clamp(x.closeness + 20, 0, 100); else ns.people.push(Object.assign({}, g, { role: asParent(g), closeness: 70 })); adjust(ns, { happiness: 6 }); log(ns, `${g.first} took you in, as ${old.first} had asked.`, 'family'); }
  }
  // Unspent family money is not taxed: it was never yours alone.
  adultJob(ns, kid);
  p.look = lookFor(heir);
  refreshJobBoard(ns);
  return ns;
}

// Grown heirs have already lived: school, perhaps a degree, a home, a job.
function adultStart(ns, kid) {
  const p = ns.person;
  const e = p.education;
  if (p.age >= 18) p.housing = p.age < 24 && parents(ns).length ? 'parents' : 'renting';
  if (p.age >= 5 && p.age < 18) { e.enrolled = p.age >= 14 ? 'high' : 'primary'; e.grades = clamp(Math.round(p.stats.smarts * 0.8 + 10), 5, 95); }
  if (p.age >= 18) { e.level = 'highschool'; e.grades = clamp(Math.round(p.stats.smarts * 0.7 + 20), 20, 95); }
  if (kid && p.age < 18 && p.age >= 5) e.grades = kid.grades;
  if (p.age >= 22 && (kid ? kid.college : p.stats.smarts >= 45 && chance(0.6))) { e.level = 'college'; const want = kid && kid.careerId ? CAREERS_BY_ID[kid.careerId].majors : null; e.major = want ? pick(want) : pick(MAJORS.filter(m => !['electrics', 'building', 'motor', 'culinary'].includes(m.id))).id; e.degreeGrade = clamp(p.stats.smarts + rand(-12, 12), 45, 98); e.place = p.stats.smarts > 75 ? 'city' : 'state'; }
}
function adultJob(ns, kid) {
  const p = ns.person;
  if (p.age < 20 || p.job || p.retired || !chance(0.85)) return;
  const fits = CAREERS.filter(c => !jobBlockers(ns, c).length && !(c.oldest && p.age > c.oldest));
  const mine = fits.filter(c => (c.majors || []).includes(p.education.major));
  const c = kid && kid.careerId ? CAREERS_BY_ID[kid.careerId] : pick(mine.length ? mine : fits.length ? fits : [CAREERS_BY_ID.retail]);
  const years = Math.max(0, p.age - (p.education.level === 'college' ? 22 : 18));
  if (p.age >= 68) { p.retired = true; p.pension = 18000; return; }
  p.job = freshJob(c, { level: kid ? Math.min(kid.level, 4) : clamp(Math.floor(years / 6), 0, 3), years: Math.min(years, 8) });
  p.careerYears = { [c.id]: years };
  p.workYears = years;
  notePeak(p);
  p.money += Math.min(60000, years * 1500);
}

/* ---------------- The will ---------------- */

const LETTERS = [
  ['Say you are proud', 'It said "I was proud of you every single day", and then something about the boiler.', { happiness: 12 }],
  ['Give advice', 'It was four pages of advice. Three of them were good.', { smarts: 3, happiness: 4 }],
  ['Say sorry', 'It said sorry, properly, for the thing neither of you ever mentioned.', { happiness: 6, stress: -10 }],
  ['A recipe, and nothing else', 'It was the recipe for the soup. No other words. It was enough.', { happiness: 8, creative: 3 }]
];
function saveWill(s, x) { s.person.will = Object.assign(willOf(s), x); }
registerPopup('will', s => {
  const w = willOf(s);
  const list = inheritorsOf(s);
  if (s.person.age < 18) return { title: 'Your will', icon: '📜', text: 'You own a bicycle and some opinions. Come back at 18.' };
  if (!list.length) return { title: 'Your will', icon: '📜', text: 'There is nobody to leave it to yet.' };
  const main = list.find(n => n.id === w.heirId);
  const guard = s.people.find(n => n.id === w.guardianId && n.alive);
  const split = !main || w.mode === 'equal' ? 'Equal shares' : w.mode === 'most' ? `Most to ${esc(main.first)}` : `Everything to ${esc(main.first)}`;
  const rows = list.map(n => { const x = inheritance(s, n); return kvRow(`${esc(n.first)}, ${roleLabel(n).toLowerCase()}`, `${Math.round(x.cut * 100)}%, ${shortMoney(x.value - x.tax)}`); }).join('');
  const go = (label, icon, desc, id, locked) => ({ label, icon, desc, act: 'popup_open', args: [id], locked });
  return { title: 'Your will', icon: '📜', text: `The first ${fmtMoney(DEATH_FREE)} each person gets is free of tax. After that the state takes 35%.`, html: rows + '<div style="height:10px"></div>', options: [
    go('Who gets what', '👪', split, 'will_split', list.length < 2 ? `It all goes to ${esc(list[0].first)}.` : null),
    go('Homes', '🏠', `${Object.keys(w.homes).length} promised to somebody.`, 'will_homes', s.person.homes.length ? null : 'You own none.'),
    go('A charity', '🕊️', w.charity ? `${Math.round(w.charity * 100)}% goes to charity.` : 'Nothing yet.', 'will_charity'),
    go('Who looks after the children', '🧸', guard ? esc(fullName(guard)) : 'Nobody named.', 'will_guard', list.some(n => n.age < 18) ? null : 'Nobody is under 18.'),
    go('A letter', '✉️', w.letter === null ? 'Not written.' : LETTERS[w.letter][0], 'will_letter')] };
});
registerPopup('will_split', s => {
  const list = inheritorsOf(s);
  const w = willOf(s);
  return { title: 'Who gets what', icon: '👪', text: 'Anybody close to you who gets nothing may go to court.', options: [{ label: 'Equal shares', icon: '⚖️', act: 'will_set', args: ['equal', null], locked: w.mode === 'equal' ? 'Your will says this.' : null }].concat(...list.map(n => [
    { label: `Most to ${esc(n.first)}`, icon: '⭐', desc: '60%. The others share the rest.', act: 'will_set', args: ['most', n.id], locked: w.mode === 'most' && w.heirId === n.id ? 'Your will says this.' : null },
    { label: `Everything to ${esc(n.first)}`, icon: '👑', act: 'will_set', args: ['all', n.id], locked: w.mode === 'all' && w.heirId === n.id ? 'Your will says this.' : null }])), close: 'Back' };
});
registerAct('will_set', (s, mode, id) => { saveWill(s, { mode, heirId: id }); return { popup: 'will' }; });
registerPopup('will_homes', s => ({ title: 'Homes', icon: '🏠', text: 'Homes nobody is promised are shared out.', options: s.person.homes.filter(h => !h.co).map(h => { const n = s.people.find(x => x.id === willOf(s).homes[h.id]); return { label: esc(h.name), icon: '🏠', desc: n ? `Goes to ${esc(n.first)}.` : 'Promised to nobody.', act: 'popup_open', args: ['will_home', h.id] }; }), close: 'Back' }));
registerPopup('will_home', (s, id) => { const h = homeById(s, id); return h && { title: esc(h.name), icon: '🏠', options: inheritorsOf(s).map(n => ({ label: esc(fullName(n)), icon: '🔑', act: 'will_home_set', args: [id, n.id] })).concat([{ label: 'Nobody in particular', icon: '⚖️', act: 'will_home_set', args: [id, null] }]) }; });
registerAct('will_home_set', (s, id, to) => { const homes = Object.assign({}, willOf(s).homes); if (to) homes[id] = to; else delete homes[id]; saveWill(s, { homes }); return { popup: 'will_homes' }; });
registerPopup('will_charity', () => ({ title: 'A charity', icon: '🕊️', text: 'It counts toward your legacy.', options: [[0, 'Nothing'], [0.05, 'A twentieth'], [0.1, 'A tenth'], [0.25, 'A quarter']].map(([v, l]) => ({ label: l, icon: '🕊️', act: 'will_charity_set', args: [v] })) }));
registerAct('will_charity_set', (s, v) => { saveWill(s, { charity: v }); return { popup: 'will' }; });
registerPopup('will_guard', s => ({ title: 'Who looks after them?', icon: '🧸', text: 'If you are gone before they are grown.', options: s.people.filter(n => n.alive && n.age >= 21 && ['spouse', 'partner', 'sibling', 'friend', 'mother', 'father', 'child'].includes(n.role)).sort((a, b) => b.closeness - a.closeness).slice(0, 8).map(n => ({ label: esc(fullName(n)), icon: '🧸', desc: `${roleLabel(n)}, ${n.age}. Bond ${Math.round(n.closeness)}.`, act: 'will_guard_set', args: [n.id] })) }));
registerAct('will_guard_set', (s, id) => { saveWill(s, { guardianId: id }); return { popup: 'will' }; });
registerPopup('will_letter', () => ({ title: 'A letter', icon: '✉️', text: 'They will read it once, and then keep it for forty years.', options: LETTERS.map((l, i) => ({ label: l[0], icon: '✉️', act: 'will_letter_set', args: [i] })) }));
registerAct('will_letter_set', (s, i) => { saveWill(s, { letter: i }); return { popup: 'will' }; });

/* ---------------- The family trust ---------------- */

const TRUST_RULES = { 18: 'It opens when you are 18.', 25: 'It opens when you are 25.', degree: 'It opens when you finish college.' };
registerPopup('trust', s => {
  const p = s.person;
  const t = p.trust;
  const o = [0.1, 0.25, 0.5].map(f => { const v = Math.floor(p.money * f / 1000) * 1000; return { label: `Put in ${fmtMoney(v)}`, icon: '📥', desc: `${fmtMoney(v * (1 - TRUST_TAX))} reaches the trust after 15% tax.`, act: 'trust_put', args: [v], locked: p.age < 21 ? 'Needs age 21.' : usedThisYear(s, 'trust') ? 'Once a year.' : !t && v < 100000 ? 'The first payment must be $100,000 or more.' : v < 1000 ? 'You have nothing to put in.' : null }; });
  return { title: 'Family trust', icon: '🏛️', text: `Money for whoever comes next. It grows by 4% a year, and is taxed now at 15%, not later at 35%.${t ? '' : ' You cannot take it back.'}`, html: t ? kvRow('In the trust', fmtMoney(t.money)) + kvRow('Rule', TRUST_RULES[t.rule].replace('you are', 'they are').replace('you finish', 'they finish')) + '<div style="height:10px"></div>' : '', options: o.concat(t ? [[18, 'Open it at 18'], [25, 'Open it at 25'], ['degree', 'Open it after college']].map(([r, l]) => ({ label: l, icon: '🗝️', act: 'trust_rule', args: [r], locked: t.rule === r ? 'The rule now.' : null })) : []) };
});
registerAct('trust_put', (s, v) => {
  const p = s.person;
  if (!(v >= 1000) || p.money < v || p.age < 21 || usedThisYear(s, 'trust') || (!p.trust && v < 100000)) return null;
  markUsed(s, 'trust');
  p.money -= v;
  if (!p.trust) { p.trust = { money: 0, rule: 25 }; log(s, 'You set up a family trust.', 'milestone'); }
  p.trust.money += Math.round(v * (1 - TRUST_TAX));
  return { popup: 'trust' };
});
registerAct('trust_rule', (s, r) => { if (!s.person.trust || !TRUST_RULES[r]) return null; s.person.trust.rule = r; return { popup: 'trust' }; });

/* ---------------- Every year ---------------- */

registerSystem({
  id: 'dynasty', order: 89,
  init(s) { Object.assign(s.person, { trust: null, trustFund: null, moods: [] }); },
  migrate(s) { const p = s.person; if (p.trust === undefined) p.trust = null; if (p.trustFund === undefined) p.trustFund = null; p.moods = p.moods || []; },
  heir(oldS, ns) { Object.assign(ns.person, { trust: null, trustFund: null, moods: [] }); },
  year(s) {
    const p = s.person;
    p.moods.push(Math.round(p.stats.happiness));
    if (p.trust) p.trust.money = Math.round(p.trust.money * 1.04);
    const f = p.trustFund;
    if (f) {
      f.money = Math.round(f.money * 1.04);
      if (f.rule === 'degree' ? p.education.level === 'college' : p.age >= f.rule) { p.money += f.money; p.trustFund = null; log(s, `${f.from}'s trust opened. ${fmtMoney(f.money)} is yours.`, 'money'); }
    }
    // Your children and your brothers and sisters have families of their own.
    for (const n of s.people.slice()) {
      if (!n.alive || !['child', 'sibling'].includes(n.role) || n.age < 23 || n.age > 43) continue;
      const theirs = s.people.filter(x => x.parentId === n.id).length;
      const mine = n.role === 'child';
      if (theirs >= (mine ? 3 : 2) || s.people.length > 45 || !chance(mine ? 0.085 : 0.05)) continue;
      const g = pick(['male', 'female']);
      const baby = addPerson(s, mine ? 'grandchild' : 'nibling', { gender: g, first: firstNameFor(g), last: n.last, age: 0, closeness: mine ? rand(45, 65) : rand(25, 45) });
      baby.parentId = n.id;
      log(s, `${n.first} had a baby, ${baby.first}. You are ${mine ? 'a grandparent' : 'an aunt, an uncle, or something in between'}.`, 'family');
      if (mine) { adjust(s, { happiness: 6 }); if (!s.pendingEvent && !s.eventQueue.includes('grandchild') && theirs === 0) s.eventQueue.push('grandchild'); }
    }
  }
});
OPENERS.push(O('g1', 'grandchild', 40, 99, 'great good', 'has a tooth out, and wants to know if you ever had teeth.'), O('g2', 'grandchild', 40, 99, 'flat good', 'asks what there was before telephones, and does not believe you.'), O('g3', 'grandchild', 40, 99, 'low upset', 'would rather tell you than tell their parents.'), O('g4', 'grandchild', 55, 99, 'good great', 'has your laugh. Everybody in the room noticed at once.'),
  O('n1', 'nibling', 18, 99, 'great good', 'thinks you are the interesting one in the family.'), O('n2', 'nibling', 18, 99, 'low flat', 'needs somewhere to sleep, and please do not ring home.'), O('n3', 'nibling', 18, 99, 'upset good', 'wants a story about their parent, a bad one.'));

/* ---------------- Funeral and timeline ---------------- */

const FUNERAL_LINES = {
  high: ['"I kept picking up the phone all week."', '"I still have the coat."', '"Best person I ever argued with."', '"I was going to visit on Sunday."', '"Nobody else laughed at that joke."'],
  mid: ['"We had some good years."', '"They always remembered my birthday, a week late."', '"I should have rung."', '"They once lent me a ladder. I still have it."'],
  low: ['"I came for the sandwiches, and I am not ashamed."', '"Well. That is that."', '"I wanted to be sure."']
};
function renderFuneral() {
  const p = G.person;
  const came = G.people.filter(n => n.alive && n.closeness >= (n.role === 'ex' ? 45 : 22) && n.age >= 4).sort((a, b) => b.closeness - a.closeness);
  const extra = Math.max(0, Math.round((p.stats.karma - 30) / 4 + (p.workYears || 0) / 4 + p.biz.length * 5 + homesBuilt(G) / 25));
  const spoken = new Set();
  const line2 = (band, from) => { const l = FUNERAL_LINES[band]; for (let k = 0; k < l.length; k++) { const x = l[(from + k) % l.length]; if (!spoken.has(x)) { spoken.add(x); return x; } } return null; };
  const said = came.slice(0, 6).map(n => {
    const m = (n.memories || [])[(n.memories || []).length - 1];
    const line = m ? `"I keep thinking about ${m.text}."` : line2(n.closeness >= 70 ? 'high' : n.closeness >= 40 ? 'mid' : 'low', hashId(n.id));
    if (!line) return '';
    return `<div class="item"><span class="avatar" style="width:38px;height:38px">${renderAvatar(lookFor(n), n.age, hashId(n.id) % 6)}</span><div class="item-info"><div class="muted small">${esc(n.first)}, ${roleLabel(n).toLowerCase()}</div><div class="quote">${esc(line)}</div></div></div>`;
  }).join('');
  const total = came.length + extra;
  return `<div class="card"><h2>The funeral</h2><p class="small muted" style="margin:0">${total === 0 ? 'Nobody came. The organist played it all anyway.' : total === 1 ? 'One person came, and stayed to the end.' : `${total} people came. ${total > 40 ? 'Some of them had to stand.' : total > 12 ? 'They ran out of cups.' : 'It was small, and nobody hurried.'}`}</p>${said}</div>`;
}
function timelineRows(s) {
  const seen = new Set();
  return s.log.filter(e => e.tag === 'milestone' && !/^You are now a|^Milestone:/.test(e.text)).filter(e => !seen.has(e.age) && seen.add(e.age));
}
function renderTimeline() {
  const p = G.person;
  const ages = [2, 9, 20, 45, 70].filter(a => a <= p.age).concat(p.age > 2 && ![9, 20, 45, 70].includes(p.age) ? [p.age] : []).slice(-5);
  const best = p.moods.length > 5 ? p.moods.indexOf(Math.max(...p.moods)) + 1 : null;
  const worst = p.moods.length > 5 ? p.moods.indexOf(Math.min(...p.moods)) + 1 : null;
  return `<div class="card"><h2>Your life in pictures</h2><div class="faces">${ages.map(a => `<span><span class="avatar">${renderAvatar(p.look, a)}</span>${a}</span>`).join('')}</div>
    ${best ? kvRow('Happiest at', best) + kvRow('Hardest at', worst) : ''}
    <div class="line">${timelineRows(G).map(e => `<div><b>${e.age}</b><span>${esc(e.text)}</span></div>`).join('') || '<div><span class="muted">Not much has happened yet. Give it time.</span></div>'}</div>
    <div class="row wrap"><button onclick="uiShareLife()">${px('🖼️')} Save as a picture</button></div></div>`;
}
// A picture of the life, drawn and saved on this device. Nothing is sent anywhere.
function lifePicture(s) {
  const p = s.person;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#efebe4'; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#f9f7f2'; x.fillRect(50, 50, 980, 1250);
  x.strokeStyle = '#8fae9a'; x.lineWidth = 4; x.strokeRect(50, 50, 980, 1250);
  x.textAlign = 'center'; x.fillStyle = '#1d4a36'; x.font = 'italic 600 72px "Playfair Display", Georgia, serif';
  x.fillText(fullName(p), 540, 190, 900);
  x.fillStyle = '#5e6262'; x.font = '34px Lora, Georgia, serif';
  x.fillText(`${p.birthYear} to ${p.alive ? 'now' : s.year}, ${p.city}`, 540, 250);
  x.font = 'italic 34px "Playfair Display", Georgia, serif'; x.fillText(epitaph(p), 540, 310, 900);
  x.textAlign = 'left';
  const rows = timelineRows(s).slice(-11);
  rows.forEach((e, i) => { const y = 410 + i * 70; x.fillStyle = '#85560f'; x.font = '600 32px Lora, Georgia, serif'; x.fillText(String(e.age), 110, y); x.fillStyle = '#26282a'; x.font = '30px Lora, Georgia, serif'; let t = e.text; while (t.length > 8 && x.measureText(t).width > 780) t = t.slice(0, -5).trimEnd() + '...'; x.fillText(t, 190, y); });
  x.textAlign = 'center'; x.fillStyle = '#2f6b4f'; x.font = '600 38px Lora, Georgia, serif';
  x.fillText(`Legacy score ${legacyScore(s)}`, 540, 1220); x.font = '26px Lora, Georgia, serif'; x.fillText(GAME_TITLE, 540, 1265);
  return c.toDataURL('image/png');
}
function uiShareLife() {
  const a = document.createElement('a');
  a.href = lifePicture(G);
  a.download = `${G.person.first}-${G.person.last}.png`.replace(/[^\w.-]/g, '');
  a.click();
  toast('Picture saved');
}
