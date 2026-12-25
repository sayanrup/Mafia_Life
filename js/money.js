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
