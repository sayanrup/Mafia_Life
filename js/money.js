/* ============================================================
   SECOND CHANCE - money: bank, credit score, loans and the
   yearly budget. Property lives in property.js.

   - Savings earn 3% a year.
   - Credit score (300-850, from age 18) sets your loan and mortgage
     rates. Paying your way raises it; missed payments and heavy
     debt lower it.
   State: p.bank = { savings, credit }
   ============================================================ */

const SAVINGS_RATE = 0.03;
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
  return Math.round((0.04 + (850 - c) / 550 * 0.11 - (onBoard(s, 'bank') ? 0.005 : 0)) * 1000) / 1000;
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

/* ---------------- When there is nothing ---------------- */

// What the state pays people without work or savings.
function stateSupport(s) {
  const p = s.person;
  if (p.age < 18 || p.job || sportPay(s) + royalPay(s) + gigPay(s) > 6000 || p.retired || p.servicePension > 0 || p.prison || p.education.enrolled || p.money + p.bank.savings > 6000) return 0;
  return (p.age >= 67 ? 15000 : 9000) + livingPeople(s, 'child').filter(c => c.age < 18).length * 4000;
}
function bankruptBlocker(s) {
  const p = s.person;
  if (p.age < 18) return 'Needs age 18.';
  if (p.debt < 30000) return 'Only for debts over $30,000.';
  if (netWorth(s) >= 0) return 'You own more than you owe.';
  if (p.flags.bankrupt && p.age - p.flags.bankrupt < 8) return 'Not twice in eight years.';
  return null;
}
// Everything in your own name is sold. The debt ends, and so does your credit.
function goBankrupt(s, forced) {
  const p = s.person;
  const owed = p.debt;
  const gone = p.homes.filter(h => !h.co);
  p.homes = p.homes.filter(h => h.co);
  if (gone.length && p.housing === 'owned') { p.housing = 'renting'; p.homeId = null; }
  p.money = Math.min(p.money, 3000);
  p.bank.savings = 0;
  p.port = {};
  p.debt = 0;
  p.bank.credit = 300;
  p.flags.bankrupt = p.age;
  adjust(s, { happiness: -14, stress: forced ? 4 : -8 });
  const text = `${forced ? 'A court declared you bankrupt.' : 'You declared yourself bankrupt.'} ${fmtMoney(owed)} of debt is gone${gone.length ? `, and so ${gone.length > 1 ? `are ${gone.length} homes` : 'is your home'}` : ''}.`;
  log(s, text, 'money');
  return { ok: true, title: 'Bankrupt', text: `${text} The judge had kind eyes and a very quick pen.` };
}
registerPopup('bankrupt', s => ({ title: 'Declare bankruptcy', icon: '⚖️', text: 'The debt ends. Your savings and the homes in your own name are sold, and no bank will know you for years.', options: [{ label: 'Do it', icon: '⚖️', act: 'bankrupt_do', locked: bankruptBlocker(s) }], close: 'Not yet' }));
registerAct('bankrupt_do', s => (bankruptBlocker(s) ? null : goBankrupt(s, false)));

/* ---------------- Yearly upkeep ---------------- */

registerSystem({
  id: 'money',
  order: 50,
  init(s) {
    s.person.bank = freshBank();
  },
  migrate(s) {
    const p = s.person;
    p.bank = Object.assign(freshBank(), p.bank || {});
  },
  heir(oldS, ns) {
    const op = oldS.person;
    const np = ns.person;
    np.bank = freshBank();
    const savings = Math.round((op.bank ? op.bank.savings : 0) * heirCut(oldS));
    if (savings > 0) { np.bank.savings = savings; log(ns, `You inherited ${fmtMoney(savings)} in savings.`, 'money'); }
  },
  year(s) {
    const p = s.person;
    const bank = p.bank;
    // Savings interest.
    if (bank.savings > 0) bank.savings = Math.round(bank.savings * (1 + SAVINGS_RATE));
    // Credit score: missed payments (yearMoney sets p.flags.shortfall) hurt the most.
    if (p.age >= 18) {
      const income = p.job ? jobSalary(p.job) : p.retired ? p.pension : 0;
      let change = 8;
      if (p.flags.shortfall) change = -35;
      else if (p.debt > Math.max(income, 10000) * 2) change = -10;
      bank.credit = clamp(bank.credit + change, 300, 850);
    }
    p.flags.shortfall = false;
  }
});

/* ---------------- Money tab ---------------- */

// Other files add rows: FLOW_HOOKS.push(s => [['Label', amount]])
const FLOW_HOOKS = [];
function yearlyFlows(s) {
  const p = s.person;
  const rows = [];
  if (p.job) rows.push(['Salary after tax', takeHome(jobSalary(p.job) * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100))]);
  if (stateSupport(s)) rows.push(['State support', stateSupport(s)]);
  if (livingCost(s)) rows.push(['Food, bills and living', -livingCost(s)]);
  if (p.retired) rows.push(['Pension', p.pension]);
  if (p.bank.savings > 0) rows.push(['Savings interest', Math.round(p.bank.savings * SAVINGS_RATE)]);
  for (const h of p.homes) {
    if (h.co) continue; // the company pays and earns for these
    if (occupied(h)) rows.push([`Rent from ${h.name.toLowerCase()}`, homeRentNow(s, h)]);
    if (h.mortgage > 0) rows.push([`Mortgage on ${h.name.toLowerCase()}`, -Math.round(annuity(h.mortgage, h.rate, h.years))]);
    rows.push([`Upkeep of ${h.name.toLowerCase()}`, -Math.round(h.value * 0.01)]);
  }
  for (const fn of FLOW_HOOKS) rows.push(...fn(s));
  if (p.age >= 18 && p.housing === 'renting' && !p.prison) rows.push(['Rent', -rentCost(s)]);
  const kids = livingPeople(s, 'child').filter(c => c.age < 18).length;
  if (kids) rows.push([`Raising ${kids} child${kids > 1 ? 'ren' : ''}`, -kids * CHILD_COST_PER_YEAR]);
  if (p.hobbies) for (const id of p.hobbies.active) { const h = HOBBIES_BY_ID[id]; if (h && h.cost && p.age >= 18) rows.push([`${h.label} hobby`, -h.cost]); }
  if (p.medical && INSURANCE[p.medical.insurance] && INSURANCE[p.medical.insurance].premium) rows.push(['Health insurance', -INSURANCE[p.medical.insurance].premium]);
  if (p.debt > 0) rows.push(['Debt interest (added to debt)', -Math.round(p.debt * debtRate(s))]);
  return rows;
}

function renderMoneyTab() {
  const p = G.person;
  const flows = yearlyFlows(G);
  const net = flows.filter(r => !r[0].startsWith('Debt interest')).reduce((t, r) => t + r[1], 0);
  const flowRows = flows.map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span class="${v < 0 ? 'debt' : ''}">${v < 0 ? '-' : '+'}${fmtMoney(Math.abs(v))}</span></div>`).join('')
    || '<div class="muted small">No money coming in or going out yet.</div>';
  const total = netWorth(G);
  const assets = [['💵', 'Cash', p.money], ['🏦', 'Savings', p.bank.savings], ['🏠', 'Home equity', homeEquity(G)], ['🏢', 'Businesses', p.biz && p.biz.length ? bizWorth(G) : 0], ['📈', 'Shares and companies', corpWorth(G)], ['🏗️', 'Property company', estateWorth(G)], ['🏛️', 'Family office', officeWorth(G)], ['📊', 'Investments', portWorth(G)], ['🚗', 'Vehicles and valuables', garageWorth(G)], ['🏝️', 'Abroad', p.books ? p.books.abroad : 0]];
  const owned = total + p.debt;
  return `
    <div class="card">
      <h2>Age ${p.age} &middot; Net worth</h2>
      <div class="networth ${total < 0 ? 'debt' : ''}">${fmtMoney(total)}</div>
      <div class="trio"><div><small>Total assets</small><b class="gain">${shortMoney(owned)}</b></div><div><small>Total debts</small><b class="debt">${shortMoney(p.debt)}</b></div><div><small>Cash flow/yr</small><b class="${net < 0 ? 'debt' : 'gain'}">${net < 0 ? '' : '+'}${shortMoney(net)}</b></div></div>
    </div>
    <div class="card">
      <h2>Assets</h2>
      ${assets.filter((a, i) => i < 2 || a[2]).map(a => `<div class="kv"><span class="muted">${px(a[0])} ${a[1]}</span><span class="gain">${fmtMoney(a[2])}</span></div>`).join('')}
      <div class="kv"><span><b>Total assets</b></span><span class="gain">${fmtMoney(owned)}</span></div>
    </div>
    <div class="card">
      <h2>This year's money</h2>
      ${flowRows}
      <div class="kv"><span class="muted"><b>Cash flow</b></span><span class="${net < 0 ? 'debt' : ''}"><b>${net < 0 ? '-' : '+'}${fmtMoney(Math.abs(net))}</b></span></div>
    </div>
  `;
}

function renderBankTab() {
  const p = G.person;
  const adult = p.age >= 18;
  const loanBtns = [5000, 20000, 50000].map(a => `<button ${!adult || a > loanLimit(G) || usedThisYear(G, 'loan') ? 'disabled' : ''} onclick="uiLoan(${a})">Borrow ${fmtMoney(a)}</button>`).join('');
  const span = p.bank.credit;
  return `
    ${adult ? `<div class="card"><h2>Credit score</h2><div class="kv"><span class="muted">${creditLabel(span)}</span><span>${span} / 850</span></div>
      <span class="meter fill-${span >= 700 ? 'good' : span >= 600 ? 'mid' : 'bad'}" style="display:block"><i style="width:${clamp((span - 300) / 5.5, 0, 100)}%"></i></span></div>` : ''}
    <div class="card">
      <h2>Bank</h2>
      <div class="kv"><span class="muted">In savings</span><span>${fmtMoney(p.bank.savings)}</span></div>
      ${adult ? `<div class="kv"><span class="muted">Debt interest</span><span>${Math.round(debtRate(G) * 1000) / 10}% a year</span></div>` : ''}
      <div class="kv"><span class="muted">Savings interest</span><span>${SAVINGS_RATE * 100}% a year</span></div>
      <div class="row wrap">
        <button onclick="uiDeposit(0.5)">Deposit half</button>
        <button onclick="uiDeposit(1)">Deposit all</button>
        <button onclick="uiWithdraw()">Withdraw all</button>
        ${p.debt > 0 ? '<button onclick="uiPayDebt()">Pay off debt</button>' : ''}
        ${adult && p.debt >= 30000 ? actBtn('Bankruptcy', 'popup_open', ['bankrupt']) : ''}
      </div>
      ${adult ? `<div class="row wrap">${loanBtns}</div><div class="muted small">Better credit means bigger loans and lower rates. One loan a year.</div>` : ''}
    </div>
  `;
}

registerTab({ id: 'money', label: 'Finance', order: 50, render: () => renderMoneyTab() });
registerTab({ id: 'bank', label: 'Bank', order: 50.5, show: s => s.person.age >= 16, render: () => renderBankTab() });

registerStatus(s => {
  const p = s.person;
  if (p.age < 18 || !p.bank) return null;
  return ['Credit', `${p.bank.credit} (${creditLabel(p.bank.credit)})`];
});
