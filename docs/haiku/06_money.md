# Phase 6: Money: bank, credit score, loans, homes and mortgages

**Goal.** A real personal balance sheet: savings, a credit score that sets your interest rates, loans, and homes you can buy, live in, rent out and sell. All of it is on a new Money tab.

**What this phase builds**

- `js/money.js`, which contains:
  - **Savings** at 3% a year.
  - **A credit score** (300-850, from 18). Missed payments cost -35; a good year adds +8.
  - **Debt interest** from 4% to 15% depending on credit.
  - **Loans:** one a year, up to $5,000, $20,000 or $50,000 depending on credit.
  - **Homes.** Three listings a year: starter, family and luxury. A 10-20% deposit plus 3% closing costs gets a 25-year mortgage at a credit-based rate. You can live in a home (no rent) or rent it out (about 4.5% of value a year), and home values change yearly.
  - **Inheritance.** The heir inherits the family home and 80% of the savings.
  - **The Money tab:** net worth, this year's money flows, the bank, your homes, and homes for sale.
- `js/state.js`: `netWorth` now includes savings and home equity.
- `js/sim.js`: debt interest follows your credit score, and missed payments set `p.flags.shortfall`.
- `js/ui.js`: the Home status line shows "In your own home".

**Files touched:** `js/money.js` (new), `index.html`, `js/sim.js`, `js/state.js`, `js/ui.js`, `js/main.js`.

**Requires:** Phases 1-5 finished and committed.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 6.1 of 6: Create `js/money.js` (new file, 328 lines)

Use the **Write** tool to create `js/money.js` with exactly this content (everything between the fences, nothing else):

````js
/* ============================================================
   SECOND CHANCE - money: bank, credit score, loans and homes.
   Adds the Money tab.

   - Savings earn 3% a year.
   - Credit score (300-850, from age 18) sets your loan and mortgage
     rates. Paying your way raises it; missed payments and heavy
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
  return { savings: 0, credit: 650 };
}

function creditLabel(c) {
  if (c >= 780) return 'Excellent';
  if (c >= 700) return 'Good';
  if (c >= 620) return 'Fair';
  if (c >= 500) return 'Poor';
  return 'Very poor';
}

// Interest on debt: 4% with perfect credit, up to 15% with the worst.
function debtRate(s) {
  const c = s.person.bank ? s.person.bank.credit : 650;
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
}

function loanLimit(s) {
  const c = s.person.bank.credit;
  if (c < 500) return 0;
  if (c < 620) return 5000;
  if (c < 700) return 20000;
  return 50000;
}

/* ---------------- Bank actions ---------------- */

function deposit(s, fraction) {
  const p = s.person;
  const amt = Math.floor(p.money * fraction);
  if (amt <= 0) return { ok: false, text: 'You have no cash to deposit.' };
  p.money -= amt;
  p.bank.savings += amt;
  return { ok: true, text: `You deposited ${fmtMoney(amt)} into savings.` };
}

function withdrawAll(s) {
  const p = s.person;
  const amt = p.bank.savings;
  if (amt <= 0) return { ok: false, text: 'Your savings account is empty.' };
  p.bank.savings = 0;
  p.money += amt;
  return { ok: true, text: `You withdrew ${fmtMoney(amt)} from savings.` };
}

function takeLoan(s, amount) {
  const p = s.person;
  if (p.age < 18) return { ok: false, text: 'You need to be 18 to borrow.' };
  if (usedThisYear(s, 'loan')) return { ok: false, text: 'The bank will only give you one loan a year.' };
  if (amount > loanLimit(s)) return { ok: false, text: `With ${creditLabel(p.bank.credit).toLowerCase()} credit, the bank will lend you at most ${fmtMoney(loanLimit(s))}.` };
  markUsed(s, 'loan');
  p.money += amount;
  p.debt += amount;
  const text = `You borrowed ${fmtMoney(amount)} at ${Math.round(debtRate(s) * 1000) / 10}% a year.`;
  log(s, text, 'money');
  return { ok: true, text };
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

registerSystem({
  id: 'money',
  order: 50,
  init(s) {
    s.person.bank = freshBank();
    s.person.homes = [];
    s.homeMarket = [];
  },
  migrate(s) {
    const p = s.person;
    p.bank = Object.assign(freshBank(), p.bank || {});
    p.homes = p.homes || [];
    s.homeMarket = s.homeMarket || [];
    if (p.homeId === undefined) p.homeId = null;
  },
  heir(oldS, ns) {
    const op = oldS.person;
    const np = ns.person;
    np.bank = freshBank();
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
  },
  year(s) {
    const p = s.person;
    const bank = p.bank;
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
    // Credit score: missed payments (yearMoney sets p.flags.shortfall) hurt the most.
    if (p.age >= 18) {
      const income = p.job ? jobSalary(p.job) : p.retired ? p.pension : 0;
      let change = 8;
      if (p.flags.shortfall || shortfall) change = -35;
      else if (p.debt > Math.max(income, 10000) * 2) change = -10;
      bank.credit = clamp(bank.credit + change, 300, 850);
    }
    p.flags.shortfall = false;
  }
});

/* ---------------- Money tab ---------------- */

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
  const kids = livingPeople(s, 'child').filter(c => c.age < 18).length;
  if (kids) rows.push([`Raising ${kids} child${kids > 1 ? 'ren' : ''}`, -kids * CHILD_COST_PER_YEAR]);
  if (p.hobbies) for (const id of p.hobbies.active) { const h = HOBBIES_BY_ID[id]; if (h && h.cost && p.age >= 18) rows.push([`${h.label} hobby`, -h.cost]); }
  if (p.medical && INSURANCE[p.medical.insurance] && INSURANCE[p.medical.insurance].premium) rows.push(['Health insurance', -INSURANCE[p.medical.insurance].premium]);
  if (p.debt > 0) rows.push(['Debt interest (added to debt)', -Math.round(p.debt * debtRate(s))]);
  return rows;
}

function renderMoneyTab() {
  const p = G.person;
  if (G.person.age >= 18 && !G.homeMarket.length) refreshHomeMarket(G);
  const flows = yearlyFlows(G);
  const net = flows.filter(r => !r[0].startsWith('Debt interest')).reduce((t, r) => t + r[1], 0);
  const flowRows = flows.map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span class="${v < 0 ? 'debt' : ''}">${v < 0 ? '-' : '+'}${fmtMoney(Math.abs(v))}</span></div>`).join('')
    || '<div class="muted small">No money coming in or going out yet.</div>';
  const adult = p.age >= 18;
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
    <div class="card">
      <h2>Net worth</h2>
      <div class="kv"><span class="muted">Cash</span><span>${fmtMoney(p.money)}</span></div>
      <div class="kv"><span class="muted">Savings</span><span>${fmtMoney(p.bank.savings)}</span></div>
      <div class="kv"><span class="muted">Home equity</span><span>${fmtMoney(homeEquity(G))}</span></div>
      <div class="kv"><span class="muted">Debt</span><span class="${p.debt ? 'debt' : ''}">${fmtMoney(p.debt)}</span></div>
      <div class="kv"><span class="muted"><b>Total</b></span><span><b>${fmtMoney(netWorth(G))}</b></span></div>
    </div>
    <div class="card">
      <h2>This year's money</h2>
      ${flowRows}
      <div class="kv"><span class="muted"><b>Cash flow</b></span><span class="${net < 0 ? 'debt' : ''}"><b>${net < 0 ? '-' : '+'}${fmtMoney(Math.abs(net))}</b></span></div>
    </div>
    <div class="card">
      <h2>Bank</h2>
      ${adult ? `<div class="kv"><span class="muted">Credit score</span><span>${p.bank.credit} (${creditLabel(p.bank.credit)})</span></div>
      <div class="kv"><span class="muted">Debt interest</span><span>${Math.round(debtRate(G) * 1000) / 10}% a year</span></div>` : ''}
      <div class="kv"><span class="muted">Savings interest</span><span>${SAVINGS_RATE * 100}% a year</span></div>
      <div class="row wrap">
        <button onclick="uiDeposit(0.5)">Deposit half</button>
        <button onclick="uiDeposit(1)">Deposit all</button>
        <button onclick="uiWithdraw()">Withdraw all</button>
        ${p.debt > 0 ? '<button onclick="uiPayDebt()">Pay off debt</button>' : ''}
      </div>
      ${adult ? `<div class="row wrap">${loanBtns}</div><div class="muted small">Better credit means bigger loans and lower rates. One loan a year.</div>` : ''}
    </div>
    <div class="card"><h2>Your homes</h2>${homes}</div>
    <div class="card"><h2>Homes for sale</h2>${market}<div class="muted small">Mortgages run ${MORTGAGE_YEARS} years. Your rate today: ${Math.round(mortgageRate(G) * 1000) / 10}%.</div></div>
  `;
}

registerTab({ id: 'money', label: 'Money', order: 50, show: s => s.person.age >= 16, render: () => renderMoneyTab() });

registerStatus(s => {
  const p = s.person;
  if (p.age < 18 || !p.bank) return null;
  return ['Credit', `${p.bank.credit} (${creditLabel(p.bank.credit)})`];
});
````

### Step 6.2 of 6: Edit `index.html` (FIND starts at line 21)

Open `index.html`, go to line 21, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <script src="js/law.js"></script>
  <script src="js/lifestyle.js"></script>
  <script src="js/love.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

REPLACE WITH:

````html
  <script src="js/law.js"></script>
  <script src="js/lifestyle.js"></script>
  <script src="js/love.js"></script>
  <script src="js/money.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

### Step 6.3 of 6: Edit `js/sim.js` (FIND starts at line 207)

Open `js/sim.js`, go to line 207, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js

  p.money = Math.round(p.money + income - costs);

  if (p.debt > 0) p.debt = Math.round(p.debt * 1.05);
  if (p.money < 0) {
    p.debt += -p.money;
    p.money = 0;
    adjust(s, { stress: 6, happiness: -3 });
    log(s, `You couldn't cover your costs this year, so the shortfall went onto your debt (now ${fmtMoney(p.debt)}).`, 'money');
  }
````

REPLACE WITH:

````js

  p.money = Math.round(p.money + income - costs);

  if (p.debt > 0) p.debt = Math.round(p.debt * (1 + (typeof debtRate === 'function' ? debtRate(s) : 0.05)));
  if (p.money < 0) {
    p.debt += -p.money;
    p.money = 0;
    p.flags.shortfall = true;
    adjust(s, { stress: 6, happiness: -3 });
    log(s, `You couldn't cover your costs this year, so the shortfall went onto your debt (now ${fmtMoney(p.debt)}).`, 'money');
  }
````

### Step 6.4 of 6: Edit `js/state.js` (FIND starts at line 186)

Open `js/state.js`, go to line 186, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if (npc) npc.closeness = clamp(npc.closeness + amount, 0, 100);
}
function netWorth(s) {
  return s.person.money - s.person.debt;
}
function fullName(n) {
  return `${n.first} ${n.last}`;
````

REPLACE WITH:

````js
  if (npc) npc.closeness = clamp(npc.closeness + amount, 0, 100);
}
function netWorth(s) {
  const p = s.person;
  const savings = p.bank ? p.bank.savings : 0;
  const homes = (p.homes || []).reduce((t, h) => t + h.value - h.mortgage, 0);
  return p.money + savings + homes - p.debt;
}
function fullName(n) {
  return `${n.first} ${n.last}`;
````

### Step 6.5 of 6: Edit `js/ui.js` (FIND starts at line 189)

Open `js/ui.js`, go to line 189, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    edu = `Degree in ${m ? m.label : 'General Studies'}`;
  }
  const work = p.job ? `${jobTitle(p.job)} (${fmtMoney(jobSalary(p.job))}/yr)` : p.retired ? `Retired (pension ${fmtMoney(p.pension)}/yr)` : p.age >= 16 ? 'Unemployed' : 'Too young to work';
  const home = p.age < 18 ? 'Living with family' : p.housing === 'renting' ? `Renting (${fmtMoney(RENT_PER_YEAR)}/yr)` : 'Living with parents';
  const love = partner ? `${roleLabel(partner)}: ${esc(partner.first)}` : 'Single';
  const lines = [['Education', edu], ['Work', work], ['Home', p.prison ? 'Prison cell' : home], ['Love', love]];
  if (p.crime.career && p.crime.state) lines.push(['Crime', `${p.crime.state.player.rank} &middot; ${p.crime.monthsLeft}/${MONTHS_PER_YEAR} months left`]);
````

REPLACE WITH:

````js
    edu = `Degree in ${m ? m.label : 'General Studies'}`;
  }
  const work = p.job ? `${jobTitle(p.job)} (${fmtMoney(jobSalary(p.job))}/yr)` : p.retired ? `Retired (pension ${fmtMoney(p.pension)}/yr)` : p.age >= 16 ? 'Unemployed' : 'Too young to work';
  const home = p.age < 18 ? 'Living with family' : p.housing === 'owned' ? 'In your own home' : p.housing === 'renting' ? `Renting (${fmtMoney(RENT_PER_YEAR)}/yr)` : 'Living with parents';
  const love = partner ? `${roleLabel(partner)}: ${esc(partner.first)}` : 'Single';
  const lines = [['Education', edu], ['Work', work], ['Home', p.prison ? 'Prison cell' : home], ['Love', love]];
  if (p.crime.career && p.crime.state) lines.push(['Crime', `${p.crime.state.player.rank} &middot; ${p.crime.monthsLeft}/${MONTHS_PER_YEAR} months left`]);
````

### Step 6.6 of 6: Edit `js/main.js` (FIND starts at line 90)

Open `js/main.js`, go to line 90, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function uiTreat(id) { commit(treatCondition(G, id)); }
function uiInsurance(tier) { commit(setInsurance(G, tier)); }
function uiEveryone(group) { commit(timeWithEveryone(G, group)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

REPLACE WITH:

````js
function uiTreat(id) { commit(treatCondition(G, id)); }
function uiInsurance(tier) { commit(setInsurance(G, tier)); }
function uiEveryone(group) { commit(timeWithEveryone(G, group)); }
function uiDeposit(fraction) { commit(deposit(G, fraction)); }
function uiWithdraw() { commit(withdrawAll(G)); }
function uiLoan(amount) { commit(takeLoan(G, amount)); }
function uiBuyHome(id) { commit(buyHome(G, id)); }
function uiMoveInto(id) { commit(moveInto(G, id)); }
function uiToggleRent(id) { commit(toggleRent(G, id)); }
function uiSellHome(id) { if (confirm('Sell this home?')) commit(sellHome(G, id)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

## Verify this phase

Run these from the repository root.

1. Syntax check. Every line must print nothing:

   ```bash
   for f in js/*.js legacy/js/embed.js; do node --check "$f"; done
   ```

2. Start a local server (leave it running in the background):

   ```bash
   python3 -m http.server 8930 > /tmp/sc_server.log 2>&1 &
   ```

3. Smoke test. It plays the game through the real UI, opens every tab, simulates 40 random lives, and loads an old save. It must end with `Console errors: 0 []` and print no `FAIL:` lines:

   ```bash
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p6.js
   ```

4. Phase 6 checks (run by the smoke test through `checks/p6.js`):
   - Buying a starter home with $100,000 moves you in (housing "owned"). After a year the mortgage is lower and savings earned interest.
   - With fair credit, a $50,000 loan is refused but $20,000 works.
   - Net worth includes home equity. Selling the home moves you out.
   - The Money tab renders.
   - An heir inherits the family home (and lives in it) plus 80% of the savings.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 6: bank, credit score, loans and homes"
```
