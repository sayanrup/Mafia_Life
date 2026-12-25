/* ============================================================
   SECOND CHANCE - the bank, properly, and the other half of investing

   person.bank also has:
     safe   : { v, put }  tax-free account; `put` is what went in this year
     terms  : [{ v, rate, left, years }]  locked away for 1, 3 or 5 years
     pots   : { id: money }    money with a name on it
     card   : null | { tier, owed, since }
     sweep  : true if savings cover you before a debt starts
   person.inv also has: broker, roll (dividends buy more), and
   person.shorts = { asset: { units, at, margin } }  bets against something
   Every amount can be typed: BIZ_AMOUNT and amountTyped (js/bizteam.js).
   ============================================================ */

const SAFE_RATE = 0.045;
const SAFE_LIMIT = 20000;
const TERMS = { 1: 0.04, 3: 0.051, 5: 0.062 };
const POTS = { rain: ['A rainy day', '🌧️', 'Used first, before you ever owe anybody.'], home: ['A front door', '🏠', 'For a deposit.'], wed: ['A wedding', '💒', 'Or a very good party.'], trip: ['Far away', '🧳', 'You have a photograph of it on the fridge.'] };
const CARDS = { plain: ['A plain card', '💳', 2000, 0.24, 560, 0, 'It is beige.'], silver: ['A silver card', '🥈', 9000, 0.19, 680, 0.01, 'It makes a small noise on a table.'], black: ['A black card', '⬛', 60000, 0.16, 780, 0.02, 'It is metal. It has set off an airport.'] };
const bankOf = s => s.person.bank;
function bankHeld(b) { return !b ? 0 : (b.savings || 0) + (b.safe ? b.safe.v : 0) + (b.terms || []).reduce((t, x) => t + x.v, 0) + Object.values(b.pots || {}).reduce((t, v) => t + v, 0); }
NET_WORTH_HOOKS.push(s => bankHeld(bankOf(s)) - bankOf(s).savings - (bankOf(s).card ? bankOf(s).card.owed : 0));
function ensureBanking(s) { const b = bankOf(s); if (!b) return; if (!b.safe) b.safe = { v: 0, put: 0 }; if (!Array.isArray(b.terms)) b.terms = []; if (!b.pots) b.pots = {}; if (b.card === undefined) b.card = null; if (b.sweep === undefined) b.sweep = true; const i = s.person.inv; if (i) { if (!BROKERS[i.broker]) i.broker = 'post'; if (i.roll === undefined) i.roll = false; } s.person.shorts = s.person.shorts || {}; for (const id of Object.keys(s.person.shorts)) if (!ASSETS[id]) delete s.person.shorts[id]; }
// What you may borrow: your name first, then your pay.
function borrowLimit(s) {
  const p = s.person;
  const base = loanLimit(s);
  const pay = (p.job ? jobSalary(p.job) : 0) + (p.retired ? p.pension : 0);
  return base ? Math.max(base, Math.round(pay * (p.bank.credit >= 780 ? 1.2 : p.bank.credit >= 700 ? 0.8 : 0.4) / 1000) * 1000) : 0;
}

/* ---------------- Doing things with it ---------------- */

const typed = (label, icon, act, args, locked, desc, fx) => ({ label, icon, act, args, locked, desc, fx });
const noAdult = s => (s.person.prison ? 'Not from in here.' : s.person.age < 18 ? 'From age 18.' : null);
registerPopup('bank_move', (s, w) => {
  const p = s.person;
  const b = p.bank;
  const x = { savings: ['Savings', '🏦', `Earns ${SAVINGS_RATE * 100}%. Take it out whenever you like.`, b.savings], safe: ['The tax-free account', '🛡️', `Earns ${SAFE_RATE * 100}%, and nobody taxes it. ${fmtMoney(SAFE_LIMIT)} a year at most. ${fmtMoney(Math.max(0, SAFE_LIMIT - b.safe.put))} left this year.`, b.safe.v] }[w] || (POTS[w] ? [POTS[w][0], POTS[w][1], POTS[w][2], b.pots[w] || 0] : null);
  if (!x) return null;
  const inMax = w === 'safe' ? Math.min(p.money, SAFE_LIMIT - b.safe.put) : p.money;
  return { title: x[0], icon: x[1], text: x[2], html: kvRow('In there', fmtMoney(x[3])) + kvRow('In your pocket', fmtMoney(p.money)) + amountBox('500'), options: [
    typed('Put that in', '📥', 'bank_do', [w, 'in', 'typed'], inMax < 1 ? (p.money < 1 ? 'You have no cash.' : 'You have used this year\'s allowance.') : null), typed('Take that out', '📤', 'bank_do', [w, 'out', 'typed'], x[3] < 1 ? 'It is empty.' : null), typed(`Put in ${fmtMoney(Math.max(0, inMax))}`, '📥', 'bank_do', [w, 'in', 'all'], inMax < 1 ? 'Nothing to put in.' : null, 'All that you can.'), typed('Empty it', '📤', 'bank_do', [w, 'out', 'all'], x[3] < 1 ? 'It is empty.' : null)] };
});
registerAct('bank_do', (s, w, dir, how) => {
  const p = s.person;
  const b = p.bank;
  if (p.prison || (w !== 'savings' && w !== 'safe' && !POTS[w]) || (w === 'safe' && p.age < 18)) return null;
  const have = w === 'savings' ? b.savings : w === 'safe' ? b.safe.v : b.pots[w] || 0;
  const max = dir === 'in' ? (w === 'safe' ? Math.min(p.money, SAFE_LIMIT - b.safe.put) : p.money) : have;
  const v = how === 'all' ? Math.floor(Math.max(0, max)) : amountTyped(max);
  BIZ_AMOUNT = '';
  if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true };
  const k = dir === 'in' ? 1 : -1;
  p.money -= v * k;
  if (w === 'savings') b.savings += v * k; else if (w === 'safe') { b.safe.v += v * k; if (k > 0) b.safe.put += v; } else b.pots[w] = have + v * k;
  return { ok: true, title: dir === 'in' ? 'Put away' : 'Taken out', text: `${fmtMoney(v)}. ${pick(dir === 'in' ? ['It has gone somewhere quiet.', 'The person behind the glass said "lovely".', 'You felt taller, all the way to the bus.'] : ['It was warm, somehow.', 'You counted it. You always count it.'])}`, stay: true };
});
registerPopup('bank_term', s => ({ title: 'Lock it away', icon: '🔐', text: 'You cannot touch it. That is what you are paying for, except that they are paying you.', html: kvRow('In your pocket', fmtMoney(s.person.money)) + amountBox('5,000'), options: Object.entries(TERMS).map(([y, r]) => ({ label: `For ${y} year${y > 1 ? 's' : ''}`, icon: '🔐', fx: [[`${Math.round(r * 1000) / 10}% a year`]], act: 'term_open', args: [Number(y)], locked: noAdult(s) || (s.person.money < 500 ? 'From $500.' : s.person.bank.terms.length >= 6 ? 'Six is enough.' : null) })) }));
registerAct('term_open', (s, y) => {
  const p = s.person;
  if (!TERMS[y] || noAdult(s) || p.bank.terms.length >= 6) return null;
  const v = amountTyped(p.money);
  BIZ_AMOUNT = '';
  if (v < 500) return { ok: false, text: 'Type an amount, from $500.', stay: true };
  p.money -= v;
  p.bank.terms.push({ v, rate: TERMS[y], left: y, years: y });
  return { ok: true, title: 'Locked', text: `${fmtMoney(v)}, for ${y} year${y > 1 ? 's' : ''}. They gave you a certificate. It is in the drawer, with the batteries.`, stay: true };
});
registerAct('term_break', (s, i) => { const t = s.person.bank.terms[i]; if (!t || s.person.prison) return null; const v = Math.round(t.v * 0.96); s.person.bank.terms.splice(i, 1); s.person.money += v; return { ok: true, title: 'Early', text: `They sighed, and kept a little. ${fmtMoney(v)}.` }; });

registerPopup('bank_loan', s => {
  const p = s.person;
  const lim = borrowLimit(s);
  return { title: 'Borrow', icon: '🤝', text: `Up to ${fmtMoney(lim)}, at ${Math.round(debtRate(s) * 1000) / 10}% a year. One loan a year.`, html: amountBox('10,000'), options: [typed('Borrow that much', '💵', 'loan_do', ['typed'], noAdult(s) || (usedThisYear(s, 'loan') ? 'One a year.' : lim < 1 ? 'Not with that credit score.' : null)), typed(`Borrow ${fmtMoney(lim)}`, '💰', 'loan_do', ['all'], noAdult(s) || (usedThisYear(s, 'loan') ? 'One a year.' : lim < 1 ? 'Not with that credit score.' : null), 'All of it.')] };
});
registerAct('loan_do', (s, how) => {
  const p = s.person;
  if (noAdult(s) || usedThisYear(s, 'loan')) return null;
  const v = how === 'all' ? borrowLimit(s) : amountTyped(borrowLimit(s));
  BIZ_AMOUNT = '';
  if (v < 100) return { ok: false, text: 'Type an amount, from $100.', stay: true };
  markUsed(s, 'loan');
  p.money += v; p.debt += v;
  log(s, `You borrowed ${fmtMoney(v)} at ${Math.round(debtRate(s) * 1000) / 10}% a year.`, 'money');
  return { ok: true, title: 'Signed', text: `${fmtMoney(v)}. You initialled every page. You read one of them.` };
});
registerPopup('bank_repay', s => { const p = s.person; return { title: 'Pay some back', icon: '✂️', text: `You owe ${fmtMoney(p.debt)}. You have ${fmtMoney(p.money)}.`, html: amountBox('1,000'), options: [typed('Pay that much', '✂️', 'repay_do', ['typed'], p.debt < 1 ? 'You owe nothing.' : p.money < 1 ? 'You have no cash.' : null), typed(`Pay ${fmtMoney(Math.min(p.debt, p.money))}`, '🎈', 'repay_do', ['all'], p.debt < 1 ? 'You owe nothing.' : p.money < 1 ? 'You have no cash.' : null, 'All that you can.')] }; });
registerAct('repay_do', (s, how) => { const p = s.person; const max = Math.min(p.debt, p.money); const v = how === 'all' ? Math.floor(max) : amountTyped(max); BIZ_AMOUNT = ''; if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true }; p.money -= v; p.debt -= v; if (p.debt < 1) { p.debt = 0; adjust(s, { stress: -8, happiness: 5 }); return { ok: true, title: 'Nothing', text: 'You owe nobody anything. You walked home the long way.' }; } return { ok: true, title: 'A little lighter', text: `${fmtMoney(v)}. ${fmtMoney(p.debt)} to go.`, stay: true }; });

registerPopup('bank_card', s => {
  const p = s.person;
  const c = p.bank.card;
  if (!c) return { title: 'A credit card', icon: '💳', text: 'It is not your money. It feels like your money.', options: Object.entries(CARDS).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[6], fx: [[`Up to ${fmtMoney(x[2])}`], [`${Math.round(x[3] * 100)}% a year`, 'down'], ...(x[5] ? [[`${x[5] * 100}% back`]] : [])], act: 'card_open', args: [id], locked: noAdult(s) || (p.bank.credit < x[4] ? `Needs a credit score of ${x[4]}. Yours is ${Math.round(p.bank.credit)}.` : p.flags.bankrupt && p.age - p.flags.bankrupt < 6 ? 'They have a long memory.' : null) })) };
  const x = CARDS[c.tier];
  return { title: x[0], icon: x[1], text: `You owe ${fmtMoney(c.owed)} of ${fmtMoney(x[2])}. ${Math.round(x[3] * 100)}% a year on whatever is left.`, html: amountBox('300'), options: [typed('Spend that much', '🛍️', 'card_do', ['spend', 'typed'], c.owed >= x[2] ? 'It has been declined. Loudly.' : null, 'It goes into your pocket.'), typed('Pay that much off', '✂️', 'card_do', ['pay', 'typed'], c.owed < 1 ? 'You owe nothing.' : p.money < 1 ? 'You have no cash.' : null), typed('Pay it all off', '🎈', 'card_do', ['pay', 'all'], c.owed < 1 ? 'You owe nothing.' : p.money < c.owed ? `Needs ${fmtMoney(c.owed)}.` : null), typed('Cut it up', '✂️', 'card_do', ['close', 'all'], c.owed >= 1 ? 'Pay it off first.' : null)] };
});
registerAct('card_open', (s, id) => { const x = CARDS[id]; const p = s.person; if (!x || p.bank.card || noAdult(s) || p.bank.credit < x[4]) return null; p.bank.card = { tier: id, owed: 0, since: s.year }; return { ok: true, title: x[0], text: 'It came in the post, stuck to a letter that began "Congratulations". You had only filled in a form.' }; });
registerAct('card_do', (s, w, how) => {
  const p = s.person;
  const c = p.bank.card;
  if (!c || p.prison) return null;
  const x = CARDS[c.tier];
  if (w === 'close') { if (c.owed >= 1) return null; p.bank.card = null; return { ok: true, title: 'Snip', text: 'You cut it into four. You kept one of them. You do not know why.' }; }
  const max = w === 'spend' ? x[2] - c.owed : Math.min(p.money, c.owed);
  const v = how === 'all' ? Math.floor(max) : amountTyped(max);
  BIZ_AMOUNT = '';
  if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true };
  if (w === 'spend') { c.owed += v; p.money += v + Math.round(v * x[5]); return { ok: true, title: 'Beep', text: `${fmtMoney(v)}. It did not hurt at all. That is how it works.`, stay: true }; }
  p.money -= v; c.owed -= v; if (c.owed < 1) c.owed = 0;
  return { ok: true, title: 'Paid', text: c.owed ? `${fmtMoney(c.owed)} still to go.` : 'Nothing on it. It looks smaller.', stay: true };
});
registerAct('bank_sweep', s => { bankOf(s).sweep = !bankOf(s).sweep; return { ok: true, text: bankOf(s).sweep ? 'If you run short, your rainy day and your savings will pay first.' : 'If you run short, it becomes a debt, and your savings stay where they are.', stay: true }; });

// Called by yearMoney when the year did not add up. Returns what it found.
function coverShort(s, need) {
  const b = bankOf(s);
  if (!b || !b.pots) return 0;
  let got = 0;
  const take = (have, put) => { const v = Math.min(have, need - got); got += v; put(have - v); };
  if (b.pots.rain) take(b.pots.rain, v => { b.pots.rain = v; });
  if (b.sweep && got < need) take(b.savings, v => { b.savings = v; });
  if (b.sweep && got < need && b.safe) take(b.safe.v, v => { b.safe.v = v; });
  if (got > 0) log(s, `The year did not add up. ${fmtMoney(got)} came out of what you had put away.`, 'money');
  return got;
}

/* ---------------- Investing: brokers, bets against, rolling over ---------------- */

const BROKERS = { post: ['The post office', '📮', 0, 0.004, 'You fill in a slip. A stamp comes down.'], app: ['An app called Trayd', '📱', 120, 0.0015, 'There is confetti. There should not be confetti.'], grand: ['Cinder Private', '🏛️', 2500, 0.0004, 'He rings you. He says "we". He tells you one thing a year that he should not.'] };
registerPopup('broker', s => ({ title: 'Who do you buy through?', icon: '🏛️', text: 'They take a slice of everything, coming and going.', options: Object.entries(BROKERS).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[4], fx: [[x[2] ? `${fmtMoney(x[2])} a year` : 'Free', x[2] ? 'cost' : ''], [`Takes ${Math.round(x[3] * 10000) / 100}%`]], act: 'broker_set', args: [id], locked: s.person.inv.broker === id ? 'You use them.' : null })) }));
registerAct('broker_set', (s, id) => { if (!BROKERS[id]) return null; s.person.inv.broker = id; return { ok: true, title: BROKERS[id][0], text: id === 'grand' ? 'He sent a car. It was for your papers.' : id === 'app' ? 'It has asked to send you notifications. It has already sent you nine.' : 'The person behind the counter has never been so interested in anybody.', stay: true }; });
registerAct('div_roll', s => { s.person.inv.roll = !s.person.inv.roll; return { ok: true, text: s.person.inv.roll ? 'What they pay you will buy more of the same.' : 'What they pay you comes to you.', stay: true }; });
registerAct('asset_typed', (s, id, w) => {
  const p = s.person;
  if (!ASSETS[id]) return null;
  const v = amountTyped(w === 'sell' ? heldValue(s, id) : p.money);
  BIZ_AMOUNT = '';
  if (w === 'sell') { if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true }; return ACTS.asset_sell(s, id, Math.min(1, v / Math.max(1, heldValue(s, id)))); }
  if (v < 100) return { ok: false, text: 'Type an amount, from $100.', stay: true };
  return w === 'short' ? ACTS.short_open(s, id, v) : ACTS.asset_buy(s, id, v);
});
function shortValue(s, id) { const x = (s.person.shorts || {})[id]; return x ? Math.max(0, Math.round(x.margin + x.units * (x.at - priceOf(s, id)))) : 0; }
NET_WORTH_HOOKS.push(s => Object.keys(s.person.shorts || {}).reduce((t, id) => t + shortValue(s, id), 0));
function shortBlock(s, id) { return noAdult(s) || (investorLevel(s) < 2 ? 'Be an Old hand first.' : s.person.shorts[id] ? 'You have one open.' : Object.keys(s.person.shorts).length >= 3 ? 'Three at a time.' : usedThisYear(s, 'short_' + id) ? 'Once a year.' : null); }
registerAct('short_open', (s, id, v) => {
  const p = s.person;
  if (!ASSETS[id] || !(v >= 100) || p.money < v || shortBlock(s, id)) return null;
  markUsed(s, 'short_' + id);
  p.money -= v;
  p.shorts[id] = { units: v * (1 - feeRate(s)) / priceOf(s, id), at: priceOf(s, id), margin: v };
  p.inv.xp += 10;
  return { ok: true, title: 'Against it', text: `You have bet ${fmtMoney(v)} that ${ASSETS[id].name} will fall. You are now a person who hopes for bad news about ${ASSETS[id].name}.` };
});
registerAct('short_close', (s, id) => {
  const p = s.person;
  const x = p.shorts[id];
  if (!x || p.prison) return null;
  const v = shortValue(s, id);
  const gain = v - x.margin;
  const tax = Math.max(0, Math.round(gain * GAINS_TAX));
  p.money += v - tax;
  delete p.shorts[id];
  p.inv.xp += gain > 0 ? 20 : 2;
  return { ok: gain >= 0, title: gain >= 0 ? `Up ${fmtMoney(gain)}` : `Down ${fmtMoney(-gain)}`, text: gain >= 0 ? 'It fell. You were right. Nobody wants to hear about it.' : 'It went up. Everybody was very happy. You smiled as well.' };
});

// The same box, everywhere else that money can go.
registerAct('abroad_typed', s => { const v = amountTyped(s.person.money); BIZ_AMOUNT = ''; return v < 10000 ? { ok: false, text: 'Type an amount, from $10,000.', stay: true } : ACTS.abroad_do(s, 'send', v); });
registerAct('corp_typed', (s, id) => {
  const c = companyById(s, id);
  if (!c || !c.listed || c.stake >= 49) return null;
  const v = amountTyped(Math.min(s.person.money, c.value * (49 - c.stake) / 100));
  BIZ_AMOUNT = '';
  const pct = Math.floor(v / c.value * 10000) / 100;
  if (pct < 0.01) return { ok: false, text: `Type an amount, from ${fmtMoney(c.value / 10000 + 1)}. That is a hundredth of one percent.`, stay: true };
  const r = ACTS.corp_shares(s, id, pct);
  c.stake = Math.round(c.stake * 100) / 100;
  return r;
});
registerAct('office_typed', (s, dir) => { const o = s.house && s.house.office; if (!o) return null; const v = amountTyped(dir === 'in' ? s.person.money : o.money * 0.2); BIZ_AMOUNT = ''; return v < 1 ? { ok: false, text: 'Type an amount first.', stay: true } : ACTS.office_move(s, dir === 'in' ? v : -v); });

registerAct('co_typed', (s, w) => { const c = estateOf(s); if (!c) return null; const v = amountTyped(w === 'put' ? s.person.money : c.money); BIZ_AMOUNT = ''; return v < 1 ? { ok: false, text: 'Type an amount first.', stay: true } : ACTS[w === 'put' ? 'co_put' : 'co_take'](s, v); });

registerSystem({
  id: 'banking', order: 54.5,
  init: ensureBanking, migrate: ensureBanking, heir: (oldS, ns) => ensureBanking(ns),
  year(s) {
    ensureBanking(s);
    const p = s.person;
    const b = p.bank;
    b.safe.v = Math.round(b.safe.v * (1 + SAFE_RATE)); b.safe.put = 0;
    for (const id of Object.keys(b.pots)) b.pots[id] = Math.round(b.pots[id] * 1.02);
    for (const t of b.terms.slice()) { t.v = Math.round(t.v * (1 + t.rate)); t.left--; if (t.left <= 0) { b.terms = b.terms.filter(x => x !== t); p.money += t.v; log(s, `The bank has unlocked ${fmtMoney(t.v)} for you.`, 'money'); } }
    const c = b.card;
    if (c && c.owed > 0) {
      c.owed = Math.round(c.owed * (1 + CARDS[c.tier][3]));
      const min = Math.max(25, Math.round(c.owed * 0.06));
      if (p.money >= min) { p.money -= min; c.owed = Math.max(0, c.owed - min); b.credit = clamp(b.credit + 2, 300, 850); }
      else { b.credit = clamp(b.credit - 25, 300, 850); log(s, 'You missed a payment on your card. They rang during supper.', 'money'); }
      if (c.owed > CARDS[c.tier][2] * 1.5) { p.debt += Math.round(c.owed); b.card = null; log(s, 'They have taken the card back, and kept the debt.', 'money'); }
    } else if (c) b.credit = clamp(b.credit + 3, 300, 850);
    // Investing: the broker's bill, and bets that went the wrong way.
    const br = BROKERS[p.inv.broker];
    if (br[2] && payOrOwe(p, br[2])) { p.inv.broker = 'post'; log(s, `${br[0]} has closed your account.`, 'money'); }
    for (const id of Object.keys(p.shorts)) { const x = p.shorts[id]; x.margin = Math.round(x.margin * 0.97); if (shortValue(s, id) <= x.margin * 0.08) { delete p.shorts[id]; log(s, `${ASSETS[id].name} went up, and up. Your bet against it is gone, all of it.`, 'money'); } }
  }
});
FLOW_HOOKS.push(s => { const b = bankOf(s); const out = []; if (b && b.safe && b.safe.v) out.push(['Tax-free interest', Math.round(b.safe.v * SAFE_RATE)]); if (b && b.card && b.card.owed) out.push(['Card interest', -Math.round(b.card.owed * CARDS[b.card.tier][3])]); return out; });

/* ---------------- The Bank screen ---------------- */

function renderBankTab() {
  const p = G.person;
  ensureBanking(G);
  const b = p.bank;
  const adult = p.age >= 18;
  const row = (id, icon, name, line, v) => `<button class="asset" ${actAttr('popup_open', 'bank_move', id)}>${px(icon, 'lg')}<span class="asset-name"><b>${name}</b><small>${line}</small></span><span class="asset-price"><b>${shortMoney(v)}</b></span></button>`;
  return `${adult ? `<div class="card"><h2>Credit score</h2><div class="kv"><span class="muted">${creditLabel(b.credit)}</span><span>${Math.round(b.credit)} / 850</span></div><span class="meter fill-${b.credit >= 700 ? 'good' : b.credit >= 600 ? 'mid' : 'bad'}" style="display:block"><i style="width:${clamp((b.credit - 300) / 5.5, 0, 100)}%"></i></span></div>` : ''}
    <div class="card"><h2>Put away: ${fmtMoney(bankHeld(b))}</h2>${row('savings', '🏦', 'Savings', `${SAVINGS_RATE * 100}% a year`, b.savings)}${adult ? row('safe', '🛡️', 'Tax-free account', `${SAFE_RATE * 100}% a year, ${fmtMoney(SAFE_LIMIT)} in each year`, b.safe.v) : ''}
      ${b.terms.map((t, i) => `<div class="item"><div class="item-info"><div class="item-title">${fmtMoney(t.v)}, locked</div><div class="muted small">${Math.round(t.rate * 1000) / 10}%, ${t.left} year${t.left > 1 ? 's' : ''} left</div></div>${actBtn('Break it', 'term_break', [i])}</div>`).join('')}
      ${adult ? `<div class="opts" style="margin-top:10px">${optionButton({ label: 'Lock some away', icon: '🔐', desc: 'One, three or five years. Up to 6.2%.', act: 'popup_open', args: ['bank_term'] })}</div>` : ''}</div>
    <div class="card"><h2>Pots</h2><p class="small muted">Money with a name on it. 2% a year.</p>${Object.entries(POTS).map(([id, x]) => row(id, x[1], x[0], x[2], b.pots[id] || 0)).join('')}</div>
    ${adult ? `<div class="card"><h2>Borrowing</h2>${kvRow('You owe', fmtMoney(p.debt))}${kvRow('Interest on it', `${Math.round(debtRate(G) * 1000) / 10}% a year`)}${b.card ? kvRow(CARDS[b.card.tier][0], `${fmtMoney(b.card.owed)} owed`) : ''}<div class="opts" style="margin-top:10px">
      ${optionButton({ label: 'Borrow', icon: '🤝', desc: `Up to ${fmtMoney(borrowLimit(G))}. Any amount.`, act: 'popup_open', args: ['bank_loan'], locked: usedThisYear(G, 'loan') ? 'One a year.' : null })}${p.debt > 0 ? optionButton({ label: 'Pay some back', icon: '✂️', desc: 'Any amount.', act: 'popup_open', args: ['bank_repay'] }) : ''}${optionButton({ label: b.card ? 'Your card' : 'Get a credit card', icon: '💳', act: 'popup_open', args: ['bank_card'] })}${optionButton({ label: b.sweep ? 'Savings cover you if you run short: on' : 'Savings cover you if you run short: off', icon: '☂️', act: 'bank_sweep' })}${p.debt >= 30000 ? optionButton({ label: 'Declare bankruptcy', icon: '⚖️', act: 'popup_open', args: ['bankrupt'] }) : ''}</div></div>` : ''}`;
}
function renderInvestTools() {
  const p = G.person;
  ensureBanking(G);
  const l = Object.keys(p.shorts);
  return `${l.length ? `<div class="card"><h2>Bets against</h2>${l.map(id => { const v = shortValue(G, id) - p.shorts[id].margin; return `<div class="item"><div class="item-info"><div class="item-title">${ASSETS[id].name}</div><div class="muted small">${fmtMoney(p.shorts[id].margin)} on it falling. <span class="${v < 0 ? 'debt' : 'gain'}">${v < 0 ? '-' : '+'}${fmtMoney(Math.abs(v))}</span></div></div>${actBtn('Close it', 'short_close', [id])}</div>`; }).join('')}</div>` : ''}
    <div class="card"><h2>How you invest</h2><div class="opts">${optionButton({ label: BROKERS[p.inv.broker][0], icon: BROKERS[p.inv.broker][1], desc: `Takes ${Math.round(feeRate(G) * 10000) / 100}%. Change who you buy through.`, act: 'popup_open', args: ['broker'] })}${optionButton({ label: p.inv.roll ? 'Pay-outs buy more: on' : 'Pay-outs buy more: off', icon: '🔁', desc: 'What you are paid goes straight back in.', act: 'div_roll' })}</div></div>`;
}
