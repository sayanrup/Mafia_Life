/* ============================================================
   SECOND CHANCE - property: market, areas, renting, letting,
   renovation, managers, land and developments

   s.areas      = { areaId: { phase, left } }
   s.homeMarket = [{ id, name, tier, kind, area, price, cond, fault, deal }]
   person.homes = [{ id, name, tier, kind, area, value, mortgage, rate,
     years, rented, cond, fault, rentLevel, tenant, work, done: [],
     paid, spent, units, sale, short (holiday let), applicants: [],
     co (belongs to the property company, js/estate.js),
     flats, pool: { filled, mood } }]
   tenant = { name, type, years, bond, owed, lease (years left), rent }
   Buildings, and homes past your fifth letting, use `pool` instead of
   a named tenant.
   person gains rental (where you rent), agent (letting agent id),
     landlord: { rent, years }, propertyMarks: [], projects: []
   ============================================================ */

const MORTGAGE_YEARS = 25;

const AREAS = {
  oldtown: 'Old Town', docks: 'The Docks', northside: 'Northside', market: 'Market Quarter', parkside: 'Parkside', hillcrest: 'Hillcrest',
  mills: 'The Mills', garden: 'Garden Suburb', station: 'Station Road', harbor: 'Harborfront', fields: 'Outer Fields', university: 'University Quarter'
};
const AREA_PHASES = {
  rising: { label: 'Rising', grow: [4, 11], rent: 1.05, next: ['settled', 'fancy'], tag: '' },
  settled: { label: 'Settled', grow: [0, 5], rent: 1, next: ['settled', 'crowded', 'rising', 'fading'], tag: '' },
  fancy: { label: 'Sought after', grow: [1, 7], rent: 1.12, next: ['settled', 'crowded'], tag: '' },
  crowded: { label: 'Overbuilt', grow: [-4, 1], rent: 0.88, next: ['settled', 'fading'], tag: 'down' },
  fading: { label: 'Fading', grow: [-6, 0], rent: 0.85, next: ['fading', 'rising', 'settled'], tag: 'down' }
};

// [name, tier, kind, low price, high price, note]
const PROPERTY_TYPES = [
  ['Lock-up garage', 'Starter', 'garage', 14000, 38000, 'Not a home. People keep things in it.'],
  ['Studio apartment', 'Starter', 'flat', 90000, 150000, 'You can cook without getting out of bed.'],
  ['Starter condo', 'Starter', 'flat', 110000, 185000, 'Thin walls, thick carpets.'],
  ['Small bungalow', 'Starter', 'house', 120000, 210000, 'One floor, no excuses.'],
  ['Narrowboat', 'Starter', 'flat', 60000, 115000, 'The address changes. The damp does not.'],
  ['Basement flat', 'Starter', 'flat', 80000, 140000, 'A view of shoes.'],
  ['Mobile home', 'Starter', 'house', 35000, 80000, 'It has not moved since 1988.'],
  ['Three-bedroom house', 'Family', 'house', 210000, 380000, 'A tree, a fence, a neighbour who waves.'],
  ['Townhouse', 'Family', 'house', 260000, 480000, 'Mostly stairs.'],
  ['Suburban home', 'Family', 'house', 230000, 420000, 'The lawn is a commitment.'],
  ['Railway cottage', 'Family', 'house', 190000, 330000, 'You will know the timetable by heart.'],
  ['Converted chapel', 'Family', 'house', 320000, 560000, 'Every cough is an event.'],
  ['Garden maisonette', 'Family', 'flat', 200000, 340000, 'Half a house, all of the garden.'],
  ['Warehouse loft', 'Family', 'flat', 300000, 620000, 'Brick, beams and a heating bill.'],
  ['Farmhouse', 'Family', 'house', 350000, 700000, 'It comes with a barn and an opinion.'],
  ['Corner shop with flat', 'Business', 'shop', 180000, 420000, 'Someone will always want milk.'],
  ['Small office floor', 'Business', 'shop', 300000, 800000, 'Forty desks and one good kettle.'],
  ['Workshop unit', 'Business', 'shop', 150000, 390000, 'Noise is allowed here.'],
  ['Cafe premises', 'Business', 'shop', 220000, 520000, 'It has been four cafes in ten years.'],
  ['Block of six flats', 'Business', 'block', 900000, 2200000, 'Six boilers. Think about that.'],
  ['Luxury penthouse', 'Luxury', 'flat', 900000, 3200000, 'The lift opens into your life.'],
  ['Hillside villa', 'Luxury', 'house', 800000, 2600000, 'The pool sees more sun than you.'],
  ['Country estate', 'Luxury', 'house', 1500000, 6500000, 'There is a room you have not found yet.'],
  ['Lakeside mansion', 'Luxury', 'house', 2400000, 9500000, 'The lake is included, up to the middle.'],
  ['Clifftop castle', 'Luxury', 'house', 6000000, 24000000, 'Cold, magnificent, slightly damp.'],
  ['Building plot', 'Land', 'land', 30000, 140000, 'Nettles today.'],
  ['Woodland', 'Land', 'land', 40000, 180000, 'It asks nothing of you.'],
  ['Farmland', 'Land', 'land', 90000, 600000, 'Good soil and a stubborn gate.']
];

const FAULTS = [
  { id: 'damp', label: 'rising damp', cost: 9000 }, { id: 'roof', label: 'a tired roof', cost: 16000 }, { id: 'wiring', label: 'wiring from another century', cost: 11000 },
  { id: 'crack', label: 'a crack that has a name', cost: 24000 }, { id: 'boundary', label: 'a neighbour who disputes the fence', cost: 6000 }
];

// [id, label, desc, cost at $300k, value %, rent %, condition, years, kinds]
const RENOVATIONS = [
  ['paint', 'Paint and carpets', 'Quick, cheap, forgiving.', 6000, 3, 5, 14, 0, 'flat house shop block'],
  ['kitchen', 'New kitchen', 'The room people buy.', 20000, 8, 9, 15, 0, 'flat house block'],
  ['bathroom', 'New bathroom', 'Water where it should be.', 13000, 5, 7, 12, 0, 'flat house block'],
  ['garden', 'Garden', 'It will look like nothing until May.', 9000, 4, 4, 5, 0, 'house'],
  ['insulate', 'Insulation and heat pump', 'Warm, quiet, smug.', 21000, 8, 8, 16, 0, 'flat house block shop'],
  ['solar', 'Solar panels', 'The roof gets a job.', 15000, 5, 4, 5, 0, 'house shop block'],
  ['extension', 'Extension', 'One more room, one more year.', 60000, 19, 16, 8, 1, 'house'],
  ['loft', 'Loft conversion', 'The boxes have to go somewhere.', 45000, 16, 13, 12, 1, 'house'],
  ['basement', 'Dig out the basement', 'Do not ask what they found.', 90000, 21, 15, 12, 2, 'house'],
  ['pool', 'Swimming pool', 'Lovely for nine weeks.', 70000, 13, 14, 4, 1, 'house'],
  ['smart', 'Smart home', 'The lights know you are home. So does the fridge.', 18000, 5, 7, 5, 0, 'flat house block'],
  ['restore', 'Full restoration', 'Down to the bones and back.', 130000, 33, 24, 60, 2, 'house flat block'],
  ['terrace', 'Roof terrace', 'You and the pigeons.', 48000, 17, 14, 6, 1, 'flat block'],
  ['shopfit', 'Refit the shop floor', 'New front, new rent.', 38000, 13, 20, 22, 1, 'shop'],
  ['furnish', 'Furnish it', 'A bed, a table, and four chairs that agree with each other.', 9000, 1, 12, 4, 0, 'flat house'],
  ['laundry', 'Washing machine and dishwasher', 'The two quietest arguments in the world, ended.', 4500, 1, 6, 3, 0, 'flat house block'],
  ['fibre', 'Fast internet, paid for', 'Nobody has ever thanked a landlord so warmly.', 2500, 1, 5, 0, 0, 'flat house block shop'],
  ['windows', 'New windows', 'You can no longer hear the road, or what next door thinks.', 17000, 6, 7, 12, 0, 'flat house block shop'],
  ['locks', 'Good locks, and lights outside', 'They come home later now, and sleep better.', 5000, 2, 5, 4, 0, 'flat house block shop garage'],
  ['parking', 'A place to park', 'In this town. Imagine.', 14000, 6, 8, 2, 0, 'flat house block shop'],
  ['door', 'A door that opens by itself', 'You press it twice, to watch.', 6000, 7, 10, 14, 0, 'garage']
];
const RENO_BY_ID = Object.fromEntries(RENOVATIONS.map(r => [r[0], r]));

const AGENTS = {
  local: { label: 'Local letting agent', fee: 0.1, floor: 50, tenant: 0, desc: 'Finds tenants and fixes what breaks.' },
  agency: { label: 'Established agency', fee: 0.13, floor: 68, tenant: 15, desc: 'Better tenants, better upkeep.' },
  premium: { label: 'Premium property firm', fee: 0.17, floor: 80, tenant: 30, desc: 'They iron the curtains.' }
};
const TENANTS = [
  { id: 'dream', label: 'Dream tenant', min: 82, pay: 1, wear: 1, lines: ['painted the fence without being asked', 'sent a photo of the cherry tree in flower'] },
  { id: 'good', label: 'Good tenant', min: 50, pay: 1, wear: 2, lines: ['paid on the first of every month', 'asked permission to hang a mirror'] },
  { id: 'fair', label: 'Average tenant', min: 22, pay: 0.96, wear: 4, lines: ['was late twice and sorry once', 'has a drum kit, it turns out'] },
  { id: 'bad', label: 'Difficult tenant', min: 0, pay: 0.7, wear: 9, lines: ['removed a wall', 'keeps something in the bath and will not say what'] }
];
const RENTALS = [
  { id: 'share', label: 'Room in a shared house', cost: 7800, joy: -1, desc: 'Four people, one fridge, many labels.' },
  { id: 'studio', label: 'Studio', cost: 11400, joy: 0, desc: 'Everything within reach.' },
  { id: 'onebed', label: 'One-bedroom flat', cost: 15000, joy: 1, desc: 'A door you can close.' },
  { id: 'house', label: 'Small house', cost: 24000, joy: 2, desc: 'A hall. An actual hall.' },
  { id: 'penthouse', label: 'City penthouse', cost: 84000, joy: 4, desc: 'The doorman knows your name.' }
];
function rentCost(s) {
  const p = s.person;
  const r = RENTALS.find(x => x.id === p.rental);
  const k = p.tenancy ? p.tenancy.factor : 1;
  if (r) return Math.round(r.cost * k);
  // Nobody chose a place yet: people take what they can afford, up to a one-bed.
  const third = (p.job ? takeHome(jobSalary(p.job)) : p.retired ? p.pension : 0) / 3;
  return clamp(Math.round(third / 100) * 100, RENTALS[0].cost, RENT_PER_YEAR) * k;
}

/* ---------------- Numbers ---------------- */

function mortgageRate(s) {
  const c = s.person.bank ? s.person.bank.credit : 650;
  return clamp(Math.round((0.035 + (780 - c) / 280 * 0.055) * 1000) / 1000, 0.035, 0.09) - (onBoard(s, 'bank') ? 0.005 : 0);
}
// Fixed yearly payment that pays a loan off over `years`.
function annuity(principal, rate, years) {
  if (years <= 0) return principal;
  if (rate <= 0) return principal / years;
  return principal * rate / (1 - Math.pow(1 + rate, -years));
}
function homeEquity(s) { return (s.person.homes || []).reduce((t, h) => t + h.value - h.mortgage, 0); }
function areaOf(s, id) { return s.areas[id] || (s.areas[id] = { phase: 'settled', left: rand(2, 6) }); }
function areaPhase(s, id) { return AREA_PHASES[areaOf(s, id).phase]; }
// What rents do in an area, year by year: its own number, pulled towards what the
// area is like now. was: last year's, so that you can see which way it went.
const RENT_DRIFT = { rising: [2, 6], settled: [-1, 2], fancy: [1, 4], crowded: [-6, -1], fading: [-5, 0] };
function rentIndex(s, id) { const a = areaOf(s, id); if (!a.rent) { a.rent = AREA_PHASES[a.phase].rent; a.was = a.rent; } return a.rent; }
function yearAreaRent(s, id) { const a = areaOf(s, id); const now = rentIndex(s, id); const d = RENT_DRIFT[a.phase]; a.was = now; a.rent = Math.round(clamp(now * (1 + rand(d[0] * 10, d[1] * 10) / 1000) + (AREA_PHASES[a.phase].rent - now) * 0.2, 0.7, 1.4) * 1000) / 1000; }
const areaRentMove = (s, id) => { rentIndex(s, id); const a = areaOf(s, id); return Math.round((a.rent / a.was - 1) * 1000) / 10; };
const plusMinus = (v, unit) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${unit === '$' ? fmtMoney(Math.abs(v)) : Math.abs(v) + (unit || '')}`;
const areaRentWord = (s, id) => { const m = areaRentMove(s, id); return m === 0 ? 'rents steady' : `rents ${m > 0 ? 'up' : 'down'} ${Math.abs(m)}%`; };
const LEASE_STEP = 0.08; // the most a rent moves in a year under a lease
// What a buyer pays: poor condition costs up to 30%.
function saleValue(h) { return Math.round(h.value * (0.7 + 0.3 * Math.min(1, h.cond / 75)) - (h.fault ? FAULTS.find(f => f.id === h.fault).cost : 0)); }
function marketRent(s, h) {
  if (h.kind === 'land') return Math.round(h.value * 0.015);
  const base = h.kind === 'shop' ? 0.082 : h.kind === 'block' ? 0.078 : h.kind === 'garage' ? 0.07 : h.value > 1000000 ? 0.045 : 0.064;
  const boost = h.done.reduce((t, id) => t + (RENO_BY_ID[id] ? RENO_BY_ID[id][5] : 0), 0);
  return Math.round(h.value * base * (h.units > 1 ? 1.25 : 1) * rentIndex(s, h.area) * (0.55 + 0.45 * Math.min(1, h.cond / 70)) * (1 + boost / 400));
}
// The going rate after a renovation: what it is worth to you, before you pay.
function rentAfter(s, h, r) { const c = Object.assign({}, h, { done: h.done.slice() }); renoEffect(c, r); return marketRent(s, c); }
function renoEffect(h, r) { if (!h.done.includes(r[0])) { h.done.push(r[0]); h.value = Math.round(h.value * (1 + r[4] / 100)); } h.cond = clamp(h.cond + r[6], 0, 100); }
function renoCost(h, r) { return Math.round(r[3] * Math.max(0.5, Math.pow(h.value / 300000, 0.85)) / 100) * 100; }
function depositPct(s, kind) {
  const c = s.person.bank.credit;
  return (c >= 740 ? 0.1 : c >= 640 ? 0.15 : 0.2) + (kind === 'shop' || kind === 'block' || kind === 'land' ? 0.1 : 0);
}
// Whose money pays for this home: yours, or the company's.
function purseOf(s, h) { return h.co && s.person.estate ? s.person.estate : s.person; }
function flatsOf(h) { return h.flats || (h.kind === 'block' ? (h.units > 1 ? h.units : 6) : 1); }
function occupied(h) { return !!h.tenant || !!(h.pool && h.pool.filled > 0); }
const NAMED_LETS = 5;
function usesPool(s, h) { return flatsOf(h) >= 3 || s.person.homes.filter(x => x !== h && x.rented && !x.pool && !x.short).length >= NAMED_LETS; }
// This year's rent if everybody pays, after the agent's fee.
function homeRentNow(s, h) {
  const fee = s.person.agent ? 1 - AGENTS[s.person.agent].fee : 1;
  if (h.short || !h.rented) return h.short ? Math.round(marketRent(s, h)) : 0;
  if (h.pool) return Math.round(marketRent(s, h) * h.rentLevel * h.pool.filled / flatsOf(h) * fee);
  if (!h.tenant) return 0;
  return Math.round((h.tenant.rent || marketRent(s, h) * h.rentLevel) * fee);
}
function livesIn(s, h) { return s.person.housing === 'owned' && s.person.homeId === h.id; }
function homeById(s, id) { return s.person.homes.find(h => h.id === id); }

/* ---------------- Market ---------------- */

function makeListing(s, t) {
  const area = pick(Object.keys(AREAS));
  const deal = chance(0.12);
  const up = { rising: 1.02, settled: 1, fancy: 1.18, crowded: 0.94, fading: 0.86 }[areaOf(s, area).phase];
  const years = Math.max(0, s.year - s.person.birthYear);
  const price = rand(t[3], t[4]) * up * (0.85 + economyOf(s).score / 400) * Math.pow(1.012, Math.min(60, years)) * (deal ? 0.8 : 1);
  return { id: uid('h'), name: t[0], tier: t[1], kind: t[2], area, note: t[5], price: Math.round(price / 1000) * 1000, cond: t[2] === 'land' ? 100 : rand(28, 92), fault: t[2] !== 'land' && chance(0.3) ? pick(FAULTS).id : null, deal, surveyed: false };
}
function refreshHomeMarket(s) {
  const must = ['Starter', 'Family', 'Luxury', 'Business', 'Land'].map(tier => pick(PROPERTY_TYPES.filter(t => t[1] === tier)));
  const list = must.concat(Array.from({ length: 19 }, () => weightedPick(PROPERTY_TYPES, t => ({ Starter: 5, Family: 5, Business: 2, Luxury: 1, Land: 2 }[t[1]]))));
  s.homeMarket = list.map(t => makeListing(s, t));
}

// Why you can't buy with a mortgage. null means you can.
function mortgageBlocker(s, l, price) {
  const p = s.person;
  const need = Math.round(price * depositPct(s, l.kind)) + Math.round(price * 0.03);
  const min = l.tier === 'Luxury' ? 720 : l.kind === 'shop' || l.kind === 'block' ? 640 : 500;
  if (p.bank.credit < min) return `Needs a credit score of ${min}. Yours is ${p.bank.credit}.`;
  if (p.money < need) return `Needs ${fmtMoney(need)} (deposit and fees). You have ${fmtMoney(p.money)}.`;
  return null;
}
// how: 'mortgage' (default) or 'cash'
function buyHome(s, listingId, how, agreed) {
  const p = s.person;
  if (p.age < 18) return { ok: false, text: 'You need to be 18 to buy a home.' };
  if (p.prison) return { ok: false, text: "You can't buy a home from prison." };
  const l = (s.homeMarket || []).find(x => x.id === listingId);
  if (!l) return { ok: false, text: 'That listing is gone.' };
  const price = agreed || l.price;
  const fees = Math.round(price * 0.03);
  let mortgage = 0;
  if (how === 'cash') {
    if (p.money < price + fees) return { ok: false, text: `Needs ${fmtMoney(price + fees)}. You have ${fmtMoney(p.money)}.` };
    p.money -= price + fees;
  } else {
    const err = mortgageBlocker(s, l, price);
    if (err) return { ok: false, text: err };
    const down = Math.round(price * depositPct(s, l.kind));
    p.money -= down + fees;
    mortgage = price - down;
  }
  const h = normalHome({ id: l.id, name: l.name, tier: l.tier, kind: l.kind, area: l.area, value: Math.round(price / (l.deal ? 0.8 : 1)), mortgage, rate: mortgageRate(s), years: mortgage ? MORTGAGE_YEARS : 0, cond: l.cond, fault: l.fault, paid: price + fees });
  p.homes.push(h);
  s.homeMarket = s.homeMarket.filter(x => x.id !== listingId);
  adjust(s, { happiness: 8 });
  log(s, `You bought a ${l.name.toLowerCase()} in ${AREAS[l.area]} for ${fmtMoney(price)}${mortgage ? `, with a ${Math.round(h.rate * 1000) / 10}% mortgage` : ' in cash'}.`, 'money');
  checkPropertyMarks(s);
  if (p.housing !== 'owned' && ['house', 'flat'].includes(l.kind)) return Object.assign({ ok: true }, moveInto(s, l.id, true));
  if (['house', 'flat'].includes(l.kind)) return { popup: 'move_ask', args: [l.id] };
  return { ok: true, text: `The ${l.name.toLowerCase()} in ${AREAS[l.area]} is yours.` };
}
function normalHome(h) {
  return Object.assign({ tier: 'Family', kind: 'house', area: 'garden', rented: false, cond: 70, fault: null, rentLevel: 1, tenant: null, work: null, done: [], paid: h.value, spent: 0, units: 1, sale: null }, h);
}
function moveInto(s, homeId, quiet) {
  const p = s.person;
  const h = homeById(s, homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  if (!['house', 'flat'].includes(h.kind)) return { ok: false, text: 'Nobody could live there. You checked.' };
  if (occupied(h)) return { ok: false, text: 'Someone lives there already. They pay you for it.' };
  if (h.co) return { ok: false, text: 'It belongs to the company. Take it out of the company first.' };
  h.rented = false;
  p.housing = 'owned';
  p.homeId = homeId;
  const text = quiet ? `You bought a ${h.name.toLowerCase()} and moved in. No more rent!` : `You moved into your ${h.name.toLowerCase()}.`;
  if (!quiet) log(s, text, 'money');
  return { ok: true, text };
}
function toggleRent(s, homeId) {
  const h = homeById(s, homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  if (livesIn(s, h)) return { ok: false, text: 'You live there. Move out before letting it.' };
  h.short = false;
  h.applicants = [];
  if (h.rented) { h.rented = false; const t = h.tenant; h.tenant = null; if (h.pool) { h.pool = null; return { ok: true, text: `Your ${h.name.toLowerCase()} is empty. You can hear the pipes.` }; } return { ok: true, text: t ? `${t.name} moved out of your ${h.name.toLowerCase()}.` : `Your ${h.name.toLowerCase()} is off the letting market.` }; }
  h.rented = true;
  h.sale = null;
  if (usesPool(s, h)) { h.pool = { filled: 0, mood: 60 }; return { ok: true, text: flatsOf(h) > 1 ? `All ${flatsOf(h)} homes are on the market. They will fill when you age up.` : 'You have enough homes now that they are run as a list, not as people. This one will fill when you age up.' }; }
  if (!s.person.agent) makeApplicants(s, h);
  return { ok: true, text: s.person.agent ? `Your agent has listed your ${h.name.toLowerCase()}. A tenant should arrive when you age up.` : `You put a card in the window. Three people have already rung about your ${h.name.toLowerCase()}. Open it again to choose.` };
}
function saleTax(s, h, price) { return livesIn(s, h) ? 0 : Math.max(0, Math.round((price * 0.97 - h.paid - h.spent) * 0.18)); }
// Sell right away for `price` (default: what a buyer would pay today).
function sellHome(s, homeId, price) {
  const p = s.person;
  const h = homeById(s, homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  const got = price || saleValue(h);
  // 18% tax on the profit, but never on the home you live in.
  const tax = saleTax(s, h, got);
  const proceeds = Math.round(got * 0.97 - h.mortgage - tax);
  const purse = purseOf(s, h);
  if (proceeds >= 0) purse.money += proceeds;
  else purse.debt += -proceeds;
  p.homes = p.homes.filter(x => x.id !== homeId);
  if (p.homeId === homeId) { p.homeId = null; p.housing = parents(s).length && p.age < 25 ? 'parents' : 'renting'; }
  const gain = Math.round(got * 0.97 - h.paid - h.spent - tax);
  const text = `You sold your ${h.name.toLowerCase()} for ${fmtMoney(got)}. After fees${tax ? `, ${fmtMoney(tax)} of tax` : ''}${h.mortgage ? ' and the mortgage' : ''} ${h.co ? 'the company has' : 'you have'} ${fmtMoney(Math.abs(proceeds))}${proceeds < 0 ? ' still to pay' : ''}. Overall ${gain >= 0 ? 'profit' : 'loss'}: ${fmtMoney(Math.abs(gain))}.`;
  log(s, text, 'money');
  if (gain >= 50000) markProperty(s, 'flip');
  return { ok: true, text };
}

/* ---------------- Milestones ---------------- */

const PROPERTY_MARKS = {
  first: ['First keys', 'Own a property.', s => s.person.homes.length >= 1], two: ['A spare', 'Own two at once.', s => s.person.homes.length >= 2],
  landlord: ['Landlord', 'Earn a year of rent.', s => s.person.landlord.years >= 1], clear: ['All yours', 'Pay off a mortgage.', null], flip: ['Good eye', 'Make $50,000 on one sale.', null],
  five: ['Portfolio', 'Own five at once.', s => s.person.homes.length >= 5], million: ['A million in bricks', '$1 million of equity.', s => homeEquity(s) >= 1000000], builder: ['Builder', 'Finish a building on your own land.', null]
};
function markProperty(s, id) {
  const p = s.person;
  if (p.propertyMarks.includes(id)) return;
  p.propertyMarks.push(id);
  adjust(s, { happiness: 6 });
  p.bank.credit = clamp(p.bank.credit + 8, 300, 850);
  log(s, `Property milestone: ${PROPERTY_MARKS[id][0]}.`, 'milestone');
}
function checkPropertyMarks(s) {
  for (const [id, m] of Object.entries(PROPERTY_MARKS)) if (m[2] && m[2](s)) markProperty(s, id);
}

/* ---------------- Popups: buying ---------------- */

const kvRow = (k, v) => `<div class="kv"><span class="muted">${k}${termDot(k)}</span><span>${v}</span></div>`;

registerPopup('listing', (s, id) => {
  const l = s.homeMarket.find(x => x.id === id);
  if (!l) return null;
  const f = l.fault && FAULTS.find(x => x.id === l.fault);
  const fake = normalHome({ value: l.price, kind: l.kind, area: l.area, cond: l.cond });
  return {
    title: `${l.name}, ${AREAS[l.area]}`, text: l.note,
    html: kvRow('Price', fmtMoney(l.price) + (l.deal ? ' (a bargain)' : '')) + kvRow('Area', areaPhase(s, l.area).label) + (l.kind === 'land' ? '' : kvRow('Condition', `${l.cond} of 100`)) + kvRow('Could let for', `${fmtMoney(marketRent(s, fake))} a year`)
      + kvRow('Survey', l.surveyed ? (f ? `Found ${f.label}. About ${fmtMoney(f.cost)} to fix.` : 'Nothing wrong with it.') : 'Not done') + kvRow('Mortgage', `${Math.round(depositPct(s, l.kind) * 100)}% down, ${Math.round(mortgageRate(s) * 1000) / 10}% a year`),
    options: [
      { label: 'Offer 10% less', desc: 'They may say no, and then it is gone.', act: 'home_offer', args: [id, 0.9], locked: usedThisYear(s, 'offer_' + id) ? 'You already made an offer.' : null },
      { label: 'Pay the asking price', desc: fmtMoney(l.price), act: 'popup_open', args: ['home_pay', id, l.price] },
      { label: 'Get a survey first', desc: 'Find out what is under the paint.', fx: [['$500', 'cost']], act: 'home_survey', args: [id], locked: l.surveyed ? 'Done.' : s.person.money < 500 ? 'Needs $500.' : null }
    ]
  };
});
registerAct('home_survey', (s, id) => { const l = s.homeMarket.find(x => x.id === id); if (!l || s.person.money < 500) return null; s.person.money -= 500; l.surveyed = true; return { popup: 'listing', args: [id] }; });
registerAct('home_offer', (s, id, pct) => {
  const l = s.homeMarket.find(x => x.id === id);
  if (!l) return null;
  markUsed(s, 'offer_' + id);
  const odds = 45 + (55 - economyOf(s).score) / 2 + (l.surveyed && l.fault ? 25 : 0) - (l.deal ? 25 : 0) + (['fading', 'crowded'].includes(areaOf(s, l.area).phase) ? 12 : 0);
  if (rand(1, 100) <= odds) return { popup: 'home_pay', args: [id, Math.round(l.price * pct / 1000) * 1000] };
  if (chance(0.5)) return { ok: true, title: 'They said no', text: 'The seller laughed, but not cruelly. The asking price still stands.' };
  s.homeMarket = s.homeMarket.filter(x => x.id !== id);
  return { ok: true, title: 'Gone', text: 'Someone else offered more while you were being clever.' };
});
registerPopup('home_pay', (s, id, price) => {
  const l = s.homeMarket.find(x => x.id === id);
  if (!l) return null;
  const down = Math.round(price * depositPct(s, l.kind));
  const fees = Math.round(price * 0.03);
  const cash = price + fees;
  const pay = Math.round(annuity(price - down, mortgageRate(s), MORTGAGE_YEARS));
  return { title: `Agreed at ${fmtMoney(price)}`, options: [
    { label: 'With a mortgage', desc: `${fmtMoney(down + fees)} now, then ${fmtMoney(pay)} a year for ${MORTGAGE_YEARS} years.`, act: 'home_buy', args: [id, 'mortgage', price], locked: s.person.age < 18 ? 'Needs age 18.' : mortgageBlocker(s, l, price) },
    { label: 'In cash', desc: `${fmtMoney(cash)}, and nobody to answer to.`, act: 'home_buy', args: [id, 'cash', price], locked: s.person.age < 18 ? 'Needs age 18.' : s.person.money < cash ? `Needs ${fmtMoney(cash)}. You have ${fmtMoney(s.person.money)}.` : null }], close: 'Walk away' };
});
registerAct('home_buy', (s, id, how, price) => { const r = buyHome(s, id, how, price); return r.popup ? r : Object.assign({ title: 'The keys' }, r); });
registerPopup('move_ask', (s, id) => { const h = homeById(s, id); return h ? { title: 'The keys', icon: '🔑', text: `The ${h.name.toLowerCase()} in ${AREAS[h.area]} is yours. You could live in it.`, options: [{ label: 'Move in', icon: '📦', desc: 'Your old home will be empty. You can let it.', act: 'home_live', args: [id] }, { label: 'Rent it out', icon: '🏷️', act: 'home_let', args: [id] }], close: 'Leave it empty for now' } : null; });

/* ---------------- Popups: owning ---------------- */

registerPopup('home', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const here = livesIn(s, h);
  const f = h.fault && FAULTS.find(x => x.id === h.fault);
  const o = [];
  const go = (label, desc, popup, locked) => o.push({ label, desc, act: 'popup_open', args: [popup, id], locked });
  if (h.kind === 'land') { go('Build on it', 'A house, flats or shops of your own.', 'home_build', h.work ? 'Building already.' : null); }
  else {
    if (['house', 'flat'].includes(h.kind) && !here) o.push({ label: 'Move in', icon: '🔑', desc: 'Your things, their curtains.', act: 'home_live', args: [id], locked: occupied(h) ? 'A tenant lives here.' : h.co ? 'It belongs to the company.' : null });
    if (here) o.push({ label: 'Rent it out', icon: '🏷️', act: 'home_let', args: [id], locked: 'You live here. Move somewhere else first.' });
    if (!here) o.push({ label: h.rented ? (h.pool ? 'Empty the building' : h.tenant ? 'End the tenancy' : 'Stop letting') : 'Rent it out', desc: h.rented ? '' : `About ${fmtMoney(marketRent(s, h))} a year.`, act: 'home_let', args: [id], locked: h.work ? 'Not while the builders are in.' : null });
    if (['house', 'flat'].includes(h.kind) && !here && !h.tenant && !h.pool) o.push({ label: h.short ? 'Stop holiday lets' : 'Holiday lets', desc: h.short ? '' : `Up to ${fmtMoney(marketRent(s, h) * 1.6)} in a good year, much less in a bad one. Wears the place out, and tires you.`, act: 'home_short', args: [id], locked: h.work ? 'Not while the builders are in.' : null });
    if (h.applicants && h.applicants.length && !h.tenant) go('Choose a tenant', 'Three people want it.', 'home_applicants');
    if (h.rented && !h.short) go('Set the rent', `Now ${Math.round(h.rentLevel * 100)}% of the going rate.`, 'home_rent', h.tenant && h.tenant.lease > 0 ? `The lease has ${h.tenant.lease} more year${h.tenant.lease > 1 ? 's' : ''}. Until then it follows the area.` : null);
    if (h.tenant) go('Your tenant', `${esc(h.tenant.name)}, ${TENANTS.find(t => t.id === h.tenant.type).label.toLowerCase()}.`, 'home_tenant');
    go('Renovate and upgrade', `Each one raises the rent. ${h.done.length} done.`, 'home_reno', h.work ? `Work under way: ${h.work.left} year${h.work.left > 1 ? 's' : ''} left.` : null);
    const fix = Math.round((100 - h.cond) * h.value * 0.0006 / 100) * 100;
    o.push({ label: 'Repairs', desc: 'Condition up by 30.', fx: [[fmtMoney(fix), 'cost']], act: 'home_repair', args: [id], locked: h.cond >= 85 ? 'It is in good shape.' : s.person.money < fix ? `Needs ${fmtMoney(fix)}. You have ${fmtMoney(s.person.money)}.` : null });
    if (f) o.push({ label: `Fix ${f.label}`, fx: [[fmtMoney(f.cost), 'cost']], act: 'home_fault', args: [id], locked: s.person.money < f.cost ? `Needs ${fmtMoney(f.cost)}. You have ${fmtMoney(s.person.money)}.` : null });
    if (h.kind === 'house' && h.units === 1) { const c = Math.round(h.value * 0.14 / 1000) * 1000; o.push({ label: 'Split into two flats', desc: 'About 25% more rent and 12% more value.', fx: [[fmtMoney(c), 'cost']], act: 'home_split', args: [id], locked: here ? 'You live here.' : occupied(h) ? 'A tenant lives here.' : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null }); }
  }
  if (h.mortgage > 0) go('Mortgage', `${fmtMoney(h.mortgage)} left at ${Math.round(h.rate * 1000) / 10}%.`, 'home_mortgage');
  go('Sell', `A buyer would pay about ${fmtMoney(saleValue(h))}.`, 'home_sell', h.work ? 'Finish the work first.' : null);
  return { title: `${h.name}, ${AREAS[h.area]}`, text: h.sale ? `On the market at ${fmtMoney(h.sale)}.` : '', options: o,
    html: (h.kind === 'land' ? '' : rentRows(s, h)) + kvRow('Worth', fmtMoney(h.value)) + kvRow('You own', fmtMoney(h.value - h.mortgage)) + (h.kind === 'land' ? '' : kvRow('Condition', `${Math.round(h.cond)} of 100`)) + (h.pool ? kvRow('Let', `${h.pool.filled} of ${flatsOf(h)}`) + kvRow('Mood inside', `${Math.round(h.pool.mood)} of 100`) : '') + (h.co ? kvRow('Owner', esc(s.person.estate ? s.person.estate.name : 'The company')) : '') + kvRow('Area', `${areaPhase(s, h.area).label}, ${areaRentWord(s, h.area)}`) + kvRow('Spent so far', fmtMoney(h.paid + h.spent)) + '<div style="height:10px"></div>' };
});
registerAct('home_live', (s, id) => moveInto(s, id));
registerAct('home_let', (s, id) => toggleRent(s, id));
registerAct('home_repair', (s, id) => {
  const h = homeById(s, id);
  const fix = Math.round((100 - h.cond) * h.value * 0.0006 / 100) * 100;
  if (s.person.money < fix) return null;
  s.person.money -= fix; h.spent += fix; h.cond = clamp(h.cond + 30, 0, 100);
  return { ok: true, text: 'The gutter was replaced. So, while they were there, was everything near the gutter.' };
});
registerAct('home_fault', (s, id) => {
  const h = homeById(s, id);
  const f = h && FAULTS.find(x => x.id === h.fault);
  if (!f || s.person.money < f.cost) return null;
  s.person.money -= f.cost; h.spent += f.cost; h.fault = null; h.cond = clamp(h.cond + 8, 0, 100);
  return { ok: true, text: `No more ${f.label.replace(/^an? /, '')}. The house stands a little straighter.` };
});
registerAct('home_split', (s, id) => {
  const h = homeById(s, id);
  const c = Math.round(h.value * 0.14 / 1000) * 1000;
  if (!h || h.units > 1 || s.person.money < c) return null;
  s.person.money -= c; h.spent += c; h.units = 2; h.kind = 'block'; h.value = Math.round(h.value * 1.12); h.name = `Pair of flats (${h.name.toLowerCase()})`;
  return { ok: true, text: 'One front door, two doorbells, twice the opinions.' };
});
// Without an agent you choose who gets the keys.
registerPopup('home_applicants', (s, id) => {
  const h = homeById(s, id);
  if (!h || h.tenant || !h.applicants || !h.applicants.length) return null;
  return { title: 'Three people came to look', text: `For your ${h.name.toLowerCase()} in ${AREAS[h.area]}. You can only go on what you see.`,
    options: h.applicants.map((t, i) => ({ label: `${esc(t.name)}, ${t.work}`, desc: t.hint, fx: [[`Offers ${fmtMoney(marketRent(s, h) * t.offer)} a year`]], act: 'popup_open', args: ['home_lease', id, i] })), close: 'Keep looking' };
});
const LEASES = [[1, 'One year', 'You can both change your minds.'], [2, 'Two years', 'They stay for two. So does the agreement.'], [3, 'Three years', 'Quiet. The best tenants like it.']];
registerPopup('home_lease', (s, id, i) => {
  const h = homeById(s, id);
  const t = h && h.applicants && h.applicants[i];
  if (!t || h.tenant) return null;
  return { title: `A lease for ${esc(t.name)}`, icon: '✍️', text: `They will not leave before it ends. The rent follows the area and your renovations, by ${LEASE_STEP * 100}% a year at most for the area.`, options: LEASES.map(([n, label, desc]) => ({ label, desc, fx: [[`${fmtMoney(marketRent(s, h) * t.offer)} a year`]], act: 'applicant_take', args: [id, i, n] })), close: 'Back' };
});
registerAct('applicant_take', (s, id, i, years) => {
  const h = homeById(s, id);
  const t = h && h.applicants && h.applicants[i];
  if (!t || h.tenant) return null;
  h.tenant = { name: t.name, type: t.type, years: 0, bond: 60 + ((years || 1) - 1) * 4, owed: 0, lease: years || 1, rent: Math.round(marketRent(s, h) * t.offer) };
  h.rentLevel = t.offer;
  h.applicants = [];
  log(s, `${t.name} moved into your ${h.name.toLowerCase()}.`, 'money');
  return { ok: true, title: 'You handed over the keys', text: `${t.name} walked through every room with one hand on the wall.` };
});
const APPLICANT_HINTS = {
  dream: ['Brought references, and a cake.', 'Asked where the stopcock was. Knew what a stopcock was.', 'Has lived in one place for nine years. The landlord cried.'], good: ['Arrived on time, with a pen.', 'Asked about the neighbours before the view.', 'Steady, polite, in a slight hurry.'],
  fair: ['Between jobs, but only just.', 'Asked if the walls were thin. Did not say why.', 'References to follow.'], bad: ['Wants to move in today. Tonight, if possible.', 'Asked twice whether you live nearby.', 'Can pay in cash. Would like to pay in cash.']
};
function makeApplicants(s, h) {
  const jobs = ['nurse', 'student', 'plumber', 'teacher', 'drummer', 'accountant', 'chef', 'driver', 'writer', 'electrician', 'dentist', 'retired sailor'];
  h.applicants = Array.from({ length: 3 }, () => {
    const t = newTenant(s, h);
    // The keenest offers do not always come from the best people.
    const offer = { dream: 0.95, good: 1, fair: 1.05, bad: 1.15 }[t.type] + rand(-5, 5) / 100;
    return { name: t.name, type: t.type, work: pick(jobs), offer: Math.round(offer * 20) / 20, hint: pick(APPLICANT_HINTS[chance(0.85) ? t.type : pick(Object.keys(APPLICANT_HINTS))]) };
  });
}
registerAct('home_short', (s, id) => {
  const h = homeById(s, id);
  if (!h || h.tenant || livesIn(s, h)) return null;
  if (h.pool) return null;
  h.short = !h.short;
  h.rented = h.short;
  h.applicants = [];
  return { ok: true, text: h.short ? 'You bought nine identical mugs and a picture of a boat. Strangers will sleep here now.' : 'You took the picture of the boat down.' };
});
registerPopup('home_rent', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const m = marketRent(s, h);
  return { title: 'Set the rent', text: `The going rate is ${fmtMoney(m)} a year.`, options: [[0.8, 'Below the market', 'Tenants stay, and are careful.'], [1, 'The going rate', 'Fair.'], [1.15, 'A little high', 'They may leave.'], [1.35, 'As much as you dare', 'They will leave.']].map(([v, label, desc]) => ({ label, desc: `${fmtMoney(m * v)} a year. ${desc}`, act: 'home_rent_set', args: [id, v], locked: h.rentLevel === v ? 'Set now.' : null })) };
});
registerAct('home_rent_set', (s, id, v) => { const h = homeById(s, id); if (!h || (h.tenant && h.tenant.lease > 0)) return null; h.rentLevel = v; if (h.tenant) { if (h.tenant.lease > 0) return null; h.tenant.bond = clamp(h.tenant.bond - (v - 1) * 40, 0, 100); } if (h.pool) h.pool.mood = clamp(h.pool.mood - (v - 1) * 40, 0, 100); return { popup: 'home', args: [id] }; });
registerPopup('home_tenant', (s, id) => {
  const h = homeById(s, id);
  const t = h && h.tenant;
  if (!t) return null;
  const used = usedThisYear(s, 'tenant_' + id) ? 'You spoke this year.' : null;
  return { title: esc(t.name), text: `${TENANTS.find(x => x.id === t.type).label}, ${t.years} year${t.years === 1 ? '' : 's'}. ${t.lease > 0 ? `Lease: ${t.lease} more year${t.lease > 1 ? 's' : ''}.` : 'No lease.'} On terms with you: ${Math.round(t.bond)}.`, meter: t.bond || 1, options: [
    { label: 'Drop by with a plant', act: 'tenant_act', args: [id, 'visit'], locked: used }, { label: 'Chase the rent', desc: 'Gets the money. Costs the mood.', act: 'tenant_act', args: [id, 'chase'], locked: used || (t.owed ? null : 'Nothing is owed.') },
    { label: 'Offer a new lease', desc: `Two more years at ${fmtMoney(marketRent(s, h) * h.rentLevel)}.`, act: 'tenant_act', args: [id, 'renew'], locked: t.lease > 0 ? 'The lease is still running.' : t.bond < 35 ? 'They would rather not.' : null },
    { label: 'Evict them', desc: t.lease > 0 ? 'Breaking a lease costs a quarter of a year of rent.' : 'Costs a month of rent in fees.', act: 'tenant_act', args: [id, 'evict'] }] };
});
registerAct('tenant_act', (s, id, what) => {
  const h = homeById(s, id);
  const t = h && h.tenant;
  if (!t) return null;
  if (what === 'visit') { markUsed(s, 'tenant_' + id); t.bond = clamp(t.bond + 12, 0, 100); return { ok: true, text: 'The plant is still alive. That says a great deal.' }; }
  if (what === 'chase') { markUsed(s, 'tenant_' + id); const got = Math.round(t.owed * rand(40, 100) / 100); s.person.money += got; t.owed = 0; t.bond = clamp(t.bond - 15, 0, 100); return { ok: true, text: `You stood on the step until the money came out: ${fmtMoney(got)}.` }; }
  if (what === 'renew') { if (t.lease > 0 || t.bond < 35) return null; t.lease = 2; t.rent = Math.round(marketRent(s, h) * h.rentLevel); t.bond = clamp(t.bond + 6, 0, 100); return { ok: true, text: 'They signed at the kitchen table, on top of a jigsaw.' }; }
  s.person.money = Math.max(0, s.person.money - Math.round(marketRent(s, h) / (t.lease > 0 ? 4 : 12)));
  h.tenant = null; adjust(s, { karma: t.type === 'bad' ? 0 : -5, stress: 4 });
  return { ok: true, text: t.type === 'bad' ? 'They left. So did two of the doors.' : 'They left the place cleaner than they found it, which was hard to look at.' };
});
registerPopup('home_reno', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const rentNow = h.tenant && h.tenant.rent ? h.tenant.rent : marketRent(s, h); const rate = marketRent(s, h);
  return { title: 'Renovate and upgrade', icon: '🔧', text: `Condition ${Math.round(h.cond)}. Worth ${fmtMoney(h.value)}. Rent ${fmtMoney(rentNow)} a year. ${h.done.length ? `${h.done.length} done so far.` : 'Nothing done yet.'}`, options: RENOVATIONS.filter(r => r[8].split(' ').includes(h.kind)).map(r => {
    const c = renoCost(h, r);
    return { label: r[1], desc: `${r[2]}${r[7] ? ` Takes ${r[7]} year${r[7] > 1 ? 's' : ''}.` : ''}`, fx: [[fmtMoney(c), 'cost'], ...(h.done.includes(r[0]) && r[0] !== 'paint' ? [] : [[`Rent ${plusMinus(Math.round(rentNow * (rentAfter(s, h, r) / Math.max(1, rate) - 1)), '$')} a year`], ...(h.done.includes(r[0]) ? [] : [[`Value ${plusMinus(Math.round(h.value * r[4] / 100), '$')}`]]), [`Condition +${r[6]}`]])], act: 'reno_do', args: [id, r[0]],
      locked: h.done.includes(r[0]) && r[0] !== 'paint' ? 'Done.' : occupied(h) && r[7] ? 'Not while someone lives there.' : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null };
  }) };
});
registerAct('reno_do', (s, id, rid) => {
  const h = homeById(s, id);
  const r = RENO_BY_ID[rid];
  const c = h && renoCost(h, r);
  if (!h || h.work || s.person.money < c || (h.done.includes(rid) && rid !== 'paint')) return null;
  s.person.money -= c; h.spent += c;
  if (r[7]) { h.work = { id: rid, left: r[7] }; return { ok: true, text: `The builders came at seven with a radio. They will be here for ${r[7] === 1 ? 'a year' : 'two years'}.` }; }
  const more = finishReno(s, h, r);
  return { ok: true, title: r[1], text: `${pick(['It smells of paint and possibility.', 'It took three weeks, which they had called four days.', 'You keep going in just to turn the lights on.'])} ${h.tenant ? `${h.tenant.name} pays ${fmtMoney(h.tenant.rent)} a year now.` : `It would let for ${fmtMoney(marketRent(s, h))} a year now, ${plusMinus(more, '$')}.`}`, stay: true };
});
// Whoever lives there pays for the better place from the same day.
function finishReno(s, h, r) {
  const before = marketRent(s, h);
  renoEffect(h, r);
  const after = marketRent(s, h);
  if (h.tenant && h.tenant.rent) h.tenant.rent = Math.round(h.tenant.rent * after / Math.max(1, before));
  if (h.tenant) h.tenant.bond = clamp(h.tenant.bond + 3, 0, 100);
  return after - before;
}
registerPopup('home_mortgage', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const now = mortgageRate(s);
  const part = [0.1, 0.25, 1].map(x => Math.min(h.mortgage, Math.round(h.mortgage * x)));
  return { title: 'Mortgage', text: `${fmtMoney(h.mortgage)} left, ${h.years} years, ${fmtMoney(annuity(h.mortgage, h.rate, h.years))} a year.`, options: part.map((v, i) => ({ label: i === 2 ? 'Pay it all off' : `Pay ${fmtMoney(v)}`, desc: i === 2 ? fmtMoney(v) : '', act: 'mortgage_pay', args: [id, v], locked: s.person.money < v ? `Needs ${fmtMoney(v)}. You have ${fmtMoney(s.person.money)}.` : null }))
    .concat([{ label: 'Switch to today\'s rate', desc: `From ${Math.round(h.rate * 1000) / 10}% to ${Math.round(now * 1000) / 10}%.`, fx: [[fmtMoney(h.mortgage * 0.01), 'cost']], act: 'mortgage_switch', args: [id], locked: now >= h.rate ? 'Today\'s rate is no better.' : s.person.money < h.mortgage * 0.01 ? 'You cannot cover the fee.' : null }]) };
});
registerAct('mortgage_pay', (s, id, v) => {
  const h = homeById(s, id);
  if (!h || s.person.money < v) return null;
  s.person.money -= v; h.mortgage -= v;
  if (h.mortgage <= 0) { h.mortgage = 0; h.years = 0; markProperty(s, 'clear'); return { ok: true, text: 'The bank sent a letter. It had one line in it. You framed it.' }; }
  return { ok: true, text: `${fmtMoney(h.mortgage)} to go.` };
});
registerAct('mortgage_switch', (s, id) => { const h = homeById(s, id); s.person.money -= Math.round(h.mortgage * 0.01); h.rate = mortgageRate(s); return { ok: true, text: `You now pay ${Math.round(h.rate * 1000) / 10}%.` }; });
registerPopup('home_sell', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const v = saleValue(h);
  const lost = h.value - v;
  return { title: `Sell your ${h.name.toLowerCase()}`, text: `It could be worth ${fmtMoney(h.value)}.${lost > 5000 ? ` Its condition is costing you ${fmtMoney(lost)}.` : ''}`, options: [
    { label: `Sell now for ${fmtMoney(v * 0.97)}`, desc: 'A quick sale to a patient buyer.', fx: saleTax(s, h, v * 0.97) ? [[`Tax ${fmtMoney(saleTax(s, h, v * 0.97))}`, 'cost']] : [['No tax']], act: 'home_sell', args: [id, Math.round(v * 0.97)] },
    { label: `List it at ${fmtMoney(v)}`, desc: 'Usually sells within a year.', act: 'home_list', args: [id, v] },
    { label: `List it at ${fmtMoney(v * 1.12)}`, desc: 'It may take years. It may not sell.', act: 'home_list', args: [id, Math.round(v * 1.12)] },
    ...(h.sale ? [{ label: 'Take it off the market', act: 'home_list', args: [id, null] }] : [])] };
});
registerAct('home_sell', (s, id, price) => sellHome(s, id, price));
registerAct('home_list', (s, id, price) => { const h = homeById(s, id); h.sale = price; if (price) { h.rented = h.rented && !!h.tenant; } return { ok: true, text: price ? 'A board went up. The neighbours came out to read it.' : 'You took the board down.' }; });

const BUILDS = [['cabin', 'A cabin', 60000, 1.35, 'Small bungalow', 'house', 1], ['family', 'A family house', 190000, 1.3, 'Suburban home', 'house', 2], ['flats', 'A block of six flats', 780000, 1.28, 'Block of six flats', 'block', 2], ['shops', 'A row of shops', 420000, 1.28, 'Corner shop with flat', 'shop', 2]];
registerPopup('home_build', (s, id) => ({ title: 'Build on your land', text: 'Costs run over. They always run over.', options: BUILDS.map(b => ({ label: b[1], desc: `Takes ${b[6]} year${b[6] > 1 ? 's' : ''}. Usually worth more than it costs.`, fx: [[fmtMoney(b[2]), 'cost']], act: 'build_do', args: [id, b[0]], locked: s.person.money < b[2] ? `Needs ${fmtMoney(b[2])}. You have ${fmtMoney(s.person.money)}.` : null })) }));
registerAct('build_do', (s, id, bid) => { const h = homeById(s, id); const b = BUILDS.find(x => x[0] === bid); if (!h || h.kind !== 'land' || h.work || s.person.money < b[2]) return null; s.person.money -= b[2]; h.spent += b[2]; h.work = { build: bid, left: b[6] }; return { ok: true, text: 'A man in a hat drew a line on the ground with a can of paint. It has begun.' }; });

registerPopup('rentals', s => ({ title: 'Places to rent', options: RENTALS.map(r => ({ label: r.label, desc: r.desc, fx: [[`${fmtMoney(r.cost)} a year`, 'cost'], ...(r.joy ? [[`Happiness ${r.joy > 0 ? '+' : ''}${r.joy} a year`, r.joy < 0 ? 'down' : '']] : [])], act: 'rental_take', args: [r.id], locked: s.person.age < 18 ? 'Needs age 18.' : s.person.housing === 'renting' && s.person.rental === r.id ? 'You live here.' : s.person.money < r.cost / 6 ? `Needs ${fmtMoney(r.cost / 6)} for the deposit.` : null })) }));
registerAct('rental_take', (s, id) => {
  const r = RENTALS.find(x => x.id === id);
  const p = s.person;
  if (!r || p.age < 18 || p.money < r.cost / 6) return null;
  p.money -= Math.round(r.cost / 6);
  const back = p.tenancy ? endTenancy(s) : '';
  p.tenancy = newTenancy(Math.round(r.cost / 6));
  p.housing = 'renting'; p.rental = id; p.homeId = null;
  log(s, `You moved into a ${r.label.toLowerCase()}.`, 'money');
  return { ok: true, text: `${r.desc} The first night, you slept on a coat.${back ? ` ${back}` : ''}` };
});
registerPopup('agents', s => ({ title: 'Letting agents', text: 'They find tenants, chase rent and keep every let home above a set condition. Repairs are billed to you.', options: Object.entries(AGENTS).map(([id, a]) => ({ label: a.label, desc: a.desc, fx: [[`${Math.round(a.fee * 100)}% of rent`, 'cost'], [`Condition ${a.floor}+`]], act: 'agent_set', args: [id], locked: s.person.agent === id ? 'Your agent now.' : null })).concat(s.person.agent ? [{ label: 'Do it yourself', desc: 'Cheaper. Louder phone.', act: 'agent_set', args: [null] }] : []) }));
registerAct('agent_set', (s, id) => { s.person.agent = id; return { ok: true, text: id ? `${AGENTS[id].label} has your keys, labelled.` : 'You have your keys back in a biscuit tin.' }; });

// Projects started before js/estate.js replaced them still finish.
const PROJECTS = [['terrace', 'A terrace of twelve houses'], ['quarter', 'A new quarter with a square'], ['tower', 'A tower with your name on it']];
/* ---------------- Every year ---------------- */

function newTenant(s, h) {
  const a = AGENTS[s.person.agent];
  const roll = rand(0, 99) + (a ? a.tenant : 0) + (h.cond - 60) / 3 - (h.rentLevel - 1) * 60;
  const t = TENANTS.find(x => roll >= x.min) || TENANTS[TENANTS.length - 1];
  const g = pick(['male', 'female']);
  return { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, type: t.id, years: 0, bond: 55, owed: 0, lease: 1, rent: Math.round(marketRent(s, h) * h.rentLevel) };
}
// A building, or one of many: people come and go without you meeting them.
function yearPool(s, h, notes) {
  const p = s.person;
  const all = flatsOf(h);
  const run = p.agent || (h.co && hasStaff(s, 'manager'));
  const m = h.pool;
  m.mood = clamp(m.mood + (56 - (h.rentLevel - 1) * 90 + (h.cond - 60) / 3 + (run ? 6 : 0) - m.mood) * 0.35 + rand(-3, 3), 0, 100);
  const want = clamp(0.98 - Math.max(0, h.rentLevel - 1) * 1.1 - Math.max(0, 55 - m.mood) / 160 - (h.cond < 45 ? 0.15 : 0) + (run ? 0.02 : 0), 0.15, 1);
  m.filled = clamp(all === 1 ? (chance(want) ? 1 : 0) : Math.round(m.filled + (all * want - m.filled) * 0.8), 0, all);
  h.cond = clamp(h.cond - rand(2, 4), 0, 100);
  if (all >= 6 && chance(0.5)) notes.push(`${h.name}: ${m.mood >= 50 ? pick(['somebody has put geraniums on every landing.', 'the residents won second prize for the courtyard.', 'two people from the third floor got married.']) : pick(['the lift has a sign on it. The sign is old.', 'somebody moved out in the night, with the radiators.', 'there is a petition about the stairs.'])}`);
  return Math.round(marketRent(s, h) * h.rentLevel * m.filled / all * (m.mood < 35 ? 0.88 : 0.97) * (p.agent ? 1 - AGENTS[p.agent].fee : 1));
}
function yearHome(s, h, notes) {
  const p = s.person;
  const purse = purseOf(s, h);
  const ph = areaPhase(s, h.area);
  h.value = Math.max(1000, Math.round(h.value * (1 + (rand(ph.grow[0], ph.grow[1]) + (economyOf(s).score - 58) / 14) / 100)));
  if (h.kind !== 'land') h.cond = clamp(h.cond - rand(1, 4), 0, 100);
  if (h.fault && chance(0.2)) h.cond = clamp(h.cond - 12, 0, 100);
  if (h.work) {
    h.work.left--;
    if (h.work.left <= 0) {
      if (h.work.build) { const b = BUILDS.find(x => x[0] === h.work.build); h.name = b[4]; h.kind = b[5]; h.value = Math.round(h.value + b[2] * b[3] * rand(85, 112) / 100); h.cond = 100; markProperty(s, 'builder'); notes.push(`The building on your land in ${AREAS[h.area]} is finished. It is worth ${fmtMoney(h.value)}.`); }
      else { const more = finishReno(s, h, RENO_BY_ID[h.work.id]); notes.push(`The work on your ${h.name.toLowerCase()} is finished. It can ask ${fmtMoney(more)} a year more in rent.`); }
      h.work = null;
    }
  }
  let rent = 0;
  if (h.short && h.rented && !h.work) {
    rent = Math.round(marketRent(s, h) * rand(50, 165) / 100 * economyFactor(s));
    h.cond = clamp(h.cond - 7, 0, 100);
    if (!p.agent) adjust(s, { stress: 3 });
    if (chance(0.3)) notes.push(pick(['A guest left a review of the kettle.', 'Somebody\'s stag party met your neighbours.', 'A couple got engaged in your spare home. They took a towel.']));
  } else if (h.pool && h.rented && !h.work) {
    rent = yearPool(s, h, notes);
  } else if (h.rented && !h.work) {
    if (!h.tenant) { if (chance(p.agent ? 0.95 : 0.8)) { h.tenant = newTenant(s, h); notes.push(`${h.tenant.name} moved into your ${h.name.toLowerCase()}.`); h.applicants = []; } }
    else {
      const t = h.tenant;
      const type = TENANTS.find(x => x.id === t.type);
      t.years++;
      // A lease follows the area, a step at a time. Without one it is the going rate.
      const goal = Math.round(marketRent(s, h) * h.rentLevel);
      const old = t.rent || goal;
      t.rent = t.lease > 0 ? Math.round(old * (1 + clamp(goal / Math.max(1, old) - 1, -LEASE_STEP, LEASE_STEP))) : goal;
      t.moved = t.rent - old;
      if (Math.abs(t.moved) >= old * 0.02) notes.push(`The rent on your ${h.name.toLowerCase()} in ${AREAS[h.area]} went ${t.moved > 0 ? 'up' : 'down'} to ${fmtMoney(t.rent)} a year. The area is ${areaPhase(s, h.area).label.toLowerCase()}.`);
      const agreed = t.rent;
      const bound = t.lease > 1;
      if (t.lease > 0) t.lease--;
      rent = Math.round(agreed * type.pay * (p.agent ? 1 - AGENTS[p.agent].fee : 1));
      if (type.pay < 1) t.owed += Math.round(marketRent(s, h) * (1 - type.pay));
      h.cond = clamp(h.cond - type.wear, 0, 100);
      t.bond = clamp(t.bond - (h.rentLevel - 1) * 30 - (h.cond < 40 ? 10 : 0) + 2, 0, 100);
      if (chance(0.25)) notes.push(`${t.name} ${pick(type.lines)}.`);
      if (!bound && chance(0.1 + (60 - t.bond) / 200 + Math.max(0, h.rentLevel - 1) * 0.8)) { notes.push(`${t.name} moved out of your ${h.name.toLowerCase()}.`); h.tenant = null; if (!p.agent) makeApplicants(s, h); }
    }
  }
  const got = rent;
  const floor = Math.max(p.agent ? AGENTS[p.agent].floor : 0, h.co && hasStaff(s, 'manager') ? 60 : 0);
  if (h.rented && !h.short && !h.work && h.cond < floor) { const c = Math.round((floor - h.cond) * h.value * 0.0006); h.cond = floor; rent -= c; h.spent += c; }
  if (rent >= 0) purse.money += rent; else payOrOwe(purse, -rent);
  if (h.rented) { p.landlord.rent += rent; p.landlord.got = (p.landlord.got || 0) + got; p.landlord.fix = (p.landlord.fix || 0) + got - rent; p.landlord.run = (p.landlord.run || 0) + Math.round(h.value * 0.01) + (h.mortgage > 0 ? Math.round(h.mortgage * h.rate) : 0); }
  // Upkeep and local tax: 1% of value.
  const upkeep = Math.round(h.value * 0.01);
  let missed = payOrOwe(purse, upkeep);
  let costs = upkeep;
  if (h.mortgage > 0) {
    const pay = Math.round(annuity(h.mortgage, h.rate, h.years));
    const interest = Math.round(h.mortgage * h.rate);
    missed = payOrOwe(purse, pay) || missed;
    costs += interest;
    h.mortgage = Math.max(0, h.mortgage - (pay - interest));
    h.years = Math.max(0, h.years - 1);
    if (h.mortgage === 0) { notes.push(`You paid off the mortgage on your ${h.name.toLowerCase()}!`); markProperty(s, 'clear'); }
  }
  // The company answers for its own bills (js/estate.js).
  if (purse !== p) { purse.rent = (purse.rent || 0) + rent - costs; return false; }
  return missed;
}
// Pay from cash, or put what is missing on the debt. Returns true if you fell short.
function payOrOwe(p, amount) {
  if (p.money >= amount) { p.money -= amount; return false; }
  p.debt += amount - Math.max(0, p.money);
  p.money = 0;
  return true;
}

function ensureProperty(s) {
  const p = s.person;
  p.homes = (p.homes || []).map(h => normalHome(h));
  // Blocks used to have a single tenant.
  for (const h of p.homes) if (h.rented && !h.pool && !h.short && flatsOf(h) >= 3) { h.pool = { filled: h.tenant ? flatsOf(h) - 1 : 0, mood: 60 }; h.tenant = null; h.applicants = []; }
  s.areas = s.areas || {};
  for (const id of Object.keys(AREAS)) if (!s.areas[id]) s.areas[id] = { phase: pick(['rising', 'settled', 'settled', 'settled', 'fancy', 'crowded', 'fading']), left: rand(2, 7) };
  s.homeMarket = (s.homeMarket || []).filter(l => l.area);
  if (p.homeId === undefined) p.homeId = null;
  if (p.rental === undefined) p.rental = null;
  if (p.agent === undefined) p.agent = null;
  p.landlord = p.landlord || { rent: 0, years: 0 };
  p.propertyMarks = p.propertyMarks || [];
  p.projects = p.projects || [];
}
registerSystem({
  id: 'property', order: 49,
  init(s) { s.person.homes = []; s.homeMarket = []; ensureProperty(s); },
  migrate: ensureProperty,
  heir(oldS, ns) {
    const op = oldS.person;
    const np = ns.person;
    np.homes = []; ns.homeMarket = []; np.homeId = null;
    ns.areas = JSON.parse(JSON.stringify(oldS.areas || {}));
    ensureProperty(ns);
    // The family home comes to you; the rest is shared out.
    const list = (op.homes || []).slice().sort((a, b) => (b.id === op.homeId) - (a.id === op.homeId)).filter(h => !h.co).filter((h, i) => heirGetsHome(oldS, h, i)).concat((op.homes || []).filter(h => h.co));
    for (const h of list) { np.homes.push(Object.assign({}, h, { sale: null })); log(ns, `You inherited the ${h.id === op.homeId ? 'family ' : ''}${h.name.toLowerCase()} in ${AREAS[h.area]}.`, 'money'); }
    const home = np.homes.find(h => ['house', 'flat'].includes(h.kind) && !occupied(h) && !h.co);
    if (home && np.age >= 18) { home.rented = false; np.housing = 'owned'; np.homeId = home.id; }
  },
  year(s) {
    const p = s.person;
    for (const [id, a] of Object.entries(s.areas)) {
      a.left--;
      if (a.left > 0) { yearAreaRent(s, id); continue; }
      a.phase = pick(AREA_PHASES[a.phase].next);
      a.left = rand(3, 8);
      yearAreaRent(s, id);
      if (p.homes.some(h => h.area === id)) log(s, `${AREAS[id]} is now ${AREA_PHASES[a.phase].label.toLowerCase()}: ${areaRentWord(s, id)}.`, 'money');
    }
    if (p.age >= 18) refreshHomeMarket(s);
    if (p.housing === 'renting') { const r = RENTALS.find(x => x.id === p.rental); if (r && r.joy) adjust(s, { happiness: r.joy }); }
    p.landlord.rent = 0; p.landlord.got = 0; p.landlord.fix = 0; p.landlord.run = 0;
    const notes = [];
    let missed = false;
    for (const h of p.homes.slice()) {
      missed = yearHome(s, h, notes) || missed;
      if (h.sale && !h.work && chance(clamp(0.72 - (h.sale / saleValue(h) - 1) * 4 + (economyOf(s).score - 55) / 200, 0.05, 0.95))) sellHome(s, h.id, h.sale);
    }
    if (missed) p.flags.shortfall = true;
    if (p.landlord.rent > 0) p.landlord.years++;
    for (const d of p.projects) { d.left--; if (d.left <= 0) { const back = Math.round(d.put * rand(85, 175) / 100 * economyFactor(s)); p.money += back; notes.push(`Your development is finished. You put in ${fmtMoney(d.put)} and got back ${fmtMoney(back)}.`); } }
    p.projects = p.projects.filter(d => d.left > 0);
    notes.slice(0, 4).forEach(t => log(s, t, 'money'));
    checkPropertyMarks(s);
  }
});

/* ---------------- The Property screen ---------------- */

let MARKET_TIER = 'all';
let MARKET_OPEN = false;
function uiMarket(tier) { MARKET_TIER = tier; MARKET_OPEN = true; render(); }

// Last year: what came in, what the agent spent on repairs, what the homes cost to keep.
function landlordRows(l) {
  if (l.got === undefined) return kvRow('Rent last year', fmtMoney(l.rent));
  if (!l.got && !l.fix && !l.run) return '';
  return kvRow('Rent last year', fmtMoney(l.got)) + (l.fix ? kvRow('Repairs by the agent', plusMinus(-l.fix, '$')) : '') + kvRow('Upkeep and interest', plusMinus(-l.run, '$')) + kvRow('Left for you', plusMinus(l.got - l.fix - l.run, '$').replace('+', ''));
}
// What a home brings in, and why.
const rentPaid = (s, h) => (h.pool ? Math.round(marketRent(s, h) * h.rentLevel * h.pool.filled / flatsOf(h)) : h.tenant ? h.tenant.rent || Math.round(marketRent(s, h) * h.rentLevel) : h.short ? Math.round(marketRent(s, h)) : 0);
function rentRows(s, h) {
  const rate = marketRent(s, h);
  const now = rentPaid(s, h);
  const bare = marketRent(s, Object.assign({}, h, { done: [], value: h.value / h.done.reduce((t, id) => t * (1 + (RENO_BY_ID[id] ? RENO_BY_ID[id][4] : 0) / 100), 1) }));
  const move = h.tenant && h.tenant.moved ? ` (${plusMinus(h.tenant.moved, '$')})` : '';
  return kvRow('Rent you get', now ? `${fmtMoney(now)} a year${move}` : livesIn(s, h) ? 'You live here' : 'Nothing yet') + (now ? kvRow('Each month', fmtMoney(now / 12)) : '') + (now && s.person.agent && !h.short ? kvRow('After the agent\'s fee', `${fmtMoney(homeRentNow(s, h))} a year`) : '') + kvRow('Going rate', `${fmtMoney(rate)} a year`) + (h.done.length ? kvRow('Of that, from renovations', `${fmtMoney(Math.max(0, rate - bare))} a year`) : '');
}
function renderProperty() {
  const p = G.person;
  if (p.age >= 18 && !G.homeMarket.length) refreshHomeMarket(G);
  const where = p.prison ? 'Prison cell' : p.age < 18 || p.housing === 'parents' ? 'With your parents' : p.housing === 'owned' ? `Your own ${homeById(G, p.homeId) ? homeById(G, p.homeId).name.toLowerCase() : 'home'}` : `${(RENTALS.find(r => r.id === p.rental) || { label: 'Rented flat' }).label}, ${fmtMoney(rentCost(G))} a year`;
  const homes = p.homes.map(h => {
    const state = livesIn(G, h) ? 'You live here' : h.work ? `Builders in, ${h.work.left} yr left` : h.pool ? `${h.pool.filled} of ${flatsOf(h)} let` : h.tenant ? `Let to ${esc(h.tenant.name)}` : h.short ? 'Holiday lets' : h.applicants && h.applicants.length ? 'Three people want it' : h.rented ? 'Looking for a tenant' : h.sale ? `For sale at ${fmtMoney(h.sale)}` : 'Empty';
    const can = ['house', 'flat'].includes(h.kind) && !h.co && !livesIn(G, h) && !occupied(h) && p.age >= 18 && !p.prison;
    const letIt = h.kind !== 'land' && !livesIn(G, h) && !h.rented && !h.short && !h.work && p.age >= 18 && !p.prison;
    const choose = h.rented && !h.tenant && h.applicants && h.applicants.length;
    const side = [can ? actBtn('Move in', 'home_live', [h.id]) : '', letIt ? actBtn('Rent out', 'home_let', [h.id]) : '', choose ? actBtn('Choose tenant', 'popup_open', ['home', h.id]) : ''].filter(Boolean);
    if (h.kind !== 'land' && !h.work && !p.prison && p.age >= 18) side.push(actBtn('Renovate', 'popup_open', ['home_reno', h.id]));
    const gets = rentPaid(G, h); const rentFx = h.kind === 'land' ? [] : gets ? [[`Rent ${fmtMoney(gets)} a year`]] : [[`Would let for ${fmtMoney(marketRent(G, h))} a year`, 'cost']];
    return (side.length ? '<div class="with-btn">' : '') + optionButton({ label: `${h.name}, ${AREAS[h.area]}`, desc: `${state}. Worth ${fmtMoney(h.value)}${h.mortgage ? `, ${fmtMoney(h.mortgage)} owed` : ''}.`, act: 'popup_open', args: ['home', h.id], fx: h.kind === 'land' ? [] : rentFx.concat([[`Condition ${Math.round(h.cond)}`, h.cond < 45 ? 'down' : ''], [`${areaPhase(G, h.area).label}, ${areaRentWord(G, h.area)}`, areaRentMove(G, h.area) < 0 ? 'down' : '']]).concat(h.fault ? [['Has a fault', 'down']] : []) }) + (side.length ? `<div class="side">${side.join('')}</div></div>` : '');
  }).join('') || '<div class="muted">You don\'t own any property yet.</div>';
  const tiers = ['all', 'Starter', 'Family', 'Luxury', 'Business', 'Land'];
  const list = G.homeMarket.filter(l => MARKET_TIER === 'all' || l.tier === MARKET_TIER).sort((a, b) => a.price - b.price);
  const reach = G.homeMarket.filter(l => !mortgageBlocker(G, l, l.price) || p.money >= l.price * 1.03).length;
  const next = Object.entries(PROPERTY_MARKS).filter(([id]) => !p.propertyMarks.includes(id)).slice(0, 3);
  return `<div class="card"><h2>Where you live</h2><div>${where}</div><div class="row wrap">${p.age >= 18 && !p.prison ? actBtn('Places to rent', 'popup_open', ['rentals']) : ''}${p.housing !== 'owned' && p.homes.some(h => ['house', 'flat'].includes(h.kind) && occupied(h)) ? '<p class="small muted">You own a home, but somebody lives in it. End the tenancy and you can move in.</p>' : ''}${p.tenancy && p.housing === 'renting' ? actBtn('Your landlord', 'popup_open', ['my_landlord']) : ''}</div></div>
    <div class="card"><h2>Your property (${p.homes.length})</h2>${p.homes.length ? kvRow('Equity', fmtMoney(homeEquity(G))) + kvRow(p.agent ? 'Rent now, after the agent' : 'Rent now', `${fmtMoney(p.homes.reduce((t, h) => t + homeRentNow(G, h), 0))} a year`) + landlordRows(p.landlord) + kvRow('Letting agent', p.agent ? AGENTS[p.agent].label : 'None') : ''}<div class="opts" style="margin-top:10px">${homes}</div>
      <div class="row wrap">${p.homes.length ? actBtn('Letting agents', 'popup_open', ['agents']) : ''}${p.homes.some(h => h.rented) ? actBtn('Your year as a landlord', 'popup_open', ['landlord']) + actBtn('Rent roll', 'popup_open', ['rent_roll']) : ''}</div>
      ${p.projects.map(d => kvRow(PROJECTS.find(x => x[0] === d.id)[1], `${d.left} yr left`)).join('')}</div>
    <div class="card"><h2>For sale this year</h2>${p.age < 18 ? '<div class="muted">You can buy from 18.</div>' : `<div class="muted small">${G.homeMarket.length} listings, ${reach} within reach. Your rate today is ${Math.round(mortgageRate(G) * 1000) / 10}%.</div>
      <div class="chips" style="margin:8px 0">${tiers.map(t => `<button class="chip ${MARKET_OPEN && MARKET_TIER === t ? 'on' : ''}" onclick="uiMarket('${t}')">${t === 'all' ? 'Everything' : t}</button>`).join('')}</div>
      ${MARKET_OPEN ? `<div class="opts">${list.map(l => optionButton({ label: `${l.name}, ${AREAS[l.area]}`, desc: l.note, act: 'popup_open', args: ['listing', l.id], fx: [[fmtMoney(l.price), 'cost'], [areaPhase(G, l.area).label, areaPhase(G, l.area).tag], ...(l.kind === 'land' ? [] : [[`Condition ${l.cond}`, l.cond < 45 ? 'down' : '']]), ...(l.deal ? [['Bargain']] : [])] })).join('')}</div>` : '<div class="muted small">Pick a kind to see the listings.</div>'}`}</div>
    <div class="card"><h2>Areas</h2>${Object.entries(AREAS).map(([id, n]) => kvRow(n, `${areaPhase(G, id).label}, ${areaRentWord(G, id)}`)).join('')}</div>
    ${next.length ? `<div class="card"><h2>Milestones</h2>${next.map(([, m]) => kvRow(m[0], m[1])).join('')}<div class="muted small">${p.propertyMarks.length} of ${Object.keys(PROPERTY_MARKS).length} reached. Each one lifts your mood and credit.</div></div>` : ''}`;
}
registerTab({ id: 'property', label: 'Property', order: 51, show: s => s.person.age >= 16, render: () => renderProperty() });
