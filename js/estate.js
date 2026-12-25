/* ============================================================
   SECOND CHANCE - property company and housing development
   (letting itself is in property.js; this file adds the rent roll,
   the yearly landlord choices, trouble, and your own landlord)

   person.estate = null | { name, year, money, debt, loan, guaranteed,
     staff: [ids], devs: [dev], built: [{ name, area, homes, mood,
     quality, year, profit, kept }], plots: [plot], shortYears, made }
     money and debt have the same names as on a person, so payOrOwe()
     works on both. A home with `co: true` belongs to the company.
   dev = { id, name, size, area, acres, landCost, problem, surveyed,
     step, left, mix, finance, builder, extras: [], quality, goodwill,
     put, lent, fund, interest, sold, taken, guaranteed, shady, frozen }
     step: permission | money | build | sell
     put  = company money spent, lent = bank money owed,
     fund = investors' money spent, taken = sales so far
   person.tenancy = null | { name, nature, years, deposit, factor }
   ============================================================ */

const COMPANY_FLOOR = 500000;
const COMPANY_TAX = 0.2;
const MAX_DEVS = 3;

// cost: everything, in an ordinary year. base: sales as a multiple of cost.
const DEV_SIZES = {
  close: { label: 'A close', homes: 6, cost: 1400000, base: 1.3, build: 1, sell: 1, acres: [1, 3], needs: null },
  street: { label: 'A street', homes: 24, cost: 5000000, base: 1.36, build: 2, sell: 1, acres: [3, 8], needs: null },
  estate: { label: 'An estate', homes: 120, cost: 24000000, base: 1.4, build: 3, sell: 2, acres: [18, 45], needs: ['street', 'Finish a street first. Nobody lends an estate to a beginner.'] },
  town: { label: 'A new town', homes: 900, cost: 180000000, base: 1.6, build: 6, sell: 3, acres: [160, 400], needs: ['estate', 'Finish an estate first. A town is five of them and a railway argument.'] }
};
const DEV_STEPS = [['land', 'Land'], ['permission', 'Permission'], ['money', 'Money'], ['build', 'Building'], ['sell', 'Selling']];
const PLOT_NOTES = ['A field with one horse and one opinion.', 'An old bus depot. It still smells of buses.', 'Allotments nobody has dug since the war.', 'A closed school. The bell still works.', 'Behind the railway. In front of the river.', 'A drive-in cinema showing nothing.', 'A nursery garden gone wild.', 'Three barns and a disputed gate.'];
const PLOT_PROBLEMS = {
  mine: { label: 'An old mine underneath', note: 'Foundations will cost 12% more.' },
  newt: { label: 'A rare newt', note: 'Permission takes a year longer. The newt is not in a hurry.' },
  bones: { label: 'Something old and important under the grass', note: 'Archaeologists will add a year to the building.' }
};
const MIXES = [
  ['sale', 'Every home for sale', 'The most money, and the most letters against you.', 45, 1, 1],
  ['shops', 'With shops and a square', 'Somewhere to buy milk. Costs a little more.', 58, 1.05, 1.03],
  ['third', 'A third of them cheap homes', 'For nurses, drivers, and their children.', 74, 0.94, 1],
  ['half', 'Half of them cheap homes', 'The council will stand up when you come in.', 90, 0.88, 0.99]
];
const BUILDERS = [
  ['cheap', 'The cheap one', 'He measures by eye. He has one eye.', 0.89, 34, 0.34],
  ['solid', 'The solid one', 'On time, more or less. Usually more.', 1, 62, 0.18],
  ['fine', 'The excellent one', 'She sends back bricks.', 1.13, 88, 0.08]
];
const DEV_EXTRAS = [['trees', 'Real trees', 'Not sticks in tubes.', 0.012, 0.015, 8], ['park', 'A park', 'With a pond, for falling into.', 0.025, 0.028, 12], ['school', 'A small school', 'Families move for this.', 0.05, 0.055, 16]];
const ESTATE_STAFF = {
  manager: { label: 'Property manager', pay: 60000, desc: 'Fuller buildings, happier people, and nothing falls below a fair state.' },
  surveyor: { label: 'Surveyor', pay: 70000, desc: 'Free surveys, and better odds of permission.' },
  foreman: { label: 'Site foreman', pay: 85000, desc: 'Half the delays. Knows every builder\'s mother.' },
  sales: { label: 'Sales agent', pay: 65000, desc: 'Homes sell for 3% more. Uses the word "airy".' }
};
const DEV_NAMES = ['Larkfield', 'Quarry Rise', 'Plum Orchard', 'Lantern Hill', 'Saltmarsh Row', 'Kestrel Green', 'Old Dairy Lane', 'Bellwater', 'Thistle Bank', 'Copper Beeches', 'Weaver\'s Yard', 'Foxglove End'];

/* ---------------- Small helpers ---------------- */

function estateOf(s) { return s.person.estate; }
function hasStaff(s, id) { const c = estateOf(s); return !!c && c.staff.includes(id); }
function devById(s, id) { const c = estateOf(s); return c ? c.devs.find(d => d.id === id) : null; }
function companyHomes(s) { return s.person.homes.filter(h => h.co); }
function devStake(d) { return Math.round(d.put * 0.9 - d.lent); }
// The company without the homes in it (those are counted with your property).
function estateWorth(s) {
  const c = estateOf(s);
  return c ? c.money - c.debt - c.loan + c.devs.reduce((t, d) => t + devStake(d), 0) : 0;
}
function companyValue(s) { return estateWorth(s) + companyHomes(s).reduce((t, h) => t + h.value - h.mortgage, 0); }
NET_WORTH_HOOKS.push(estateWorth);
function propertyTotal(s) { return s.person.homes.reduce((t, h) => t + h.value, 0); }
function builderFame(s) {
  const b = estateOf(s) ? estateOf(s).built : [];
  return b.length ? b.reduce((t, x) => t + x.mood, 0) / b.length : 50;
}
function buildBill(d) {
  const z = DEV_SIZES[d.size];
  const mix = MIXES.find(m => m[0] === d.mix) || MIXES[0];
  const b = BUILDERS.find(x => x[0] === d.builder) || BUILDERS[1];
  const extra = d.extras.reduce((t, id) => t + DEV_EXTRAS.find(e => e[0] === id)[3], 0);
  return Math.round(z.cost * 0.74 * mix[5] * b[3] * (1 + extra / 0.74) * (d.problem === 'mine' ? 1.12 : 1) * (d.leaned ? 0.9 : 1));
}
// What all the homes would sell for if this year lasted.
function devSales(s, d) {
  const z = DEV_SIZES[d.size];
  const mix = MIXES.find(m => m[0] === d.mix) || MIXES[0];
  const area = { rising: 1.03, settled: 1, fancy: 1.09, crowded: 0.92, fading: 0.87 }[areaOf(s, d.area).phase];
  const q = d.step === 'sell' || d.builder ? 0.86 + d.quality / 440 : 1;
  const extra = d.extras.reduce((t, id) => t + DEV_EXTRAS.find(e => e[0] === id)[4], 0);
  return Math.round(z.cost * z.base * mix[4] * area * q * (1 + extra) * (1 + (economyOf(s).score - 60) / 130) * (1 + (builderFame(s) - 50) / 1200) * (hasStaff(s, 'sales') ? 1.03 : 1));
}
const pct = x => `${Math.round(x * 1000) / 10}%`;
const needs = (have, cost, who) => have < cost ? `Needs ${fmtMoney(cost)}. ${who || 'The company'} has ${fmtMoney(have)}.` : null;

/* ---------------- The company ---------------- */

function companyBlocker(s) {
  const p = s.person;
  if (p.age < 18) return 'Needs age 18.';
  if (p.prison) return 'Not from in here.';
  const v = propertyTotal(s);
  return v < COMPANY_FLOOR ? `Needs ${fmtMoney(COMPANY_FLOOR)} of property. You have ${fmtMoney(v)}.` : null;
}
registerPopup('co_new', s => ({
  title: 'Start a property company', text: 'It has its own bank account and its own debts. If it fails, you lose what is inside it and nothing else.',
  options: [`${s.person.last} Homes`, `${s.person.last} & Daughters`, 'Good Bricks', 'Long Lane Property'].map(n => ({ label: esc(n), icon: '🏗️', fx: [['$5,000', 'cost']], act: 'co_start', args: [n], locked: companyBlocker(s) || (s.person.money < 5000 ? `Needs $5,000. You have ${fmtMoney(s.person.money)}.` : null) }))
}));
registerAct('co_start', (s, name) => {
  const p = s.person;
  if (p.estate || companyBlocker(s) || p.money < 5000) return null;
  p.money -= 5000;
  p.estate = freshEstate(String(name).slice(0, 40), s.year);
  refreshPlots(s);
  log(s, `You started a property company, ${p.estate.name}.`, 'milestone');
  return { ok: true, title: p.estate.name, text: 'A brass plate, a rubber stamp and a drawer that sticks. Move some homes or money into it, and it can start to build.' };
});
function freshEstate(name, year) {
  return { name, year, money: 0, debt: 0, loan: 0, guaranteed: false, staff: [], devs: [], built: [], plots: [], shortYears: 0, made: 0 };
}

function loanRoom(s) {
  const c = estateOf(s);
  return Math.max(0, Math.round((companyHomes(s).reduce((t, h) => t + h.value * 0.7 - h.mortgage, 0) - c.loan) / 10000) * 10000);
}
registerPopup('co_money', s => {
  const c = estateOf(s);
  if (!c) return null;
  const p = s.person;
  const once = id => usedThisYear(s, 'co_' + id) ? 'Once a year.' : null;
  const room = loanRoom(s);
  const o = [];
  o.push({ label: 'Put that in', icon: '📥', act: 'co_typed', args: ['put'], locked: once('put') || (p.money < 1 ? 'You have nothing to put in.' : null) }, { label: 'Take that out', icon: '📤', desc: 'You keep 88% after tax.', act: 'co_typed', args: ['take'], locked: once('take') || (c.money < 1 ? 'The company has no spare cash.' : c.debt > 0 ? 'Not while it has debts.' : null) });
  for (const f of [0.25, 0.5, 0.9]) { const v = Math.floor(p.money * f / 1000) * 1000; o.push({ label: `Put in ${fmtMoney(v)}`, icon: '📥', desc: `From your own ${fmtMoney(p.money)}.`, act: 'co_put', args: [v], locked: once('put') || (v < 1000 ? 'You have nothing to put in.' : null) }); }
  for (const f of [0.25, 0.9]) { const v = Math.floor(Math.max(0, c.money) * f / 1000) * 1000; o.push({ label: `Take out ${fmtMoney(v)}`, icon: '📤', desc: `You keep ${fmtMoney(v * 0.88)} after tax.`, act: 'co_take', args: [v], locked: once('take') || (v < 1000 ? 'The company has no spare cash.' : c.debt > 0 ? 'Not while it owes bills.' : null) }); }
  o.push({ label: `Borrow ${fmtMoney(room)}`, icon: '🏦', desc: 'Against the homes in the company, at 7%. Only the company owes it.', act: 'co_borrow', args: [room, false], locked: once('borrow') || (room < 20000 ? 'Needs homes in the company with room to borrow against.' : null) });
  o.push({ label: `Borrow ${fmtMoney(room)}, and sign for it yourself`, icon: '✍️', desc: 'At 5%. If the company fails, this debt is yours.', act: 'co_borrow', args: [room, true], locked: once('borrow') || (room < 20000 ? 'Needs homes in the company with room to borrow against.' : null) });
  if (c.loan > 0) { const v = Math.min(c.loan, Math.max(0, c.money)); o.push({ label: `Pay back ${fmtMoney(v)}`, icon: '🧾', act: 'co_repay', args: [], locked: v < 1 ? 'The company has no cash.' : null }); }
  return { title: 'Company money', icon: '💰', html: kvRow('In the bank', fmtMoney(c.money)) + kvRow('Loan', c.loan ? `${fmtMoney(c.loan)}${c.guaranteed ? ', signed by you' : ''}` : 'None') + kvRow('Unpaid bills', fmtMoney(c.debt)) + amountBox('50,000'), options: o };
});
registerAct('co_put', (s, v) => { const c = estateOf(s); if (!c || !(v > 0) || s.person.money < v || usedThisYear(s, 'co_put')) return null; markUsed(s, 'co_put'); s.person.money -= v; const bill = Math.min(c.debt, v); c.debt -= bill; c.money += v - bill; return { popup: 'co_money' }; });
registerAct('co_take', (s, v) => { const c = estateOf(s); if (!c || !(v > 0) || c.money < v || c.debt > 0 || usedThisYear(s, 'co_take')) return null; markUsed(s, 'co_take'); c.money -= v; s.person.money += Math.round(v * 0.88); return { ok: true, text: `You paid yourself, and signed for it, and countersigned. ${fmtMoney(v * 0.88)} reached you.`, stay: true }; });
registerAct('co_borrow', (s, v, sign) => { const c = estateOf(s); if (!c || !(v > 0) || v > loanRoom(s) || usedThisYear(s, 'co_borrow')) return null; markUsed(s, 'co_borrow'); c.loan += v; c.money += v; c.guaranteed = c.guaranteed || !!sign; return { ok: true, text: sign ? 'You signed twice: once as the company, and once as the person who would lose the house.' : 'The bank lent to a brass plate. They seemed to think that was normal.', stay: true }; });
registerAct('co_repay', s => { const c = estateOf(s); if (!c) return null; const v = Math.min(c.loan, Math.max(0, c.money)); c.loan -= v; c.money -= v; if (!c.loan) c.guaranteed = false; return { popup: 'co_money' }; });

registerPopup('co_homes', s => {
  const c = estateOf(s);
  if (!c) return null;
  return { title: 'Homes in the company', icon: '🏘️', text: 'Moving one costs 1% in legal fees. Its rent, mortgage and repairs go with it.',
    options: s.person.homes.map(h => { const fee = Math.round(h.value * 0.01); return { label: `${h.co ? 'Take out of the company' : 'Put into the company'}: ${esc(h.name)}`, desc: `${AREAS[h.area]}, worth ${fmtMoney(h.value)}.`, fx: [[fmtMoney(fee), 'cost']], act: 'co_move', args: [h.id], locked: livesIn(s, h) ? 'You live there.' : usedThisYear(s, 'co_mv_' + h.id) ? 'Moved this year.' : h.co && (c.loan > 0 || c.debt > 0) ? 'Not while the company owes money.' : needs(s.person.money, fee, 'You') ? `Needs ${fmtMoney(fee)}. You have ${fmtMoney(s.person.money)}.` : null }; }) };
});
registerAct('co_move', (s, id) => {
  const h = homeById(s, id);
  const c = estateOf(s);
  const fee = h ? Math.round(h.value * 0.01) : 0;
  if (!h || !c || livesIn(s, h) || s.person.money < fee || usedThisYear(s, 'co_mv_' + id) || (h.co && (c.loan > 0 || c.debt > 0))) return null;
  markUsed(s, 'co_mv_' + id);
  s.person.money -= fee;
  h.co = !h.co;
  return { popup: 'co_homes' };
});

registerPopup('co_staff', s => {
  const c = estateOf(s);
  if (!c) return null;
  return { title: 'People who work for you', icon: '👷', text: 'Paid by the company, every year.', options: Object.entries(ESTATE_STAFF).map(([id, x]) => ({ label: `${c.staff.includes(id) ? 'Let go' : 'Hire'}: ${x.label.toLowerCase()}`, icon: { manager: '🔑', surveyor: '📐', foreman: '👷', sales: '🗣️' }[id], desc: x.desc, fx: [[`${fmtMoney(x.pay)} a year`, 'cost']], act: 'co_hire', args: [id], locked: usedThisYear(s, 'co_hire_' + id) ? 'Decided this year.' : null })) };
});
registerAct('co_hire', (s, id) => {
  const c = estateOf(s);
  if (!c || !ESTATE_STAFF[id] || usedThisYear(s, 'co_hire_' + id)) return null;
  markUsed(s, 'co_hire_' + id);
  const out = c.staff.includes(id);
  c.staff = out ? c.staff.filter(x => x !== id) : c.staff.concat(id);
  return { ok: true, text: out ? 'They left with a box, a plant and most of the pens.' : 'They asked where they would sit. You had not thought of that.', stay: true };
});
registerPopup('co_close', s => {
  const c = estateOf(s);
  return c && { title: `Close ${esc(c.name)}?`, text: 'Homes and cash come back to you. Cash is taxed at 12%.', options: [{ label: 'Close it', icon: '📦', act: 'co_end', locked: c.devs.length ? 'Finish or sell your developments first.' : c.loan + c.debt > c.money ? 'It owes more than it has in the bank.' : null }] };
});
registerAct('co_end', s => {
  const c = estateOf(s);
  if (!c || c.devs.length || c.loan + c.debt > c.money) return null;
  s.person.money += Math.round((c.money - c.loan - c.debt) * 0.88);
  for (const h of companyHomes(s)) h.co = false;
  s.person.oldBuilt = (s.person.oldBuilt || []).concat(c.built);
  s.person.estate = null;
  log(s, `You closed ${c.name}.`, 'money');
  return { ok: true, text: 'You unscrewed the brass plate. There was a cleaner patch of wall behind it.' };
});

/* ---------------- Step 1: land ---------------- */

function makePlot(size) {
  const z = DEV_SIZES[size];
  const deal = chance(0.2);
  return { id: uid('d'), size, area: pick(Object.keys(AREAS)), acres: rand(z.acres[0], z.acres[1]), note: pick(PLOT_NOTES), price: Math.round(z.cost * 0.2 * rand(86, 114) / 100 * (deal ? 0.8 : 1) / 1000) * 1000, problem: chance(0.36) ? pick(Object.keys(PLOT_PROBLEMS)) : null, surveyed: false, asked: false };
}
function refreshPlots(s) {
  estateOf(s).plots = Object.keys(DEV_SIZES).flatMap(k => [makePlot(k), makePlot(k)]);
}
function sizeLock(s, size) {
  const need = DEV_SIZES[size].needs;
  return need && !estateOf(s).built.some(b => b.size === need[0] || DEV_SIZES[b.size].cost > DEV_SIZES[need[0]].cost) ? need[1] : null;
}
registerPopup('dev_land', s => {
  const c = estateOf(s);
  if (!c) return null;
  const full = c.devs.length >= MAX_DEVS ? `You can run ${MAX_DEVS} at once.` : null;
  return { title: 'Land for sale', icon: '🌱', text: `The company has ${fmtMoney(c.money)}. The land is about a fifth of what you will spend.`,
    options: c.plots.map(l => { const z = DEV_SIZES[l.size]; return { label: `${z.label} of ${z.homes} homes, ${AREAS[l.area]}`, icon: { close: '🏡', street: '🏘️', estate: '🏗️', town: '🌆' }[l.size], desc: `${l.acres} acre${l.acres > 1 ? 's' : ''}. ${l.note}`, fx: [[fmtMoney(l.price), 'cost'], [areaPhase(s, l.area).label, areaPhase(s, l.area).tag], [`All in, ${fmtMoney(z.cost)}`, 'cost']], act: 'popup_open', args: ['dev_plot', l.id], locked: full || sizeLock(s, l.size) }; }) };
});
registerPopup('dev_plot', (s, id) => {
  const c = estateOf(s);
  const l = c && c.plots.find(x => x.id === id);
  if (!l) return null;
  const z = DEV_SIZES[l.size];
  const survey = hasStaff(s, 'surveyor') ? 0 : Math.round(z.cost * 0.002);
  const bad = PLOT_PROBLEMS[l.problem];
  return { title: `${l.acres} acre${l.acres > 1 ? 's' : ''} in ${AREAS[l.area]}`, icon: '🌱', text: l.note,
    html: kvRow('Asking', fmtMoney(l.price)) + kvRow('Room for', `${z.homes} homes`) + kvRow('Area', areaPhase(s, l.area).label) + kvRow('Survey', l.surveyed ? (bad ? bad.label : 'Nothing but earth') : 'Not done') + (l.surveyed && bad ? `<p class="small warn">${bad.note}</p>` : '') + kvRow('Company cash', fmtMoney(c.money)) + '<div style="height:10px"></div>',
    options: [
      { label: 'Buy it', icon: '✍️', fx: [[fmtMoney(l.price), 'cost']], act: 'dev_buy', args: [id], locked: sizeLock(s, l.size) || (c.devs.length >= MAX_DEVS ? `You can run ${MAX_DEVS} at once.` : null) || needs(c.money, l.price) },
      { label: 'Survey the ground', icon: '📐', desc: 'Find out now, or find out later.', fx: survey ? [[fmtMoney(survey), 'cost']] : [['Your surveyor does it free']], act: 'dev_survey', args: [id], locked: l.surveyed ? 'Done.' : needs(c.money, survey) },
      { label: 'Ask for a better price', icon: '💬', desc: l.surveyed && bad ? 'You know something they hoped you did not.' : 'You can only ask once.', act: 'dev_haggle', args: [id], locked: l.asked ? 'You asked.' : null }
    ] };
});
registerAct('dev_survey', (s, id) => { const c = estateOf(s); const l = c && c.plots.find(x => x.id === id); if (!l || l.surveyed) return null; const f = hasStaff(s, 'surveyor') ? 0 : Math.round(DEV_SIZES[l.size].cost * 0.002); if (c.money < f) return null; c.money -= f; l.surveyed = true; return { popup: 'dev_plot', args: [id] }; });
registerAct('dev_haggle', (s, id) => {
  const c = estateOf(s);
  const l = c && c.plots.find(x => x.id === id);
  if (!l || l.asked) return null;
  l.asked = true;
  const known = l.surveyed && l.problem;
  if (chance(known ? 0.85 : 0.4)) { l.price = Math.round(l.price * (known ? 0.82 : 0.92) / 1000) * 1000; return { ok: true, title: 'They came down', text: known ? 'You put the survey on the table and said nothing. It was very expensive silence, for them.' : 'They sighed, looked at the horse, and took a little off.', stay: true }; }
  return { ok: true, title: 'They did not', text: 'They said their grandfather had been offered more. In 1961.', stay: true };
});
registerAct('dev_buy', (s, id) => {
  const c = estateOf(s);
  const l = c && c.plots.find(x => x.id === id);
  if (!l || c.money < l.price || c.devs.length >= MAX_DEVS || sizeLock(s, l.size)) return null;
  c.money -= l.price;
  c.plots = c.plots.filter(x => x.id !== id);
  const free = DEV_NAMES.filter(n => !c.built.concat(c.devs).some(b => b.name === n));
  c.devs.push({ id: l.id, name: pick(free.length ? free : DEV_NAMES), size: l.size, area: l.area, acres: l.acres, landCost: l.price, problem: l.problem, surveyed: l.surveyed, step: 'permission', left: 0, mix: null, finance: null, builder: null, extras: [], quality: 0, goodwill: 0, put: l.price, lent: 0, fund: 0, interest: 0, sold: 0, taken: 0, guaranteed: false, shady: 0, frozen: 0, waited: 0 });
  log(s, `${c.name} bought ${l.acres} acres in ${AREAS[l.area]} for ${fmtMoney(l.price)}.`, 'money');
  return { ok: true, title: 'It is yours', text: 'You walked the edge of it in the wrong shoes. Next, the council has to say yes.' };
});

/* ---------------- Steps 2 to 5 ---------------- */

function permissionOdds(s, d, mixId) {
  const m = MIXES.find(x => x[0] === mixId);
  return clamp(Math.round(m[3] + d.goodwill + (hasStaff(s, 'surveyor') ? 10 : 0) + (builderFame(s) - 50) / 4 - (s.person.law && s.person.law.heat > 50 ? 12 : 0) - (d.size === 'town' ? 8 : 0)), 5, 97);
}
function canBribe(s) { return s.person.stats.crime >= 35 || !!(s.person.crime && s.person.crime.career); }

// Everything you can press for one development this year.
function devOptions(s, d) {
  const c = estateOf(s);
  const z = DEV_SIZES[d.size];
  const o = [];
  const once = k => usedThisYear(s, `dev_${d.id}_${k}`) ? 'Done this year.' : null;
  const open = (label, icon, desc, popup, locked) => o.push({ label, icon, desc, act: 'popup_open', args: [popup, d.id], locked });
  if (d.frozen) return [{ label: 'Frozen by a court', icon: '⚖️', act: 'popup_open', args: ['dev_sell_off', d.id], locked: 'Nothing moves until the judge is bored. About a year.' }];
  if (d.step === 'permission') {
    if (d.mix) o.push({ label: 'Waiting for the council', icon: '⏳', act: 'dev_meet', args: [d.id], locked: 'You will hear when you age up.' });
    else open('Ask for permission', '📜', 'Decide what kind of place it is.', 'dev_mix');
    o.push({ label: 'Meet the neighbours', icon: '☕', desc: 'Bring biscuits. Listen about the parking.', fx: [['Odds +9']], act: 'dev_meet', args: [d.id], locked: once('meet') || (d.goodwill >= 27 ? 'They have run out of things to say.' : null) });
    if (canBribe(s)) { const v = Math.round(z.cost * 0.018); o.push({ label: 'Do a councillor a favour', icon: '🕶️', desc: 'He has always wanted a boat.', fx: [[fmtMoney(v), 'cost'], ['Heat +16', 'down']], act: 'dev_bribe', args: [d.id], locked: !d.mix ? 'Ask for permission first.' : d.bribed ? 'He has his boat.' : needs(c.money, v) }); }
  } else if (d.step === 'money') {
    open('Find the money', '💰', `Building will cost about ${fmtMoney(buildBill(d))}.`, 'dev_fund');
  } else if (d.step === 'build') {
    if (!d.builder) { open('Choose a builder', '👷', 'Cheap, solid or excellent.', 'dev_builder'); open('Add something good', '🌳', d.extras.length ? `So far: ${d.extras.map(x => DEV_EXTRAS.find(e => e[0] === x)[1].toLowerCase()).join(', ')}.` : 'Trees, a park, a school.', 'dev_extras'); }
    else {
      o.push({ label: 'Walk the site', icon: '🥾', desc: 'Things go right when you are looking at them.', fx: [['Fewer delays'], ['Quality +4']], act: 'dev_visit', args: [d.id], locked: once('visit') });
      o.push({ label: 'Tell them to hurry', icon: '⏩', desc: 'May save a year. Will cost quality.', fx: [['Quality -12', 'down']], act: 'dev_rush', args: [d.id], locked: once('rush') || (d.left < 2 ? 'They are nearly done.' : null) });
      if (canBribe(s)) o.push({ label: 'Lean on the builders', icon: '🕶️', desc: 'Two friends of yours admire their lorries.', fx: [['Costs -10%'], ['Heat +10', 'down'], ['Quality -8', 'down']], act: 'dev_lean', args: [d.id], locked: d.leaned ? 'They have got the idea.' : null });
      const wash = Math.min(dirtyCash(s), Math.round(buildBill(d) * 0.3));
      if (dirtyCash(s) > 0) o.push({ label: 'Pay for concrete in cash', icon: '🧺', desc: `${fmtMoney(wash)} of dirty money goes into the ground.`, fx: [['Heat +15', 'down']], act: 'dev_wash', args: [d.id], locked: once('wash') });
    }
  } else if (d.step === 'sell') {
    if (d.plan) o.push({ label: d.plan === 'all' ? 'Selling everything' : `Selling slowly: ${Math.round(d.sold * 100)}% gone`, icon: '🪧', act: 'dev_visit', args: [d.id], locked: 'Sales are counted when you age up.' });
    else open('Decide how to sell', '🪧', `Together the homes are worth about ${fmtMoney(devSales(s, d))} today.`, 'dev_plan');
  }
  o.push({ label: 'Name it', icon: '✏️', desc: `Now: ${esc(d.name)}.`, act: 'popup_open', args: ['dev_name', d.id] });
  if (d.step !== 'sell') open('Sell the whole thing', '🤝', `A rival would pay about ${fmtMoney(sellOffValue(s, d))}.`, 'dev_sell_off');
  return o;
}
function sellOffValue(s, d) {
  const total = d.put + d.lent + d.fund;
  return Math.round((d.step === 'permission' ? d.landCost * 0.94 : d.step === 'money' ? d.landCost * 1.32 : total * 0.86) * (0.8 + economyOf(s).score / 300));
}
registerPopup('dev', (s, id) => { const d = devById(s, id); return d && { title: esc(d.name), icon: '🏗️', text: devStatus(s, d), options: devOptions(s, d) }; });

registerPopup('dev_name', (s, id) => { const d = devById(s, id); return d && { title: 'Name the place', icon: '✏️', text: 'It will be on the signs long after you.', options: [`${s.person.last} Gardens`, `${s.person.first}'s Rise`, ...DEV_NAMES.filter(n => n !== d.name).slice(0, 7)].map(n => ({ label: esc(n), icon: '🪧', act: 'dev_name_set', args: [id, n] })) }; });
registerAct('dev_name_set', (s, id, n) => { const d = devById(s, id); if (d) d.name = String(n).slice(0, 40); return null; });

registerPopup('dev_mix', (s, id) => {
  const d = devById(s, id);
  if (!d || d.step !== 'permission' || d.mix) return null;
  const fee = Math.round(DEV_SIZES[d.size].cost * 0.035);
  return { title: 'What kind of place?', icon: '📜', text: `Drawings and fees cost ${fmtMoney(fee)}, whatever they answer.`, options: MIXES.map(m => ({ label: m[1], icon: { sale: '🏷️', shops: '🏪', third: '🏘️', half: '🤝' }[m[0]], desc: m[2], fx: [[`${permissionOdds(s, d, m[0])}% likely`, permissionOdds(s, d, m[0]) < 50 ? 'down' : ''], m[4] === 1 ? ['Full price'] : [`Sales ${m[4] > 1 ? '+' : ''}${Math.round((m[4] - 1) * 100)}%`, m[4] < 1 ? 'down' : '']], act: 'dev_apply', args: [id, m[0]], locked: needs(estateOf(s).money, fee) })) };
});
registerAct('dev_apply', (s, id, mix) => {
  const d = devById(s, id);
  const c = estateOf(s);
  const fee = d ? Math.round(DEV_SIZES[d.size].cost * 0.035) : 0;
  if (!d || d.mix || d.step !== 'permission' || c.money < fee) return null;
  c.money -= fee; d.put += fee; d.mix = mix;
  d.left = d.problem === 'newt' && !d.newtDone ? 2 : 1;
  return { ok: true, title: 'It is with the council', text: d.left === 2 ? 'They found the newt. The newt has a file now. This will take two years.' : 'Forty-one drawings, nine reports, and a model with tiny trees. You will hear next year.' };
});
registerAct('dev_meet', (s, id) => { const d = devById(s, id); if (!d || d.goodwill >= 27 || usedThisYear(s, `dev_${id}_meet`)) return null; markUsed(s, `dev_${id}_meet`); d.goodwill += 9; adjust(s, { stress: 2 }); return { ok: true, text: pick(['They were against it until somebody asked about the trees. Then it was four hours about trees.', 'A man in the second row read out a poem. It was against you, but it rhymed.', 'You wrote down every complaint. One of them was about the moon.']) }; });
registerAct('dev_bribe', (s, id) => {
  const d = devById(s, id);
  const c = estateOf(s);
  const v = d ? Math.round(DEV_SIZES[d.size].cost * 0.018) : 0;
  if (!d || !d.mix || d.bribed || !canBribe(s) || c.money < v) return null;
  c.money -= v; d.put += v; d.bribed = true; d.shady++;
  addLawHeat(s, 16); adjust(s, { karma: -8, crime: 2 });
  if (chance(0.14)) { openCase(s, 'bribing a councillor', 2); d.bribed = false; d.goodwill = -20; return { ok: false, title: 'He was wearing a wire', text: 'He did not want a boat. He wanted a shorter sentence.' }; }
  return { ok: true, title: 'He liked the boat', text: 'He says the application is "really rather good", and that he has always thought so.' };
});

registerPopup('dev_fund', (s, id) => {
  const d = devById(s, id);
  if (!d || d.step !== 'money') return null;
  const bill = buildBill(d);
  const c = estateOf(s);
  const credit = s.person.bank.credit;
  const poor = credit < 640 ? `The bank wants a credit score of 640. Yours is ${credit}.` : null;
  const share = f => needs(c.money, Math.round(bill * f)) ;
  return { title: 'Find the money', icon: '💰', text: `About ${fmtMoney(bill)} with a solid builder. The company has ${fmtMoney(c.money)}.`, options: [
    { label: 'Pay for it yourself', icon: '💵', desc: 'Every risk is yours. So is every penny.', act: 'dev_fund_set', args: [id, 'own'], locked: share(0.9) },
    { label: 'A bank', icon: '🏦', desc: 'Lends three quarters at 8%. It is paid first, whatever happens.', act: 'dev_fund_set', args: [id, 'bank'], locked: poor || share(0.22) },
    { label: 'A bank, with your own signature', icon: '✍️', desc: 'The same at 5.5%. If it fails, you owe it, not the company.', act: 'dev_fund_set', args: [id, 'signed'], locked: poor || share(0.22) },
    { label: 'Investors', icon: '🎩', desc: 'They pay four fifths of the building, and take 45% of the profit. They can lose their nerve.', act: 'dev_fund_set', args: [id, 'investors'], locked: share(0.17) },
    { label: 'Sell some before they exist', icon: '📐', desc: 'A third go now, 12% cheaper. Their deposits pay for two fifths of the building, and the price is safe from the economy.', act: 'dev_fund_set', args: [id, 'early'], locked: share(0.52) }] };
});
registerAct('dev_fund_set', (s, id, f) => {
  const d = devById(s, id);
  if (!d || d.step !== 'money') return null;
  d.finance = f;
  d.guaranteed = f === 'signed';
  if (f === 'early') { d.early = Math.round(devSales(s, d) * 0.33 * 0.88); }
  d.step = 'build';
  return { ok: true, title: 'The money is there', text: { own: 'You wrote the cheque yourself. Your hand did something odd at the last nought.', bank: 'The bank gave you a pen, and then asked for the pen back.', signed: 'You signed as the company and then as yourself. The second one took longer.', investors: 'Three men in good coats shook your hand, one after another, and looked at the exits.', early: 'Eleven people cried in the show home. It is a shed with a sofa in it.' }[f] };
});

registerPopup('dev_builder', (s, id) => { const d = devById(s, id); return d && d.step === 'build' && !d.builder ? { title: 'Choose a builder', icon: '👷', text: 'They start as soon as you choose. Add anything extra first.', options: BUILDERS.map(b => ({ label: b[1], icon: { cheap: '🔧', solid: '🧱', fine: '📏' }[b[0]], desc: b[2], fx: [[fmtMoney(buildBill(Object.assign({}, d, { builder: b[0] }))), 'cost'], [`Quality ${b[4]}`, b[4] < 50 ? 'down' : '']], act: 'dev_start', args: [id, b[0]] })) } : null; });
registerAct('dev_start', (s, id, b) => {
  const d = devById(s, id);
  const x = BUILDERS.find(y => y[0] === b);
  if (!d || !x || d.step !== 'build' || d.builder) return null;
  d.builder = b;
  d.quality = clamp(x[4] + rand(-6, 6), 5, 100);
  d.years = DEV_SIZES[d.size].build + (d.problem === 'bones' ? 1 : 0);
  d.left = d.years;
  return { ok: true, title: 'They have started', text: d.problem === 'bones' ? 'On the second day somebody found a cup. It is two thousand years old, and it has added a year.' : 'A yellow machine took one bite out of the field, and there was no going back.' };
});
registerPopup('dev_extras', (s, id) => { const d = devById(s, id); return d && !d.builder ? { title: 'Something good', icon: '🌳', text: 'They cost money, lift the price a little, and people remember them.', options: DEV_EXTRAS.map(e => ({ label: e[1], icon: { trees: '🌳', park: '🦆', school: '🏫' }[e[0]], desc: e[2], fx: [[fmtMoney(DEV_SIZES[d.size].cost * e[3]), 'cost'], [`Sales +${Math.round(e[4] * 1000) / 10}%`], [`Residents +${e[5]}`]], act: 'dev_extra', args: [id, e[0]], locked: d.extras.includes(e[0]) ? 'In the drawings.' : null })) } : null; });
registerAct('dev_extra', (s, id, e) => { const d = devById(s, id); if (!d || d.builder || d.extras.includes(e)) return null; d.extras.push(e); return { popup: 'dev_extras', args: [id] }; });
registerAct('dev_visit', (s, id) => { const d = devById(s, id); if (!d || d.step !== 'build' || usedThisYear(s, `dev_${id}_visit`)) return null; markUsed(s, `dev_${id}_visit`); d.visited = true; d.quality = clamp(d.quality + 4, 0, 100); return { ok: true, text: pick(['You asked what a thing was for. Nobody knew. They took it out.', 'You found a window with no wall. They said they were getting to that.', 'The hat did not fit. You were respected anyway.']) }; });
registerAct('dev_rush', (s, id) => { const d = devById(s, id); if (!d || d.step !== 'build' || d.left < 2 || usedThisYear(s, `dev_${id}_rush`)) return null; markUsed(s, `dev_${id}_rush`); d.quality = clamp(d.quality - 12, 0, 100); if (chance(0.55)) { d.left--; return { ok: true, title: 'A year saved', text: 'They stopped measuring twice.' }; } return { ok: true, title: 'No faster', text: 'They worked no quicker, but they did it with more shouting.' }; });
registerAct('dev_lean', (s, id) => { const d = devById(s, id); if (!d || !d.builder || d.leaned || !canBribe(s)) return null; d.leaned = true; d.shady++; d.quality = clamp(d.quality - 8, 0, 100); addLawHeat(s, 10); adjust(s, { karma: -7, crime: 2 }); return { ok: true, text: 'The new estimate was lower. It was also handwritten, and slightly damp.' }; });
registerAct('dev_wash', (s, id) => {
  const d = devById(s, id);
  if (!d || d.step !== 'build' || !d.builder || usedThisYear(s, `dev_${id}_wash`)) return null;
  const v = Math.min(dirtyCash(s), Math.round(buildBill(d) * 0.3));
  if (v <= 0) return null;
  markUsed(s, `dev_${id}_wash`);
  s.person.crime.state.player.cash.dirty -= v;
  estateOf(s).money += Math.round(v * 0.9);
  d.shady++;
  addLawHeat(s, 15); adjust(s, { crime: 2 });
  return { ok: true, text: `The concrete man counts quickly and writes nothing down. ${fmtMoney(v * 0.9)} came out clean at the other end.` };
});

registerPopup('dev_plan', (s, id) => {
  const d = devById(s, id);
  if (!d || d.step !== 'sell' || d.plan) return null;
  const v = devSales(s, d);
  const z = DEV_SIZES[d.size];
  const left = d.early ? 0.67 : 1;
  const debt = d.lent + d.fund;
  return { title: `${z.homes} front doors`, icon: '🪧', text: `Worth about ${fmtMoney(v)} together. ${debt ? `${fmtMoney(debt)} is owed to others first.` : 'Nobody is owed a thing.'}`, options: [
    { label: 'Sell them all now', icon: '💨', desc: 'Balloons, a queue, a man with a megaphone. Slightly cheaper.', fx: [[`About ${fmtMoney(v * left * 0.96)}`]], act: 'dev_plan_set', args: [id, 'all'] },
    { label: 'Release them slowly', icon: '🐌', desc: `${z.sell + 1} years, a better price, and whatever the economy does meanwhile.`, fx: [[`About ${fmtMoney(v * left * 1.05)}`]], act: 'dev_plan_set', args: [id, 'slow'] },
    { label: 'Keep them and let them', icon: '🔑', desc: 'They become one building of yours, with rent every year.', fx: [[`${fmtMoney(v * 0.93 * 0.078)} a year when full`]], act: 'dev_plan_set', args: [id, 'keep'], locked: d.early ? 'You sold a third of them already.' : d.finance === 'investors' ? 'Your investors want their money.' : d.lent > v * 0.7 ? 'The bank will only leave its money in up to 70% of the value.' : null }] };
});
registerAct('dev_plan_set', (s, id, plan) => {
  const d = devById(s, id);
  if (!d || d.step !== 'sell' || d.plan) return null;
  if (plan === 'keep') {
    const v = devSales(s, d);
    if (d.early || d.finance === 'investors' || d.lent > v * 0.7) return null;
    const value = Math.round(v * 0.93);
    s.person.homes.push(normalHome({ id: d.id, name: d.name, tier: 'Business', kind: 'block', flats: DEV_SIZES[d.size].homes, area: d.area, value, mortgage: d.lent, rate: 0.065, years: d.lent ? 25 : 0, cond: 100, paid: d.put + d.lent, co: true, rented: true, pool: { filled: Math.round(DEV_SIZES[d.size].homes * 0.5), mood: 65 } }));
    finishDev(s, d, value - d.put - d.lent, true);
    return { ok: true, title: 'All yours', text: `You kept every key to ${d.name}. There is a wall of them. It took a man all day to put up the hooks.` };
  }
  d.plan = plan;
  d.left = plan === 'all' ? 1 : DEV_SIZES[d.size].sell + 1;
  return { ok: true, title: 'The boards are up', text: plan === 'all' ? 'There was a queue from six in the morning. Somebody brought a tent.' : 'You put four on the market and told everybody else to wait. Now they all want one.' };
});
registerPopup('dev_sell_off', (s, id) => { const d = devById(s, id); return d && !d.frozen ? { title: 'Sell the whole thing', icon: '🤝', text: `${esc(d.name)} has cost ${fmtMoney(d.put + d.lent + d.fund)} so far.`, options: [{ label: `Take ${fmtMoney(sellOffValue(s, d))}`, icon: '🤝', desc: d.lent + d.fund ? `${fmtMoney(d.lent + d.fund)} goes straight to the people who lent it.` : 'Somebody else can argue with the council.', act: 'dev_quit', args: [id], locked: d.step === 'sell' ? 'Sell the homes instead.' : null }] } : null; });
registerAct('dev_quit', (s, id) => {
  const d = devById(s, id);
  const c = estateOf(s);
  if (!d || d.frozen || d.step === 'sell') return null;
  const got = sellOffValue(s, d);
  const net = got - d.lent - d.fund - (d.early && d.builder ? Math.round(d.early * 0.1) : 0);
  if (net >= 0) c.money += net; else c.debt -= net;
  c.made += net - d.put;
  c.devs = c.devs.filter(x => x.id !== id);
  log(s, `${c.name} sold ${d.name} to a rival for ${fmtMoney(got)}.`, 'money');
  return { ok: true, title: 'Gone', text: `${net - d.put >= 0 ? `You came out ${fmtMoney(net - d.put)} ahead.` : `It cost you ${fmtMoney(d.put - net)} to learn what you learned.`} They have already changed the sign.` };
});

/* ---------------- Every year ---------------- */

// Builders are paid as they go, from whoever agreed to pay.
function drawBuilding(s, d) {
  const c = estateOf(s);
  let bill = Math.round(buildBill(d) / d.years);
  const other = { bank: 0.75, signed: 0.75, investors: 0.8, early: 0.4 }[d.finance] || 0;
  const theirs = Math.round(bill * other);
  if (d.finance === 'bank' || d.finance === 'signed') d.lent += theirs;
  else d.fund += theirs;
  bill -= theirs;
  d.put += bill;
  if (payOrOwe(c, bill)) c.short = true;
}
function finishDev(s, d, profit, kept) {
  const c = estateOf(s);
  const z = DEV_SIZES[d.size];
  const mood = clamp(Math.round(d.quality * 0.62 + 12 + d.goodwill / 3 + d.extras.reduce((t, id) => t + DEV_EXTRAS.find(e => e[0] === id)[5], 0) + (d.mix === 'half' ? 6 : 0)), 5, 98);
  c.built.push({ name: d.name, size: d.size, area: d.area, homes: z.homes, mood, quality: d.quality, year: s.year, profit: Math.round(profit), kept: !!kept });
  c.devs = c.devs.filter(x => x.id !== d.id);
  if (d.quality >= 58 && z.homes >= 24) { const a = areaOf(s, d.area); a.phase = 'rising'; a.left = rand(3, 6); }
  adjust(s, { happiness: 8, karma: d.mix === 'half' ? 6 : d.mix === 'third' ? 3 : 0 });
  markProperty(s, 'maker');
  if (d.size === 'town') markProperty(s, 'town');
  log(s, `${d.name} is finished: ${z.homes} homes in ${AREAS[d.area]}, ${profit >= 0 ? `${fmtMoney(profit)} of profit` : `${fmtMoney(-profit)} lost`}.`, 'milestone');
}
// Money from sales goes to the bank first, then investors, then the company.
function yearDev(s, d) {
  const c = estateOf(s);
  const say = t => log(s, t, 'money');
  if (d.lent > 0) { const i = Math.round(d.lent * (d.finance === 'signed' ? 0.055 : 0.08)); d.lent += i; d.interest += i; }
  if (d.frozen) { d.frozen--; if (!d.frozen) say(`The court let go of ${d.name}.`); return; }
  if (d.shady && s.person.law.heat > 60 && chance(0.12 + d.shady * 0.1)) { d.frozen = 1; say(`A judge froze ${d.name} while the police read your post.`); if (chance(0.4)) openCase(s, 'fraud over planning', 2); return; }
  if (d.step === 'permission') {
    if (!d.mix) return;
    if (--d.left > 0) return;
    d.newtDone = true;
    if (d.bribed || rand(1, 100) <= permissionOdds(s, d, d.mix)) { d.step = 'money'; say(`The council said yes to ${d.name}. ${pick(['By one vote, and he was late.', 'There was some clapping, and one boo.', 'The model with tiny trees won them over.'])}`); }
    else { d.mix = null; d.goodwill = Math.min(27, d.goodwill + 5); say(`The council said no to ${d.name}. ${pick(['Too tall, too many, too soon.', 'They would like it to be somewhere else.', 'The man with the poem spoke again.'])} You can ask again.`); }
  } else if (d.step === 'money' && d.finance === null) {
    d.waited++;
    if (d.waited >= 4) { d.step = 'permission'; d.mix = null; d.waited = 0; say(`Your permission for ${d.name} ran out.`); }
  } else if (d.step === 'build') {
    if (!d.builder) return;
    const b = BUILDERS.find(x => x[0] === d.builder);
    const risk = b[5] * (d.visited ? 0.6 : 1) * (hasStaff(s, 'foreman') ? 0.5 : 1);
    d.visited = false;
    drawBuilding(s, d);
    d.left--;
    if (d.finance === 'investors' && economyOf(s).score < 34 && chance(0.25)) {
      d.finance = 'bank'; d.lent += d.fund; d.fund = 0;
      say(`Your investors lost their nerve over ${d.name}. The bank bought them out, at bank prices.`);
    }
    if (chance(risk)) {
      const extra = Math.round(buildBill(d) * rand(3, 8) / 100);
      d.put += extra;
      if (payOrOwe(c, extra)) c.short = true;
      if (chance(0.45)) d.left++;
      say(`${d.name}: ${pick(['a strike over the biscuits', 'the coldest winter in thirty years', 'a wall was in the wrong place, and has come down', 'the wrong bricks, eleven lorries of them'])}. It cost ${fmtMoney(extra)}.`);
    }
    if (d.left <= 0) { d.step = 'sell'; d.left = 0; say(`The last roof is on at ${d.name}. Now somebody has to buy it.`); }
  } else if (d.step === 'sell') {
    if (!d.plan) { const hold = Math.round(DEV_SIZES[d.size].cost * 0.012); d.put += hold; if (payOrOwe(c, hold)) c.short = true; return; }
    const slow = d.plan === 'slow';
    const part = 1 / (slow ? DEV_SIZES[d.size].sell + 1 : 1);
    const open = d.early ? 0.67 : 1;
    let got = Math.round(devSales(s, d) * open * part * (slow ? 1.05 : 0.96) * rand(83, 116) / 100);
    if (d.early && !d.earlyPaid) { got += d.early; d.earlyPaid = true; }
    d.taken += got;
    d.sold = Math.min(1, d.sold + part);
    d.left--;
    const bank = Math.min(d.lent, got);
    d.lent -= bank; d.bankPaid = (d.bankPaid || 0) + bank; got -= bank;
    c.money += got; d.out = (d.out || 0) + got;
    if (d.left <= 0) settleDev(s, d);
    else say(`${Math.round(d.sold * 100)}% of ${d.name} is sold.`);
  }
}
function settleDev(s, d) {
  const c = estateOf(s);
  let owed = d.lent;
  let profit = d.taken - d.put - (d.bankPaid || 0) - d.lent;
  if (d.finance === 'early') { profit -= d.fund; owed += d.fund; }
  if (d.finance === 'investors') {
    // They get their money back and 45% of the gain, or share the loss.
    const whole = profit - d.fund;
    const theirs = whole >= 0 ? d.fund + whole * 0.45 : Math.max(0, d.fund + whole * 0.55);
    owed += Math.round(theirs);
    profit = d.taken - d.put - (d.bankPaid || 0) - Math.round(theirs);
  }
  if (owed > 0 && payOrOwe(c, owed)) c.short = true;
  c.made += profit;
  c.taxable = (c.taxable || 0) + profit;
  finishDev(s, d, profit, false);
}
// The company goes under. Only what was inside it is lost, unless you signed.
function companyFails(s) {
  const p = s.person;
  const c = p.estate;
  const signed = (c.guaranteed ? c.loan : 0) + c.devs.reduce((t, d) => t + (d.guaranteed ? d.lent : 0), 0);
  p.homes = p.homes.filter(h => !h.co);
  p.oldBuilt = (p.oldBuilt || []).concat(c.built);
  p.estate = null;
  if (signed) p.debt += Math.round(signed * 0.6);
  p.bank.credit = clamp(p.bank.credit - 60, 300, 850);
  adjust(s, { happiness: -18, stress: 15 });
  log(s, `${c.name} went under, with everything inside it.${signed ? ` You had signed for part of it, and now owe ${fmtMoney(signed * 0.6)}.` : ' Your own money was not touched.'}`, 'milestone');
}

registerSystem({
  id: 'estate', order: 49.5,
  init(s) { s.person.estate = null; s.person.tenancy = null; },
  migrate(s) {
    const p = s.person;
    if (p.estate === undefined) p.estate = null;
    if (p.estate) p.estate = Object.assign(freshEstate('Property company', s.year), p.estate);
    if (p.tenancy === undefined) p.tenancy = null;
  },
  heir(oldS, ns) {
    const c = oldS.person.estate;
    ns.person.estate = c ? JSON.parse(JSON.stringify(c)) : null;
    ns.person.tenancy = null;
    if (!c) return;
    // You run it. Brothers and sisters are paid out of its cash.
    ns.person.estate.money = Math.round(c.money * heirCut(oldS));
    log(ns, `${c.name} is yours to run now.`, 'money');
  },
  year(s) {
    yearTenancy(s);
    const p = s.person;
    const c = p.estate;
    if (!c) return;
    c.short = c.short || false;
    const before = c.rent || 0;
    c.taxable = before;
    const wages = c.staff.reduce((t, id) => t + ESTATE_STAFF[id].pay, 0);
    const interest = Math.round(c.loan * (c.guaranteed ? 0.05 : 0.07) + c.debt * 0.1);
    if (payOrOwe(c, wages + interest)) c.short = true;
    c.taxable -= wages + interest;
    for (const d of c.devs.slice()) yearDev(s, d);
    if (c.taxable > 0) { const tax = Math.round(c.taxable * COMPANY_TAX); c.tax = tax; if (payOrOwe(c, tax)) c.short = true; } else c.tax = 0;
    c.rent = 0;
    if (c.debt > 0 && c.money > 0) { const v = Math.min(c.debt, c.money); c.debt -= v; c.money -= v; }
    c.shortYears = c.debt > 0 ? c.shortYears + 1 : 0;
    c.short = false;
    refreshPlots(s);
    for (const b of c.built) {
      b.mood = clamp(Math.round(b.mood + (b.quality - 55) / 25 + rand(-3, 3)), 0, 100);
      if (chance(0.04)) log(s, b.mood >= 50 ? `${b.name}: ${pick(['they held a street party, and somebody toasted you.', 'a child there has your name.', 'the trees are taller than the houses.'])}` : `${b.name}: ${pick(['the balconies are on the news.', 'every door sticks. They blame you, by name.', 'somebody has painted something about you on the wall.'])}`, 'money');
    }
    const value = companyValue(s);
    if (c.debt > 0 && (c.shortYears >= 3 || value < 0)) companyFails(s);
    else if (c.debt > 0) log(s, `${c.name} cannot pay its bills. It is ${fmtMoney(c.debt)} behind. Put money in, or sell something.`, 'money');
  }
});

PROPERTY_MARKS.maker = ['Place maker', 'Finish a development.', null];
PROPERTY_MARKS.town = ['On the map', 'Finish a new town.', null];

/* ---------------- Landlord: rent roll and the yearly round ---------------- */

registerPopup('rent_roll', s => {
  const list = s.person.homes.filter(h => !livesIn(s, h) && h.kind !== 'land');
  if (!list.length) return null;
  const rows = list.map(h => {
    const r = homeRentNow(s, h);
    const net = r - Math.round(h.value * 0.01) - (h.mortgage > 0 ? Math.round(h.mortgage * h.rate) : 0);
    const who = h.pool ? `${h.pool.filled} of ${flatsOf(h)} let, mood ${Math.round(h.pool.mood)}` : h.tenant ? `${esc(h.tenant.name)}${h.tenant.lease > 0 ? `, ${h.tenant.lease} yr left` : ''}${h.tenant.owed ? `, owes ${fmtMoney(h.tenant.owed)}` : ', paid up'}` : h.short ? 'Holiday lets' : 'Empty';
    return `<div class="item"><div class="item-info"><div class="item-title">${esc(h.name)}</div><div class="muted small">${who}. Condition ${Math.round(h.cond)}${h.co ? '. Company' : ''}</div></div><div style="text-align:right"><b>${shortMoney(r)}</b><div class="small ${net < 0 ? 'debt' : 'gain'}">${pct(net / Math.max(1, h.value))} a year</div></div></div>`;
  }).join('');
  const total = list.reduce((t, h) => t + homeRentNow(s, h), 0);
  return { title: 'Rent roll', icon: '🧾', text: `${fmtMoney(total)} a year if everybody pays. The percentage is what is left after upkeep and interest.`, html: rows };
});

const LANDLORD_ROUND = [
  ['inspect', 'Inspect every home', '🔦', 'You find small things while they are small.', 0.0012, (s, h) => { h.cond = clamp(h.cond + 6, 0, 100); }, 'You found a tap, a gutter, and a parrot nobody had mentioned.'],
  ['boilers', 'Service all the boilers', '🔥', 'Warm people pay on time.', 0.002, (s, h) => { h.cond = clamp(h.cond + 4, 0, 100); moodOf(h, 9); h.safe = true; }, 'One of them was from 1974, and proud of it.'],
  ['raise', 'Raise every rent by 6%', '📈', 'More money. Fewer smiles.', 0, (s, h) => { h.rentLevel = Math.min(1.4, Math.round((h.rentLevel + 0.06) * 100) / 100); moodOf(h, -11); }, 'You used the word "regrettably". They underlined it.'],
  ['cut', 'Take 6% off every rent', '🕊️', 'People stay for years.', 0, (s, h) => { h.rentLevel = Math.max(0.7, Math.round((h.rentLevel - 0.06) * 100) / 100); moodOf(h, 13); }, 'Somebody rang to ask if it was a mistake.'],
  ['meet', 'Meet the residents', '☕', 'Tea, and a list.', 0, (s, h) => moodOf(h, 7), 'The list had thirty-one things on it. Nine of them were the bins.']
];
function moodOf(h, v) { if (h.pool) h.pool.mood = clamp(h.pool.mood + v, 0, 100); else if (h.tenant) h.tenant.bond = clamp(h.tenant.bond + v, 0, 100); }
registerPopup('landlord', s => {
  const list = s.person.homes.filter(h => h.rented && h.kind !== 'land');
  if (!list.length) return null;
  const v = list.reduce((t, h) => t + h.value, 0);
  return { title: 'Your year as a landlord', icon: '🔑', text: 'Each once a year, for everything you let. Leases keep their rent until they end.', options: LANDLORD_ROUND.map(r => { const c = Math.round(v * r[4]); return { label: r[1], icon: r[2], desc: r[3], fx: c ? [[fmtMoney(c), 'cost']] : [], act: 'landlord_do', args: [r[0]], locked: usedThisYear(s, 'll_' + r[0]) ? 'Done this year.' : (r[0] === 'raise' && usedThisYear(s, 'll_cut')) || (r[0] === 'cut' && usedThisYear(s, 'll_raise')) ? 'Not in the same year.' : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null }; }) };
});
registerAct('landlord_do', (s, id) => {
  const r = LANDLORD_ROUND.find(x => x[0] === id);
  const list = s.person.homes.filter(h => h.rented && h.kind !== 'land');
  const c = Math.round(list.reduce((t, h) => t + h.value, 0) * r[4]);
  if (!r || !list.length || s.person.money < c || usedThisYear(s, 'll_' + id) || (id === 'raise' && usedThisYear(s, 'll_cut')) || (id === 'cut' && usedThisYear(s, 'll_raise'))) return null;
  markUsed(s, 'll_' + id);
  s.person.money -= c;
  for (const h of list) r[5](s, h);
  if (id === 'cut') adjust(s, { karma: 3 });
  if (id === 'raise') adjust(s, { karma: -2 });
  return { ok: true, text: r[6], stay: true };
});

/* ---------------- Your own landlord ---------------- */

const LANDLORD_NATURES = {
  kind: { label: 'Kind', desc: 'Leaves tomatoes on the step.', rise: 0, fix: 0.9, back: [85, 100] },
  absent: { label: 'Never there', desc: 'You have a number. It rings in an empty room.', rise: 1, fix: 0.3, back: [40, 100] },
  strict: { label: 'Strict', desc: 'Has views about bicycles in the hall.', rise: 2, fix: 0.65, back: [60, 100] },
  greedy: { label: 'Greedy', desc: 'Once charged you for a key you still had.', rise: 5, fix: 0.2, back: [0, 60] }
};
function newTenancy(deposit) { return { name: `${pick(['Mr', 'Mrs', 'Ms'])} ${pick(LAST_NAMES)}`, nature: weightedPick(Object.keys(LANDLORD_NATURES), k => ({ kind: 3, absent: 3, strict: 3, greedy: 2 }[k])), years: 0, deposit: deposit || 0, factor: 1 }; }
// Leaving: some or all of the deposit comes back.
function endTenancy(s) {
  const p = s.person;
  const t = p.tenancy;
  p.tenancy = null;
  if (!t || !t.deposit) return '';
  const n = LANDLORD_NATURES[t.nature];
  const got = Math.round(t.deposit * rand(n.back[0], n.back[1]) / 100);
  p.money += got;
  const text = got >= t.deposit * 0.95 ? `${t.name} gave back your whole deposit, ${fmtMoney(got)}.` : `${t.name} kept ${fmtMoney(t.deposit - got)} of your deposit, for "${pick(['general air', 'a mark that was there before you', 'cleaning the cleaning', 'one hook'])}".`;
  log(s, text, 'money');
  return text;
}
function yearTenancy(s) {
  const p = s.person;
  if (p.housing !== 'renting' || p.age < 18) { if (p.tenancy) endTenancy(s); return; }
  if (!p.tenancy) { p.tenancy = newTenancy(0); return; }
  const t = p.tenancy;
  t.years++;
  const n = LANDLORD_NATURES[t.nature];
  if (n.rise && t.years > 1) t.factor = clamp(Math.round((t.factor + rand(0, n.rise) / 100) * 100) / 100, 0.8, 1.25);
}
registerPopup('my_landlord', s => {
  const t = s.person.tenancy;
  if (!t) return null;
  const n = LANDLORD_NATURES[t.nature];
  const once = k => usedThisYear(s, 'my_' + k) ? 'You asked this year.' : null;
  return { title: `Your landlord, ${esc(t.name)}`, icon: '🔑', text: n.desc, html: kvRow('Nature', t.years ? n.label : 'Too early to say') + kvRow('Rent', `${fmtMoney(rentCost(s))} a year`) + kvRow('Deposit held', fmtMoney(t.deposit)) + kvRow('Here for', `${t.years} year${t.years === 1 ? '' : 's'}`) + '<div style="height:10px"></div>', options: [
    { label: 'Ask for repairs', icon: '🔧', desc: 'The window has not closed since you moved in.', act: 'my_repair', locked: once('repair') },
    { label: 'Ask for a lower rent', icon: '💬', desc: 'Better odds the longer you have been a quiet tenant.', act: 'my_rent', locked: once('rent') },
    { label: 'Paint it yourself', icon: '🎨', desc: 'It is not yours. It feels like it, for a while.', fx: [['$400', 'cost'], ['Happiness +4']], act: 'my_paint', locked: once('paint') || (s.person.money < 400 ? 'Needs $400.' : null) }] };
});
registerAct('my_repair', s => { const t = s.person.tenancy; if (!t || usedThisYear(s, 'my_repair')) return null; markUsed(s, 'my_repair'); const ok = chance(LANDLORD_NATURES[t.nature].fix); adjust(s, ok ? { happiness: 4, stress: -2 } : { stress: 3 }); return { ok, text: ok ? 'A man came with a bag, looked at the window, and spoke to it. It closes.' : 'You were told that the window is "characterful".', stay: true }; });
registerAct('my_rent', s => { const t = s.person.tenancy; if (!t || usedThisYear(s, 'my_rent')) return null; markUsed(s, 'my_rent'); const ok = chance({ kind: 0.5, absent: 0.35, strict: 0.25, greedy: 0.08 }[t.nature] + Math.min(0.25, t.years * 0.05)); if (ok) t.factor = Math.max(0.8, Math.round((t.factor - 0.06) * 100) / 100); return { ok, text: ok ? 'They looked at you for a long time, and took 6% off.' : 'They laughed, and then saw that you meant it, and then laughed again.', stay: true }; });
registerAct('my_paint', s => { if (!s.person.tenancy || s.person.money < 400 || usedThisYear(s, 'my_paint')) return null; markUsed(s, 'my_paint'); s.person.money -= 400; adjust(s, { happiness: 4, creative: 1 }); return { ok: true, text: 'The colour was called Distant Biscuit. It is yellow.', stay: true }; });

/* ---------------- Trouble, with a story ---------------- */

const letHomes = s => s.person.homes.filter(h => h.rented && (h.tenant || (h.pool && h.pool.filled)));
const bigLet = s => letHomes(s).slice().sort((a, b) => b.value - a.value)[0];
const payAnyway = (s, v) => payOrOwe(s.person, Math.round(v));
const ESTATE_EVENTS = [
  { id: 'let_flood', minAge: 18, maxAge: 95, cooldown: 7, weight: 5, cond: s => letHomes(s).length > 0, title: 'Water', text: s => `A pipe has burst in your ${bigLet(s).name.toLowerCase()}. It is three in the morning, and the ceiling is on the sofa.`,
    choices: [
      { label: 'Go there now, with buckets', effect: s => { const h = bigLet(s); payAnyway(s, h.value * 0.004); moodOf(h, 22); adjust(s, { stress: 5, karma: 4 }); return 'You bailed until it got light. Somebody made you toast. They will tell people about this.'; } },
      { label: 'Send a plumber at nine', effect: s => { const h = bigLet(s); payAnyway(s, h.value * 0.007); moodOf(h, -4); return 'He came at eleven. By then it had found the electricity.'; } },
      { label: 'Say it is condensation', effect: s => { const h = bigLet(s); h.cond = clamp(h.cond - 25, 0, 100); moodOf(h, -30); adjust(s, { karma: -7 }); return 'They sent you a photograph of a duck in the hall. It may have been a joke.'; } }] },
  { id: 'let_arrears', minAge: 18, maxAge: 95, cooldown: 5, weight: 5, cond: s => s.person.homes.some(h => h.tenant && h.tenant.type !== 'dream'), title: 'No rent this month', text: s => { const h = s.person.homes.find(x => x.tenant && x.tenant.type !== 'dream'); return `${h.tenant.name} has lost a job and cannot pay. They told you before you noticed.`; },
    choices: [
      { label: 'Give them half a year', effect: s => { const h = s.person.homes.find(x => x.tenant && x.tenant.type !== 'dream'); payAnyway(s, marketRent(s, h) * 0.4); h.tenant.bond = clamp(h.tenant.bond + 35, 0, 100); adjust(s, { karma: 8, happiness: 3 }); if (chance(0.6)) h.tenant.type = 'dream'; return 'In spring they paid all of it back at once, in an envelope with a drawing on it.'; } },
      { label: 'Agree a plan in writing', effect: s => { const h = s.person.homes.find(x => x.tenant && x.tenant.type !== 'dream'); payAnyway(s, marketRent(s, h) * 0.12); h.tenant.bond = clamp(h.tenant.bond + 8, 0, 100); return 'It was a fair plan. You both kept to most of it.'; } },
      { label: 'Ask them to leave', effect: s => { const h = s.person.homes.find(x => x.tenant && x.tenant.type !== 'dream'); h.tenant = null; adjust(s, { karma: -9 }); return 'They left the key on the table, on top of a clean cloth.'; } }] },
  { id: 'let_union', minAge: 21, maxAge: 95, cooldown: 12, weight: 5, cond: s => s.person.homes.some(h => h.pool && flatsOf(h) >= 6 && (h.rentLevel > 1.05 || h.pool.mood < 45)), title: 'A tenants\' union', text: () => 'Every window in the building has the same poster in it. You are on the poster. It is not a good likeness, but it is a good poster.',
    choices: [
      { label: 'Meet them, and give way on rent', effect: s => { for (const h of s.person.homes) if (h.pool) { h.rentLevel = Math.max(0.8, h.rentLevel - 0.12); moodOf(h, 25); } adjust(s, { karma: 5 }); return 'They had made sandwiches in case it went on all night. It took twenty minutes. You all ate them anyway.'; } },
      { label: 'Fix everything on their list', effect: s => { const list = s.person.homes.filter(h => h.pool); payAnyway(s, list.reduce((t, h) => t + h.value, 0) * 0.008); for (const h of list) { h.cond = clamp(h.cond + 20, 0, 100); moodOf(h, 18); } return 'It cost a great deal. The poster came down, one window at a time.'; } },
      { label: 'Sit it out', effect: s => { for (const h of s.person.homes) if (h.pool) { moodOf(h, -20); h.pool.filled = Math.round(h.pool.filled * 0.8); } adjust(s, { stress: 8, karma: -5 }); return 'A song was written. It is quite catchy, and it is about you.'; } }] },
  { id: 'let_paper', minAge: 21, maxAge: 95, cooldown: 10, weight: 4, cond: s => letHomes(s).some(h => h.cond < 45), title: 'The newspaper', text: s => `A reporter has been inside your ${letHomes(s).find(h => h.cond < 45).name.toLowerCase()}. She has photographs, and a ruler, and in one photograph the ruler is in the wall.`,
    choices: [
      { label: 'Repair it all before Sunday', effect: s => { const bad = letHomes(s).filter(h => h.cond < 45); payAnyway(s, bad.reduce((t, h) => t + h.value * 0.03, 0)); for (const h of bad) h.cond = 75; return 'The headline was "Landlord Fixes Wall". It was on page nine.'; } },
      { label: 'Give her an interview', effect: s => { if (statCheck(s.person.stats.looks, 55, 'looks')) { adjust(s, { stress: 3 }); return 'You were charming, sorry and brief. She wrote that you seemed tired, which was true.'; } adjust(s, { happiness: -8, karma: -3 }); return 'You said "with respect" eleven times. She printed all eleven.'; } },
      { label: 'Say nothing', effect: s => { adjust(s, { happiness: -6, karma: -4 }); s.person.bank.credit = clamp(s.person.bank.credit - 15, 300, 850); return 'They used an old picture of you laughing.'; } }] },
  { id: 'rent_notice', minAge: 19, maxAge: 90, cooldown: 9, weight: 4, cond: s => s.person.housing === 'renting' && s.person.tenancy && s.person.tenancy.years >= 2 && s.person.tenancy.nature !== 'kind', title: 'A letter from your landlord', text: s => `${s.person.tenancy.name} would like the place back. For a nephew. You have never heard of a nephew.`,
    choices: [
      { label: 'Ask to meet the nephew', effect: s => { if (statCheck(s.person.stats.smarts, 55, 'smarts')) return 'There was a long pause on the telephone. You can stay.'; const t = endTenancy(s); payAnyway(s, 600); s.person.rental = null; s.person.tenancy = newTenancy(0); return `There was a nephew. He was very tall. You found somewhere else. ${t}`; } },
      { label: 'Offer to pay a little more', effect: s => { s.person.tenancy.factor = Math.min(1.25, Math.round((s.person.tenancy.factor + 0.1) * 100) / 100); return 'The nephew, it turned out, had other plans.'; } },
      { label: 'Pack', effect: s => { const t = endTenancy(s); payAnyway(s, 600); adjust(s, { stress: 6 }); s.person.rental = null; s.person.tenancy = newTenancy(0); return `Everything you own went into nineteen boxes, one of them marked "?". ${t}`; } }] },
  { id: 'dev_protest', minAge: 21, maxAge: 95, cooldown: 6, weight: 7, cond: s => !!s.person.estate && s.person.estate.devs.some(d => d.step === 'build' && d.builder && !d.frozen), title: 'Someone is up a tree', text: s => { const d = s.person.estate.devs.find(x => x.step === 'build' && x.builder && !x.frozen); return `Work at ${d.name} has stopped. There is a retired teacher in the oak, with a flask, and she says she has all winter.`; },
    choices: [
      { label: 'Keep the oak', effect: s => { const d = s.person.estate.devs.find(x => x.step === 'build' && x.builder && !x.frozen); d.goodwill += 15; const v = Math.round(DEV_SIZES[d.size].cost * 0.008); d.put += v; payOrOwe(s.person.estate, v); adjust(s, { karma: 4 }); return `You moved four houses to the left. The oak is on the brochure now. So, slightly, is she. It cost ${fmtMoney(v)}.`; } },
      { label: 'Go up and talk', effect: s => { const d = s.person.estate.devs.find(x => x.step === 'build' && x.builder && !x.frozen); if (statCheck(s.person.stats.fitness, 50, 'fitness')) { d.goodwill += 10; return 'You shared the flask. It was not tea. She came down on your arm.'; } adjust(s, { health: -4 }); return 'You got as far as the second branch. She came down to help you.'; } },
      { label: 'Wait for the winter', effect: s => { const d = s.person.estate.devs.find(x => x.step === 'build' && x.builder && !x.frozen); d.left++; d.goodwill -= 10; adjust(s, { karma: -4 }); return 'She did have all winter. You lost a year.'; } }] }
];
for (const e of ESTATE_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- The Development screen ---------------- */

function devStatus(s, d) {
  if (d.frozen) return 'Frozen by a court.';
  if (d.step === 'permission') return d.mix ? `The council is reading it. ${d.bribed ? 'It looks promising.' : `About ${permissionOdds(s, d, d.mix)}% likely.`}` : 'It needs permission.';
  if (d.step === 'money') return 'Permission granted. It needs money.';
  if (d.step === 'build') return d.builder ? `Building, about ${d.left} year${d.left === 1 ? '' : 's'} to go. Quality ${Math.round(d.quality)}.` : 'Ready to build. It needs a builder.';
  return d.plan ? `${Math.round(d.sold * 100)}% sold.` : 'Built. It needs buyers.';
}
function stepTrack(d) {
  const at = DEV_STEPS.findIndex(x => x[0] === d.step);
  return `<div class="track">${DEV_STEPS.map((x, i) => `<span class="${i < at ? 'done-step' : i === at ? 'now' : ''}"><i></i>${x[1]}</span>`).join('')}</div>`;
}
function renderEstate() {
  const p = G.person;
  const c = p.estate;
  const old = (p.oldBuilt || []);
  const map = b => `<div class="item"><div class="item-info"><div class="item-title">${esc(b.name)}</div><div class="muted small">${b.homes} homes, ${AREAS[b.area]}, ${b.year}. ${b.mood >= 70 ? 'People love it there.' : b.mood >= 45 ? 'People like it well enough.' : 'People write letters about it.'}</div></div><span class="${b.profit < 0 ? 'debt' : 'gain'}">${b.profit < 0 ? '' : '+'}${shortMoney(b.profit)}</span></div>`;
  if (!c) return `<div class="card"><h2>Property company</h2><p class="small muted" style="margin:0 0 10px">Buy land, argue with the council, find the money, build, and sell. From six houses to a whole town. A company keeps its debts away from yours.</p>
      ${kvRow('Property you own', fmtMoney(propertyTotal(G)))}${kvRow('You need', fmtMoney(COMPANY_FLOOR))}
      <div class="opts" style="margin-top:10px">${optionButton({ label: 'Start a property company', icon: '🏗️', act: 'popup_open', args: ['co_new'], locked: companyBlocker(G) })}</div></div>
    ${old.length ? `<div class="card"><h2>What you built</h2>${old.map(map).join('')}</div>` : ''}`;
  const staff = c.staff.map(id => ESTATE_STAFF[id].label).join(', ') || 'Nobody yet';
  return `<div class="card"><h2>${esc(c.name)}</h2>
      <div class="networth">${fmtMoney(companyValue(G))}</div>
      <div class="trio"><div><small>In the bank</small><b class="gain">${shortMoney(c.money)}</b></div><div><small>Owes</small><b class="debt">${shortMoney(c.loan + c.debt + c.devs.reduce((t, d) => t + d.lent, 0))}</b></div><div><small>Homes inside</small><b>${companyHomes(G).length}</b></div></div>
      ${c.debt > 0 ? `<p class="small debt">${fmtMoney(c.debt)} of bills are unpaid. After three years like this, or once it owes more than it owns, it goes under.</p>` : ''}
      <div style="height:6px"></div>${kvRow('Staff', staff)}${kvRow('Made so far', `${c.made < 0 ? '-' : ''}${fmtMoney(Math.abs(c.made))}`)}
      <div class="row wrap">${actBtn('Money', 'popup_open', ['co_money'])}${actBtn('Homes', 'popup_open', ['co_homes'], '', !p.homes.length)}${actBtn('Staff', 'popup_open', ['co_staff'])}${actBtn('Close it', 'popup_open', ['co_close'])}</div></div>
    ${c.devs.map(d => `<div class="card"><h2>${DEV_SIZES[d.size].homes} homes in ${AREAS[d.area]}</h2><div class="dev-name">${esc(d.name)}</div>${stepTrack(d)}<p class="small muted" style="margin:8px 0 10px">${devStatus(G, d)} Spent so far: ${fmtMoney(d.put + d.lent + d.fund)}.${d.lent ? ` The bank is owed ${fmtMoney(d.lent)}.` : ''}</p>
      <div class="opts">${devOptions(G, d).map(optionButton).join('')}</div></div>`).join('')}
    <div class="card"><h2>Something new</h2><div class="opts">${optionButton({ label: 'Look for land', icon: '🌱', desc: `${c.devs.length} of ${MAX_DEVS} developments under way.`, act: 'popup_open', args: ['dev_land'], locked: c.devs.length >= MAX_DEVS ? 'You have your hands full.' : null })}</div></div>
    ${c.built.length || old.length ? `<div class="card"><h2>What you built</h2>${c.built.concat(old).slice().reverse().map(map).join('')}</div>` : ''}`;
}
registerTab({ id: 'estate', label: 'Building', order: 51.5, show: s => s.person.age >= 18, render: () => renderEstate() });
