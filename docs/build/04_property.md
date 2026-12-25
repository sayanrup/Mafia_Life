# Build phase 4: property

Verdant's property market is one of its deepest systems. This brings it over with our own places, tenants and faults.

**Model:** Haiku, low effort. **Steps:** 18. **Files changed:** `index.html`, `js/main.js`, `js/money.js`, `js/property.js`, `js/sim.js`, `js/ui.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- 24 listings a year from 28 kinds of property in 12 areas that rise and fade
- Offers, surveys, hidden faults, cash or mortgage
- 14 renovations, repairs, splitting, building on land, developments
- Tenants with natures, rent levels, letting agents
- Selling now or at your price, refinancing, 8 milestones, 5 kinds of place to rent

## How it is put together

- `js/property.js` owns homes, areas and the market. `js/money.js` keeps the bank.
- `saleValue` is what a buyer pays today. `h.value` is what it is worth in good condition.
- `payOrOwe` is the one way to charge a bill that may not be covered.

## Step 4.1: Edit `js/main.js`, line 113

FIND (starts at line 113):

~~~~js
function uiLoan(amount) { commit(takeLoan(G, amount)); }
function uiBuyHome(id) { commit(buyHome(G, id)); }
function uiMoveInto(id) { commit(moveInto(G, id)); }
function uiToggleRent(id) { commit(toggleRent(G, id)); }
function uiSellHome(id) { if (confirm('Sell this home?')) commit(sellHome(G, id)); }
~~~~

REPLACE WITH:

~~~~js
function uiLoan(amount) { commit(takeLoan(G, amount)); }
~~~~

## Step 4.2: Edit `js/money.js`, line 2

FIND (starts at line 2):

~~~~js
   SECOND CHANCE - money: bank, credit score, loans and homes.
   Adds the Money tab.
~~~~

REPLACE WITH:

~~~~js
   SECOND CHANCE - money: bank, credit score, loans and the
   yearly budget. Property lives in property.js.
~~~~

## Step 4.3: Edit `js/money.js`, line 8

FIND (starts at line 8):

~~~~js
     debt lower it.
   - Loans add to your debt. Debt interest follows your credit.
   - Homes: buy with a 25-year mortgage, live in it (no rent) or
     rent it out (about 4.5% of value a year), sell it later.
     Values change every year. Your heir inherits your home.
   State: p.bank = { savings, credit }
          p.homes = [{ id, name, value, mortgage, rate, years, rented }]
          s.homeMarket = [{ id, name, price }]
   ============================================================ */

const SAVINGS_RATE = 0.03;
const MORTGAGE_YEARS = 25;
const HOME_TYPES = [
  { tier: 'Starter', names: ['Studio apartment', 'Starter condo', 'Small bungalow'], min: 90000, max: 160000 },
  { tier: 'Family', names: ['Three-bedroom house', 'Townhouse', 'Suburban home'], min: 180000, max: 350000 },
  { tier: 'Luxury', names: ['Luxury penthouse', 'Hillside villa', 'Country estate'], min: 600000, max: 1500000 }
];

function freshBank() {
~~~~

REPLACE WITH:

~~~~js
     debt lower it.
   State: p.bank = { savings, credit }
   ============================================================ */

const SAVINGS_RATE = 0.03;
function freshBank() {
~~~~

## Step 4.4: Edit `js/money.js`, line 28

FIND (starts at line 28):

~~~~js
  return Math.round((0.04 + (850 - c) / 550 * 0.11) * 1000) / 1000;
}

function mortgageRate(s) {
  const c = s.person.bank ? s.person.bank.credit : 650;
  return clamp(Math.round((0.035 + (780 - c) / 280 * 0.055) * 1000) / 1000, 0.035, 0.09);
}

// Fixed yearly payment that pays a loan off over `years`.
function annuity(principal, rate, years) {
  if (years <= 0) return principal;
  if (rate <= 0) return principal / years;
  return principal * rate / (1 - Math.pow(1 + rate, -years));
}

function homeEquity(s) {
  return (s.person.homes || []).reduce((t, h) => t + h.value - h.mortgage, 0);
}

function refreshHomeMarket(s) {
  s.homeMarket = HOME_TYPES.map(t => ({
    id: uid('h'),
    name: pick(t.names),
    tier: t.tier,
    price: Math.round(rand(t.min, t.max) / 1000) * 1000
  }));
~~~~

REPLACE WITH:

~~~~js
  return Math.round((0.04 + (850 - c) / 550 * 0.11) * 1000) / 1000;
~~~~

## Step 4.5: Edit `js/money.js`, line 70

FIND (starts at line 70):

~~~~js
}

/* ---------------- Home actions ---------------- */

function buyHome(s, listingId) {
  const p = s.person;
  if (p.age < 18) return { ok: false, text: 'You need to be 18 to buy a home.' };
  if (p.prison) return { ok: false, text: "You can't buy a home from prison." };
  const listing = (s.homeMarket || []).find(l => l.id === listingId);
  if (!listing) return { ok: false, text: 'That listing is gone.' };
  const downPct = p.bank.credit >= 740 ? 0.1 : 0.2;
  const down = Math.round(listing.price * downPct);
  const closing = Math.round(listing.price * 0.03);
  if (p.bank.credit < 500) return { ok: false, text: 'No bank will give you a mortgage with credit this low.' };
  if (p.money < down + closing) return { ok: false, text: `You need ${fmtMoney(down + closing)} in cash (deposit plus closing costs).` };
  p.money -= down + closing;
  const rate = mortgageRate(s);
  p.homes.push({ id: listing.id, name: listing.name, value: listing.price, mortgage: listing.price - down, rate, years: MORTGAGE_YEARS, rented: false });
  s.homeMarket = s.homeMarket.filter(l => l.id !== listingId);
  adjust(s, { happiness: 8 });
  const text = `You bought a ${listing.name.toLowerCase()} for ${fmtMoney(listing.price)} with a ${Math.round(rate * 1000) / 10}% mortgage.`;
  log(s, text, 'money');
  if (p.housing !== 'owned') return Object.assign({ ok: true, text }, moveInto(s, listing.id, true));
  return { ok: true, text };
}

function moveInto(s, homeId, quiet) {
  const p = s.person;
  const h = p.homes.find(x => x.id === homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  h.rented = false;
  p.housing = 'owned';
  p.homeId = homeId;
  const text = quiet ? `You bought a ${h.name.toLowerCase()} and moved in. No more rent!` : `You moved into your ${h.name.toLowerCase()}.`;
  if (!quiet) log(s, text, 'money');
  return { ok: true, text };
}

function toggleRent(s, homeId) {
  const p = s.person;
  const h = p.homes.find(x => x.id === homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  if (p.housing === 'owned' && p.homeId === homeId) return { ok: false, text: 'You live there. Move out before renting it out.' };
  h.rented = !h.rented;
  return { ok: true, text: h.rented ? `You found tenants for your ${h.name.toLowerCase()}.` : `Your tenants moved out of your ${h.name.toLowerCase()}.` };
}

function sellHome(s, homeId) {
  const p = s.person;
  const h = p.homes.find(x => x.id === homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  const proceeds = Math.round(h.value * 0.97 - h.mortgage);
  if (proceeds >= 0) p.money += proceeds;
  else p.debt += -proceeds;
  p.homes = p.homes.filter(x => x.id !== homeId);
  if (p.homeId === homeId) {
    p.homeId = null;
    p.housing = parents(s).length && p.age < 25 ? 'parents' : 'renting';
  }
  const text = `You sold your ${h.name.toLowerCase()} for ${fmtMoney(h.value)}. After the mortgage and fees: ${fmtMoney(proceeds)}.`;
  log(s, text, 'money');
  return { ok: true, text };
}

/* ---------------- Yearly upkeep ---------------- */
~~~~

REPLACE WITH:

~~~~js
}

/* ---------------- Yearly upkeep ---------------- */
~~~~

## Step 4.6: Edit `js/money.js`, line 78

FIND (starts at line 78):

~~~~js
    s.person.bank = freshBank();
    s.person.homes = [];
    s.homeMarket = [];
~~~~

REPLACE WITH:

~~~~js
    s.person.bank = freshBank();
~~~~

## Step 4.7: Edit `js/money.js`, line 82

FIND (starts at line 82):

~~~~js
    p.bank = Object.assign(freshBank(), p.bank || {});
    p.homes = p.homes || [];
    s.homeMarket = s.homeMarket || [];
    if (p.homeId === undefined) p.homeId = null;
~~~~

REPLACE WITH:

~~~~js
    p.bank = Object.assign(freshBank(), p.bank || {});
~~~~

## Step 4.8: Edit `js/money.js`, line 88

FIND (starts at line 88):

~~~~js
    np.homes = [];
    ns.homeMarket = [];
    np.homeId = null;
    const heirs = Math.max(1, heirsOf(oldS).length);
    const savings = Math.round((op.bank ? op.bank.savings : 0) * 0.8 / heirs);
    if (savings > 0) { np.bank.savings = savings; log(ns, `You inherited ${fmtMoney(savings)} in savings.`, 'money'); }
    // The family home passes down, mortgage and all.
    const home = (op.homes || []).find(h => h.id === op.homeId) || (op.homes || [])[0];
    if (home) {
      np.homes.push(Object.assign({}, home, { rented: false }));
      if (np.age >= 18) { np.housing = 'owned'; np.homeId = home.id; }
      log(ns, `You inherited the family ${home.name.toLowerCase()}.`, 'money');
    }
~~~~

REPLACE WITH:

~~~~js
    const heirs = Math.max(1, heirsOf(oldS).length);
    const savings = Math.round((op.bank ? op.bank.savings : 0) * 0.8 / heirs);
    if (savings > 0) { np.bank.savings = savings; log(ns, `You inherited ${fmtMoney(savings)} in savings.`, 'money'); }
~~~~

## Step 4.9: Edit `js/money.js`, line 95

FIND (starts at line 95):

~~~~js
    if (p.age >= 18 && !s.homeMarket.length) refreshHomeMarket(s);
    else if (p.age >= 18 && chance(0.5)) refreshHomeMarket(s);
    // Savings interest.
    if (bank.savings > 0) bank.savings = Math.round(bank.savings * (1 + SAVINGS_RATE));
    // Homes: value changes, rent comes in, mortgage gets paid.
    let shortfall = false;
    for (const h of p.homes) {
      h.value = Math.round(h.value * (1 + rand(-4, 7) / 100));
      if (h.rented) {
        const rent = Math.round(h.value * 0.045);
        p.money += rent;
      }
      if (h.mortgage > 0) {
        const pay = Math.round(annuity(h.mortgage, h.rate, h.years));
        const interest = Math.round(h.mortgage * h.rate);
        if (p.money >= pay) p.money -= pay;
        else { p.debt += pay - Math.max(0, p.money); p.money = 0; shortfall = true; }
        h.mortgage = Math.max(0, h.mortgage - (pay - interest));
        h.years = Math.max(0, h.years - 1);
        if (h.mortgage === 0) log(s, `You paid off the mortgage on your ${h.name.toLowerCase()}!`, 'money');
      }
    }
~~~~

REPLACE WITH:

~~~~js
    // Savings interest.
    if (bank.savings > 0) bank.savings = Math.round(bank.savings * (1 + SAVINGS_RATE));
~~~~

## Step 4.10: Edit `js/money.js`, line 101

FIND (starts at line 101):

~~~~js
      if (p.flags.shortfall || shortfall) change = -35;
~~~~

REPLACE WITH:

~~~~js
      if (p.flags.shortfall) change = -35;
~~~~

## Step 4.11: Edit `js/money.js`, line 111

FIND (starts at line 111):

~~~~js
function yearlyFlows(s) {
  const p = s.person;
  const rows = [];
  if (p.job) rows.push(['Salary after tax', Math.round(jobSalary(p.job) * TAKE_HOME_RATE)]);
  if (p.retired) rows.push(['Pension', p.pension]);
  if (p.bank.savings > 0) rows.push(['Savings interest', Math.round(p.bank.savings * SAVINGS_RATE)]);
  for (const h of p.homes) {
    if (h.rented) rows.push([`Rent from ${h.name.toLowerCase()}`, Math.round(h.value * 0.045)]);
    if (h.mortgage > 0) rows.push([`Mortgage on ${h.name.toLowerCase()}`, -Math.round(annuity(h.mortgage, h.rate, h.years))]);
  }
  if (p.age >= 18 && p.housing === 'renting' && !p.prison) rows.push(['Rent', -RENT_PER_YEAR]);
~~~~

REPLACE WITH:

~~~~js
// Other files add rows: FLOW_HOOKS.push(s => [['Label', amount]])
const FLOW_HOOKS = [];
function yearlyFlows(s) {
  const p = s.person;
  const rows = [];
  if (p.job) rows.push(['Salary after tax', Math.round(jobSalary(p.job) * TAKE_HOME_RATE * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100))]);
  if (p.retired) rows.push(['Pension', p.pension]);
  if (p.bank.savings > 0) rows.push(['Savings interest', Math.round(p.bank.savings * SAVINGS_RATE)]);
  for (const h of p.homes) {
    if (h.tenant) rows.push([`Rent from ${h.name.toLowerCase()}`, Math.round(marketRent(s, h) * h.rentLevel * (p.agent ? 1 - AGENTS[p.agent].fee : 1))]);
    if (h.mortgage > 0) rows.push([`Mortgage on ${h.name.toLowerCase()}`, -Math.round(annuity(h.mortgage, h.rate, h.years))]);
    rows.push([`Upkeep of ${h.name.toLowerCase()}`, -Math.round(h.value * 0.01)]);
  }
  for (const fn of FLOW_HOOKS) rows.push(...fn(s));
  if (p.age >= 18 && p.housing === 'renting' && !p.prison) rows.push(['Rent', -rentCost(s)]);
~~~~

## Step 4.12: Edit `js/money.js`, line 135

FIND (starts at line 135):

~~~~js
  const p = G.person;
  if (G.person.age >= 18 && !G.homeMarket.length) refreshHomeMarket(G);
~~~~

REPLACE WITH:

~~~~js
  const p = G.person;
~~~~

## Step 4.13: Edit `js/money.js`, line 141

FIND (starts at line 141):

~~~~js
  const loanBtns = [5000, 20000, 50000].map(a => `<button ${!adult || a > loanLimit(G) || usedThisYear(G, 'loan') ? 'disabled' : ''} onclick="uiLoan(${a})">Borrow ${fmtMoney(a)}</button>`).join('');
  const homes = p.homes.map(h => {
    const living = p.housing === 'owned' && p.homeId === h.id;
    return `<div class="item"><div class="item-info"><div class="item-title">${esc(h.name)}${living ? ' <span class="muted small">(you live here)</span>' : h.rented ? ' <span class="muted small">(rented out)</span>' : ''}</div>
      <div class="muted small">Worth ${fmtMoney(h.value)} &middot; mortgage ${fmtMoney(h.mortgage)} at ${Math.round(h.rate * 1000) / 10}%</div>
      <div class="chip-row">
        ${living ? '' : `<button class="chip" onclick="uiMoveInto('${h.id}')">Live here</button><button class="chip" onclick="uiToggleRent('${h.id}')">${h.rented ? 'End tenancy' : 'Rent out'}</button>`}
        <button class="chip" onclick="uiSellHome('${h.id}')">Sell</button>
      </div></div></div>`;
  }).join('') || '<div class="muted">You don\'t own a home.</div>';
  const market = adult ? G.homeMarket.map(l => {
    const down = Math.round(l.price * (p.bank.credit >= 740 ? 0.1 : 0.2)) + Math.round(l.price * 0.03);
    return `<div class="item"><div class="item-info"><div class="item-title">${l.name}</div>
      <div class="muted small">${l.tier} &middot; ${fmtMoney(l.price)} &middot; ${fmtMoney(down)} cash needed</div></div>
      <button ${p.money < down || p.bank.credit < 500 || p.prison ? 'disabled' : ''} onclick="uiBuyHome('${l.id}')">Buy</button></div>`;
  }).join('') : '<div class="muted">You can buy a home from age 18.</div>';

  return `
~~~~

REPLACE WITH:

~~~~js
  const loanBtns = [5000, 20000, 50000].map(a => `<button ${!adult || a > loanLimit(G) || usedThisYear(G, 'loan') ? 'disabled' : ''} onclick="uiLoan(${a})">Borrow ${fmtMoney(a)}</button>`).join('');
  return `
~~~~

## Step 4.14: Edit `js/money.js`, line 168

FIND (starts at line 168):

~~~~js
    </div>
    <div class="card"><h2>Your homes</h2>${homes}</div>
    <div class="card"><h2>Homes for sale</h2>${market}<div class="muted small">Mortgages run ${MORTGAGE_YEARS} years. Your rate today: ${Math.round(mortgageRate(G) * 1000) / 10}%.</div></div>
~~~~

REPLACE WITH:

~~~~js
    </div>
~~~~

## Step 4.15: Create `js/property.js` (595 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - property: market, areas, renting, letting,
   renovation, managers, land and developments

   s.areas      = { areaId: { phase, left } }
   s.homeMarket = [{ id, name, tier, kind, area, price, cond, fault, deal }]
   person.homes = [{ id, name, tier, kind, area, value, mortgage, rate,
     years, rented, cond, fault, rentLevel, tenant, work, done: [],
     paid, spent, units, sale }]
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
  ['shopfit', 'Refit the shop floor', 'New front, new rent.', 38000, 13, 20, 22, 1, 'shop']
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
  const r = RENTALS.find(x => x.id === s.person.rental);
  return r ? r.cost : RENT_PER_YEAR;
}

/* ---------------- Numbers ---------------- */

function mortgageRate(s) {
  const c = s.person.bank ? s.person.bank.credit : 650;
  return clamp(Math.round((0.035 + (780 - c) / 280 * 0.055) * 1000) / 1000, 0.035, 0.09);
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
// What a buyer pays: poor condition costs up to 30%.
function saleValue(h) { return Math.round(h.value * (0.7 + 0.3 * Math.min(1, h.cond / 75)) - (h.fault ? FAULTS.find(f => f.id === h.fault).cost : 0)); }
function marketRent(s, h) {
  if (h.kind === 'land') return Math.round(h.value * 0.015);
  const base = h.kind === 'shop' ? 0.082 : h.kind === 'block' ? 0.078 : h.kind === 'garage' ? 0.07 : h.value > 1000000 ? 0.045 : 0.064;
  const boost = h.done.reduce((t, id) => t + (RENO_BY_ID[id] ? RENO_BY_ID[id][5] : 0), 0);
  return Math.round(h.value * base * (h.units > 1 ? 1.25 : 1) * areaPhase(s, h.area).rent * (0.55 + 0.45 * Math.min(1, h.cond / 70)) * (1 + boost / 400));
}
function renoCost(h, r) { return Math.round(r[3] * clamp(Math.pow(h.value / 300000, 0.5), 0.6, 6) / 100) * 100; }
function depositPct(s, kind) {
  const c = s.person.bank.credit;
  return (c >= 740 ? 0.1 : c >= 640 ? 0.15 : 0.2) + (kind === 'shop' || kind === 'block' || kind === 'land' ? 0.1 : 0);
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
  if (h.tenant) return { ok: false, text: 'Someone lives there already. They pay you for it.' };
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
  if (h.rented) { h.rented = false; const t = h.tenant; h.tenant = null; return { ok: true, text: t ? `${t.name} moved out of your ${h.name.toLowerCase()}.` : `Your ${h.name.toLowerCase()} is off the letting market.` }; }
  h.rented = true;
  h.sale = null;
  return { ok: true, text: `Your ${h.name.toLowerCase()} is listed to let. A tenant should arrive when you age up.` };
}
// Sell right away for `price` (default: what a buyer would pay today).
function sellHome(s, homeId, price) {
  const p = s.person;
  const h = homeById(s, homeId);
  if (!h) return { ok: false, text: 'You do not own that home.' };
  const got = price || saleValue(h);
  const proceeds = Math.round(got * 0.97 - h.mortgage);
  if (proceeds >= 0) p.money += proceeds;
  else p.debt += -proceeds;
  p.homes = p.homes.filter(x => x.id !== homeId);
  if (p.homeId === homeId) { p.homeId = null; p.housing = parents(s).length && p.age < 25 ? 'parents' : 'renting'; }
  const gain = Math.round(got * 0.97 - h.paid - h.spent);
  const text = `You sold your ${h.name.toLowerCase()} for ${fmtMoney(got)}. After fees${h.mortgage ? ' and the mortgage' : ''} you have ${fmtMoney(Math.abs(proceeds))}${proceeds < 0 ? ' still to pay' : ''}. Overall ${gain >= 0 ? 'profit' : 'loss'}: ${fmtMoney(Math.abs(gain))}.`;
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

const kvRow = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;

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
registerAct('home_buy', (s, id, how, price) => Object.assign({ title: 'The keys' }, buyHome(s, id, how, price)));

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
    if (['house', 'flat'].includes(h.kind) && !here) o.push({ label: 'Live here', act: 'home_live', args: [id], locked: h.tenant ? 'A tenant lives here.' : null });
    if (!here) o.push({ label: h.rented ? (h.tenant ? 'End the tenancy' : 'Stop letting') : 'Let it out', desc: h.rented ? '' : `About ${fmtMoney(marketRent(s, h))} a year.`, act: 'home_let', args: [id], locked: h.work ? 'Not while the builders are in.' : null });
    if (h.rented) go('Set the rent', `Now ${Math.round(h.rentLevel * 100)}% of the going rate.`, 'home_rent');
    if (h.tenant) go('Your tenant', `${esc(h.tenant.name)}, ${TENANTS.find(t => t.id === h.tenant.type).label.toLowerCase()}.`, 'home_tenant');
    go('Renovate', 'Adds value, rent and condition.', 'home_reno', h.work ? `Work under way: ${h.work.left} year${h.work.left > 1 ? 's' : ''} left.` : null);
    const fix = Math.round((100 - h.cond) * h.value * 0.0006 / 100) * 100;
    o.push({ label: 'Repairs', desc: 'Condition up by 30.', fx: [[fmtMoney(fix), 'cost']], act: 'home_repair', args: [id], locked: h.cond >= 85 ? 'It is in good shape.' : s.person.money < fix ? `Needs ${fmtMoney(fix)}. You have ${fmtMoney(s.person.money)}.` : null });
    if (f) o.push({ label: `Fix ${f.label}`, fx: [[fmtMoney(f.cost), 'cost']], act: 'home_fault', args: [id], locked: s.person.money < f.cost ? `Needs ${fmtMoney(f.cost)}. You have ${fmtMoney(s.person.money)}.` : null });
    if (h.kind === 'house' && h.units === 1) { const c = Math.round(h.value * 0.14 / 1000) * 1000; o.push({ label: 'Split into two flats', desc: 'About 25% more rent and 12% more value.', fx: [[fmtMoney(c), 'cost']], act: 'home_split', args: [id], locked: here ? 'You live here.' : h.tenant ? 'A tenant lives here.' : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null }); }
  }
  if (h.mortgage > 0) go('Mortgage', `${fmtMoney(h.mortgage)} left at ${Math.round(h.rate * 1000) / 10}%.`, 'home_mortgage');
  go('Sell', `A buyer would pay about ${fmtMoney(saleValue(h))}.`, 'home_sell', h.work ? 'Finish the work first.' : null);
  return { title: `${h.name}, ${AREAS[h.area]}`, text: h.sale ? `On the market at ${fmtMoney(h.sale)}.` : '', options: o,
    html: kvRow('Worth', fmtMoney(h.value)) + kvRow('You own', fmtMoney(h.value - h.mortgage)) + (h.kind === 'land' ? '' : kvRow('Condition', `${Math.round(h.cond)} of 100`)) + kvRow('Area', areaPhase(s, h.area).label) + kvRow('Spent so far', fmtMoney(h.paid + h.spent)) + '<div style="height:10px"></div>' };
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
registerPopup('home_rent', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  const m = marketRent(s, h);
  return { title: 'Set the rent', text: `The going rate is ${fmtMoney(m)} a year.`, options: [[0.8, 'Below the market', 'Tenants stay, and are careful.'], [1, 'The going rate', 'Fair.'], [1.15, 'A little high', 'They may leave.'], [1.35, 'As much as you dare', 'They will leave.']].map(([v, label, desc]) => ({ label, desc: `${fmtMoney(m * v)} a year. ${desc}`, act: 'home_rent_set', args: [id, v], locked: h.rentLevel === v ? 'Set now.' : null })) };
});
registerAct('home_rent_set', (s, id, v) => { const h = homeById(s, id); h.rentLevel = v; if (h.tenant) h.tenant.bond = clamp(h.tenant.bond - (v - 1) * 40, 0, 100); return { popup: 'home', args: [id] }; });
registerPopup('home_tenant', (s, id) => {
  const h = homeById(s, id);
  const t = h && h.tenant;
  if (!t) return null;
  const used = usedThisYear(s, 'tenant_' + id) ? 'You spoke this year.' : null;
  return { title: esc(t.name), text: `${TENANTS.find(x => x.id === t.type).label}, ${t.years} year${t.years === 1 ? '' : 's'}. On terms with you: ${Math.round(t.bond)}.`, meter: t.bond || 1, options: [
    { label: 'Drop by with a plant', act: 'tenant_act', args: [id, 'visit'], locked: used }, { label: 'Chase the rent', desc: 'Gets the money. Costs the mood.', act: 'tenant_act', args: [id, 'chase'], locked: used || (t.owed ? null : 'Nothing is owed.') },
    { label: 'Evict them', desc: 'Costs a month of rent in fees.', act: 'tenant_act', args: [id, 'evict'] }] };
});
registerAct('tenant_act', (s, id, what) => {
  const h = homeById(s, id);
  const t = h && h.tenant;
  if (!t) return null;
  if (what === 'visit') { markUsed(s, 'tenant_' + id); t.bond = clamp(t.bond + 12, 0, 100); return { ok: true, text: 'The plant is still alive. That says a great deal.' }; }
  if (what === 'chase') { markUsed(s, 'tenant_' + id); const got = Math.round(t.owed * rand(40, 100) / 100); s.person.money += got; t.owed = 0; t.bond = clamp(t.bond - 15, 0, 100); return { ok: true, text: `You stood on the step until the money came out: ${fmtMoney(got)}.` }; }
  s.person.money = Math.max(0, s.person.money - Math.round(marketRent(s, h) / 12));
  h.tenant = null; adjust(s, { karma: t.type === 'bad' ? 0 : -5, stress: 4 });
  return { ok: true, text: t.type === 'bad' ? 'They left. So did two of the doors.' : 'They left the place cleaner than they found it, which was hard to look at.' };
});
registerPopup('home_reno', (s, id) => {
  const h = homeById(s, id);
  if (!h) return null;
  return { title: 'Renovate', text: `Condition ${Math.round(h.cond)}. Worth ${fmtMoney(h.value)}.`, options: RENOVATIONS.filter(r => r[8].split(' ').includes(h.kind)).map(r => {
    const c = renoCost(h, r);
    return { label: r[1], desc: `${r[2]}${r[7] ? ` Takes ${r[7]} year${r[7] > 1 ? 's' : ''}.` : ''}`, fx: [[fmtMoney(c), 'cost'], [`Value +${r[4]}%`], [`Rent +${r[5]}%`], [`Condition +${r[6]}`]], act: 'reno_do', args: [id, r[0]],
      locked: h.done.includes(r[0]) && r[0] !== 'paint' ? 'Done.' : h.tenant && r[7] ? 'Not while someone lives there.' : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null };
  }) };
});
registerAct('reno_do', (s, id, rid) => {
  const h = homeById(s, id);
  const r = RENO_BY_ID[rid];
  const c = h && renoCost(h, r);
  if (!h || h.work || s.person.money < c || (h.done.includes(rid) && rid !== 'paint')) return null;
  s.person.money -= c; h.spent += c;
  if (r[7]) { h.work = { id: rid, left: r[7] }; return { ok: true, text: `The builders came at seven with a radio. They will be here for ${r[7] === 1 ? 'a year' : 'two years'}.` }; }
  finishReno(h, r);
  return { ok: true, text: pick(['It smells of paint and possibility.', 'It took three weeks, which they had called four days.', 'You keep going in just to turn the lights on.']) };
});
function finishReno(h, r) {
  const repeat = h.done.includes(r[0]);
  if (!repeat) { h.done.push(r[0]); h.value = Math.round(h.value * (1 + r[4] / 100)); }
  h.cond = clamp(h.cond + r[6], 0, 100);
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
    { label: `Sell now for ${fmtMoney(v * 0.97)}`, desc: 'A quick sale to a patient buyer.', act: 'home_sell', args: [id, Math.round(v * 0.97)] },
    { label: `List it at ${fmtMoney(v)}`, desc: 'Usually sells within a year.', act: 'home_list', args: [id, v] },
    { label: `List it at ${fmtMoney(v * 1.12)}`, desc: 'It may take years. It may not sell.', act: 'home_list', args: [id, Math.round(v * 1.12)] },
    ...(h.sale ? [{ label: 'Take it off the market', act: 'home_list', args: [id, null] }] : [])] };
});
registerAct('home_sell', (s, id, price) => sellHome(s, id, price));
registerAct('home_list', (s, id, price) => { const h = homeById(s, id); h.sale = price; if (price) { h.rented = h.rented && !!h.tenant; } return { ok: true, text: price ? 'A board went up. The neighbours came out to read it.' : 'You took the board down.' }; });

const BUILDS = [['cabin', 'A cabin', 60000, 1.6, 'Small bungalow', 'house', 1], ['family', 'A family house', 190000, 1.45, 'Suburban home', 'house', 2], ['flats', 'A block of six flats', 780000, 1.55, 'Block of six flats', 'block', 2], ['shops', 'A row of shops', 420000, 1.5, 'Corner shop with flat', 'shop', 2]];
registerPopup('home_build', (s, id) => ({ title: 'Build on your land', text: 'Costs run over. They always run over.', options: BUILDS.map(b => ({ label: b[1], desc: `Takes ${b[6]} year${b[6] > 1 ? 's' : ''}. Usually worth more than it costs.`, fx: [[fmtMoney(b[2]), 'cost']], act: 'build_do', args: [id, b[0]], locked: s.person.money < b[2] ? `Needs ${fmtMoney(b[2])}. You have ${fmtMoney(s.person.money)}.` : null })) }));
registerAct('build_do', (s, id, bid) => { const h = homeById(s, id); const b = BUILDS.find(x => x[0] === bid); if (!h || h.kind !== 'land' || h.work || s.person.money < b[2]) return null; s.person.money -= b[2]; h.spent += b[2]; h.work = { build: bid, left: b[6] }; return { ok: true, text: 'A man in a hat drew a line on the ground with a can of paint. It has begun.' }; });

registerPopup('rentals', s => ({ title: 'Places to rent', options: RENTALS.map(r => ({ label: r.label, desc: r.desc, fx: [[`${fmtMoney(r.cost)} a year`, 'cost'], ...(r.joy ? [[`Happiness ${r.joy > 0 ? '+' : ''}${r.joy} a year`, r.joy < 0 ? 'down' : '']] : [])], act: 'rental_take', args: [r.id], locked: s.person.age < 18 ? 'Needs age 18.' : s.person.housing === 'renting' && s.person.rental === r.id ? 'You live here.' : s.person.money < r.cost / 6 ? `Needs ${fmtMoney(r.cost / 6)} for the deposit.` : null })) }));
registerAct('rental_take', (s, id) => {
  const r = RENTALS.find(x => x.id === id);
  const p = s.person;
  if (!r || p.age < 18 || p.money < r.cost / 6) return null;
  p.money -= Math.round(r.cost / 6);
  p.housing = 'renting'; p.rental = id; p.homeId = null;
  log(s, `You moved into a ${r.label.toLowerCase()}.`, 'money');
  return { ok: true, text: `${r.desc} The first night, you slept on a coat.` };
});
registerPopup('agents', s => ({ title: 'Letting agents', text: 'They find tenants, chase rent and keep every let home above a set condition. Repairs are billed to you.', options: Object.entries(AGENTS).map(([id, a]) => ({ label: a.label, desc: a.desc, fx: [[`${Math.round(a.fee * 100)}% of rent`, 'cost'], [`Condition ${a.floor}+`]], act: 'agent_set', args: [id], locked: s.person.agent === id ? 'Your agent now.' : null })).concat(s.person.agent ? [{ label: 'Do it yourself', desc: 'Cheaper. Louder phone.', act: 'agent_set', args: [null] }] : []) }));
registerAct('agent_set', (s, id) => { s.person.agent = id; return { ok: true, text: id ? `${AGENTS[id].label} has your keys, labelled.` : 'You have your keys back in a biscuit tin.' }; });

const PROJECTS = [['terrace', 'A terrace of twelve houses', 2000000, 3], ['quarter', 'A new quarter with a square', 9000000, 4], ['tower', 'A tower with your name on it', 40000000, 5]];
registerPopup('projects', s => ({ title: 'Developments', text: 'Big money in, bigger money out, usually.', options: PROJECTS.map(p => ({ label: p[1], desc: `${p[3]} years.`, fx: [[fmtMoney(p[2]), 'cost']], act: 'project_go', args: [p[0]], locked: s.person.money < p[2] ? `Needs ${fmtMoney(p[2])}. You have ${fmtMoney(s.person.money)}.` : null })) }));
registerAct('project_go', (s, id) => { const p = PROJECTS.find(x => x[0] === id); if (!p || s.person.money < p[2]) return null; s.person.money -= p[2]; s.person.projects.push({ id, left: p[3], put: p[2] }); return { ok: true, text: 'You were given a hard hat and a very small spade for the photographs.' }; });

/* ---------------- Every year ---------------- */

function newTenant(s, h) {
  const a = AGENTS[s.person.agent];
  const roll = rand(0, 99) + (a ? a.tenant : 0) + (h.cond - 60) / 3 - (h.rentLevel - 1) * 60;
  const t = TENANTS.find(x => roll >= x.min) || TENANTS[TENANTS.length - 1];
  const g = pick(['male', 'female']);
  return { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, type: t.id, years: 0, bond: 55, owed: 0 };
}
function yearHome(s, h, notes) {
  const p = s.person;
  const ph = areaPhase(s, h.area);
  h.value = Math.max(1000, Math.round(h.value * (1 + (rand(ph.grow[0], ph.grow[1]) + (economyOf(s).score - 58) / 14) / 100)));
  if (h.kind !== 'land') h.cond = clamp(h.cond - rand(1, 4), 0, 100);
  if (h.fault && chance(0.2)) h.cond = clamp(h.cond - 12, 0, 100);
  if (h.work) {
    h.work.left--;
    if (h.work.left <= 0) {
      if (h.work.build) { const b = BUILDS.find(x => x[0] === h.work.build); h.name = b[4]; h.kind = b[5]; h.value = Math.round(h.value + b[2] * b[3] * rand(85, 112) / 100); h.cond = 100; markProperty(s, 'builder'); notes.push(`The building on your land in ${AREAS[h.area]} is finished. It is worth ${fmtMoney(h.value)}.`); }
      else { finishReno(h, RENO_BY_ID[h.work.id]); notes.push(`The work on your ${h.name.toLowerCase()} is finished.`); }
      h.work = null;
    }
  }
  let rent = 0;
  if (h.rented && !h.work) {
    if (!h.tenant) { if (chance(p.agent ? 0.95 : 0.8)) { h.tenant = newTenant(s, h); notes.push(`${h.tenant.name} moved into your ${h.name.toLowerCase()}.`); } }
    else {
      const t = h.tenant;
      const type = TENANTS.find(x => x.id === t.type);
      t.years++;
      rent = Math.round(marketRent(s, h) * h.rentLevel * type.pay * (p.agent ? 1 - AGENTS[p.agent].fee : 1));
      if (type.pay < 1) t.owed += Math.round(marketRent(s, h) * (1 - type.pay));
      h.cond = clamp(h.cond - type.wear, 0, 100);
      t.bond = clamp(t.bond - (h.rentLevel - 1) * 30 - (h.cond < 40 ? 10 : 0) + 2, 0, 100);
      if (chance(0.25)) notes.push(`${t.name} ${pick(type.lines)}.`);
      if (chance(0.1 + (60 - t.bond) / 200 + Math.max(0, h.rentLevel - 1) * 0.8)) { notes.push(`${t.name} moved out of your ${h.name.toLowerCase()}.`); h.tenant = null; }
    }
    if (p.agent && h.cond < AGENTS[p.agent].floor) { const gap = AGENTS[p.agent].floor - h.cond; const c = Math.round(gap * h.value * 0.0006); h.cond = AGENTS[p.agent].floor; rent -= c; h.spent += c; }
  }
  p.money += rent;
  if (h.rented) p.landlord.rent += rent;
  // Upkeep and local tax: 1% of value.
  const upkeep = Math.round(h.value * 0.01);
  let missed = payOrOwe(p, upkeep);
  if (h.mortgage > 0) {
    const pay = Math.round(annuity(h.mortgage, h.rate, h.years));
    const interest = Math.round(h.mortgage * h.rate);
    missed = payOrOwe(p, pay) || missed;
    h.mortgage = Math.max(0, h.mortgage - (pay - interest));
    h.years = Math.max(0, h.years - 1);
    if (h.mortgage === 0) { notes.push(`You paid off the mortgage on your ${h.name.toLowerCase()}!`); markProperty(s, 'clear'); }
  }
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
    const share = Math.max(1, heirsOf(oldS).length);
    // The family home comes to you; the rest is shared out.
    const list = (op.homes || []).slice().sort((a, b) => (b.id === op.homeId) - (a.id === op.homeId)).filter((_, i) => i % share === 0);
    for (const h of list) { np.homes.push(Object.assign({}, h, { sale: null })); log(ns, `You inherited the ${h.id === op.homeId ? 'family ' : ''}${h.name.toLowerCase()} in ${AREAS[h.area]}.`, 'money'); }
    const home = np.homes.find(h => ['house', 'flat'].includes(h.kind) && !h.tenant);
    if (home && np.age >= 18) { home.rented = false; np.housing = 'owned'; np.homeId = home.id; }
  },
  year(s) {
    const p = s.person;
    for (const [id, a] of Object.entries(s.areas)) {
      a.left--;
      if (a.left > 0) continue;
      a.phase = pick(AREA_PHASES[a.phase].next);
      a.left = rand(3, 8);
      if (p.homes.some(h => h.area === id)) log(s, `${AREAS[id]} is now ${AREA_PHASES[a.phase].label.toLowerCase()}.`, 'money');
    }
    if (p.age >= 18) refreshHomeMarket(s);
    if (p.housing === 'renting') { const r = RENTALS.find(x => x.id === p.rental); if (r && r.joy) adjust(s, { happiness: r.joy }); }
    p.landlord.rent = 0;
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

function renderProperty() {
  const p = G.person;
  if (p.age >= 18 && !G.homeMarket.length) refreshHomeMarket(G);
  const where = p.prison ? 'Prison cell' : p.age < 18 || p.housing === 'parents' ? 'With your parents' : p.housing === 'owned' ? `Your own ${homeById(G, p.homeId) ? homeById(G, p.homeId).name.toLowerCase() : 'home'}` : `${(RENTALS.find(r => r.id === p.rental) || { label: 'Rented flat' }).label}, ${fmtMoney(rentCost(G))} a year`;
  const homes = p.homes.map(h => {
    const state = livesIn(G, h) ? 'You live here' : h.work ? `Builders in, ${h.work.left} yr left` : h.tenant ? `Let to ${esc(h.tenant.name)}` : h.rented ? 'Looking for a tenant' : h.sale ? `For sale at ${fmtMoney(h.sale)}` : 'Empty';
    return optionButton({ label: `${h.name}, ${AREAS[h.area]}`, desc: `${state}. Worth ${fmtMoney(h.value)}${h.mortgage ? `, ${fmtMoney(h.mortgage)} owed` : ''}.`, act: 'popup_open', args: ['home', h.id], fx: h.kind === 'land' ? [] : [[`Condition ${Math.round(h.cond)}`, h.cond < 45 ? 'down' : '']].concat(h.fault ? [['Has a fault', 'down']] : []) });
  }).join('') || '<div class="muted">You don\'t own any property yet.</div>';
  const tiers = ['all', 'Starter', 'Family', 'Luxury', 'Business', 'Land'];
  const list = G.homeMarket.filter(l => MARKET_TIER === 'all' || l.tier === MARKET_TIER).sort((a, b) => a.price - b.price);
  const reach = G.homeMarket.filter(l => !mortgageBlocker(G, l, l.price) || p.money >= l.price * 1.03).length;
  const next = Object.entries(PROPERTY_MARKS).filter(([id]) => !p.propertyMarks.includes(id)).slice(0, 3);
  return `<div class="card"><h2>Where you live</h2><div>${where}</div><div class="row wrap">${p.age >= 18 && !p.prison ? actBtn('Places to rent', 'popup_open', ['rentals']) : ''}</div></div>
    <div class="card"><h2>Your property (${p.homes.length})</h2>${p.homes.length ? kvRow('Equity', fmtMoney(homeEquity(G))) + kvRow('Rent last year', fmtMoney(p.landlord.rent)) + kvRow('Letting agent', p.agent ? AGENTS[p.agent].label : 'None') : ''}<div class="opts" style="margin-top:10px">${homes}</div>
      <div class="row wrap">${p.homes.length ? actBtn('Letting agents', 'popup_open', ['agents']) : ''}${netWorth(G) >= 5000000 ? actBtn('Developments', 'popup_open', ['projects']) : ''}</div>
      ${p.projects.map(d => kvRow(PROJECTS.find(x => x[0] === d.id)[1], `${d.left} yr left`)).join('')}</div>
    <div class="card"><h2>For sale this year</h2>${p.age < 18 ? '<div class="muted">You can buy from 18.</div>' : `<div class="muted small">${G.homeMarket.length} listings, ${reach} within reach. Your rate today is ${Math.round(mortgageRate(G) * 1000) / 10}%.</div>
      <div class="chips" style="margin:8px 0">${tiers.map(t => `<button class="chip ${MARKET_OPEN && MARKET_TIER === t ? 'on' : ''}" onclick="uiMarket('${t}')">${t === 'all' ? 'Everything' : t}</button>`).join('')}</div>
      ${MARKET_OPEN ? `<div class="opts">${list.map(l => optionButton({ label: `${l.name}, ${AREAS[l.area]}`, desc: l.note, act: 'popup_open', args: ['listing', l.id], fx: [[fmtMoney(l.price), 'cost'], [areaPhase(G, l.area).label, areaPhase(G, l.area).tag], ...(l.kind === 'land' ? [] : [[`Condition ${l.cond}`, l.cond < 45 ? 'down' : '']]), ...(l.deal ? [['Bargain']] : [])] })).join('')}</div>` : '<div class="muted small">Pick a kind to see the listings.</div>'}`}</div>
    <div class="card"><h2>Areas</h2>${Object.entries(AREAS).map(([id, n]) => kvRow(n, areaPhase(G, id).label)).join('')}</div>
    ${next.length ? `<div class="card"><h2>Milestones</h2>${next.map(([, m]) => kvRow(m[0], m[1])).join('')}<div class="muted small">${p.propertyMarks.length} of ${Object.keys(PROPERTY_MARKS).length} reached. Each one lifts your mood and credit.</div></div>` : ''}`;
}
registerTab({ id: 'property', label: 'Property', order: 51, show: s => s.person.age >= 16, render: () => renderProperty() });
~~~~

## Step 4.16: Edit `js/sim.js`, line 106

FIND (starts at line 106):

~~~~js
    if (p.housing === 'renting' && !p.prison) costs += RENT_PER_YEAR;
~~~~

REPLACE WITH:

~~~~js
    if (p.housing === 'renting' && !p.prison) costs += rentCost(s);
~~~~

## Step 4.17: Edit `js/ui.js`, line 338

FIND (starts at line 338):

~~~~js
  const home = p.age < 18 ? 'Living with family' : p.housing === 'owned' ? 'In your own home' : p.housing === 'renting' ? `Renting (${fmtMoney(RENT_PER_YEAR)}/yr)` : 'Living with parents';
~~~~

REPLACE WITH:

~~~~js
  const home = p.age < 18 ? 'Living with family' : p.housing === 'owned' ? 'In your own home' : p.housing === 'renting' ? `Renting (${fmtMoney(rentCost(G))}/yr)` : 'Living with parents';
~~~~

## Step 4.18: Edit `index.html`, line 33

FIND (starts at line 33):

~~~~html
  <script src="js/love.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/love.js"></script>
  <script src="js/property.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 4
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- At 30 with savings, open Money, Property, and pick a kind of home.
- Buy one, renovate it, let it, and read the story next year.

## Commit

```bash
git add -A && git commit -m "Build phase 4: property"
```
