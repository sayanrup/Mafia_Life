/* ============================================================
   SECOND CHANCE - the boardroom: buying a going concern, investors,
   an IPO you prepare for, life as a listed company, and everything
   you can do with somebody else's company once you are in the room.

   business b: rounds: [{ who, pct }]   who has put money in
               prep  : { books, board, bank, tour }   getting ready to list
               pub   : null | { mood 0-100, promise, was, hist: [price], bid }
   person.sales: businesses for sale this year, with something hidden
   company c   : debt, seats 0-3, hid (what a look at the books shows), looked
   corp.fresh  : companies about to list, that you can ask for shares in
   ============================================================ */

const SHARES_OUT = 10000000;
const own1 = v => Math.round(v * 10) / 10;

/* ---------------- Businesses for sale ---------------- */

// [what a look at the books shows, how to put it, what it does when it is yours]
const SNAGS = {
  none: ['The books are in order. They are even in a nice folder.', () => {}],
  tax: ['There is tax that has not been paid. You would have to pay it.', b => { b.cash -= Math.round(BIZ_BY_ID[b.type].price * 0.1); }], roof: ['The roof is being held up by habit.', b => { b.cost += 6; }],
  staff: ['Half of the staff are leaving, and the other half have not been told.', b => { b.morale = clamp(b.morale - 28, 0, 100); }], shine: ['It was painted last week. Under the paint it is not good.', b => { b.quality = clamp(b.quality - 16, 0, 100); }],
  gem: ['Nobody has put the prices up since 1998. This could be worth a great deal more.', b => { b.boost += 9; }], secret: ['There is a recipe, in the safe, that nobody has been using.', b => { b.quality = clamp(b.quality + 14, 0, 100); }]
};
const SALE_WHY = ['He is seventy-one, and would like to see his boat.', 'They are getting a divorce, and it is the only thing they agree on.', 'She has been offered something in Lisbon.', 'It was his father\'s. He never liked it.', 'The bank has started to ring twice a day.', 'They won it, in a manner of speaking.', 'Her knees. It is all stairs.'];
function newSale(s) {
  const p = s.person;
  const reach = Math.max(60000, p.money * 1.4);
  const t = weightedPick(BIZ_TYPES, x => (x.price > 4e7 ? 0.2 : 1) * (x.price < reach * 3 && x.price > reach / 60 ? 5 : 1));
  const level = weightedPick([1, 2, 3, 4], x => 5 - x);
  const b = { id: uid('b'), type: t.id, name: pick(bizNames()), level, cash: Math.round(t.costs * 0.04), quality: rand(28, 74), fame: rand(15, 70), morale: rand(35, 75), price: 'fair', ads: 'none', manager: false, boost: rand(0, 10), cost: 0, now: 0, done: t.upgrades.filter(() => chance(0.3)).map(u => u[0]), years: rand(3, 34), last: null, invested: 0, own: 100, red: 0, keep: 50, team: [], later: [], ask: null };
  const sales = bizSales(s, b);
  b.last = { sales, costs: bizCosts(b), profit: sales - bizCosts(b), why: '' };
  return { id: b.id, biz: b, ask: Math.round(bizValue(b) * rand(68, 118) / 100 / 1000) * 1000, snag: weightedPick(Object.keys(SNAGS), k => (k === 'none' ? 3 : 1)), looked: false, why: pick(SALE_WHY) };
}
function salesOf(s) { const p = s.person; if (!p.sales) p.sales = p.age >= 18 ? Array.from({ length: 6 }, () => newSale(s)) : []; return p.sales; }
const saleById = (s, id) => salesOf(s).find(x => x.id === id);
function saleBlock(s, x, fold) {
  const p = s.person;
  const t = BIZ_BY_ID[x.biz.type];
  if (p.prison) return 'Not from prison.';
  if (p.age < t.needs.age) return `Needs age ${t.needs.age}.`;
  if (t.needs.clean && p.crime.record > 0) return 'Needs a clean record.';
  if (standing(s) < t.needs.standing) return `Needs a standing of ${t.needs.standing}. Yours is ${standing(s)}.`;
  if (!fold && p.biz.length >= bizSlots(s)) return `You can run ${bizSlots(s)} at a time.`;
  return null;
}
const foldInto = (s, x) => s.person.biz.find(b => b.type === x.biz.type);
registerPopup('sale', (s, id) => {
  const x = saleById(s, id);
  if (!x) return null;
  const b = x.biz;
  const t = BIZ_BY_ID[b.type];
  const mine = foldInto(s, x);
  const o = [{ label: 'Look at the books', icon: '🔎', desc: x.looked ? SNAGS[x.snag][0] : 'Two accountants, two days, one cupboard.', fx: x.looked ? [] : [[fmtMoney(x.ask * 0.01), 'cost']], act: 'sale_look', args: [id], locked: x.looked ? SNAGS[x.snag][0] : s.person.money < x.ask * 0.01 ? `Needs ${fmtMoney(x.ask * 0.01)}.` : null }];
  for (const [pct, line] of [[100, 'They will say yes.'], [90, 'They may say yes.'], [78, 'They may ask you to leave.']]) { const v = Math.round(x.ask * pct / 100); o.push({ label: pct === 100 ? 'Pay what they ask' : `Offer ${pct}%`, icon: '🤝', desc: line, fx: [[fmtMoney(v), 'cost']], act: 'sale_offer', args: [id, pct, false], locked: saleBlock(s, x) || (usedThisYear(s, 'sale_' + id) ? 'They have heard your offer.' : s.person.money < v ? `Needs ${fmtMoney(v)}. You have ${fmtMoney(s.person.money)}.` : null) }); }
  if (mine) o.push({ label: `Buy it, and fold it into ${mine.name}`, icon: '🧩', desc: `${foldLevels(mine, b) ? `${mine.name} goes up ${foldLevels(mine, b)} level${foldLevels(mine, b) > 1 ? 's' : ''}` : `${mine.name} sells a little more, for good`}. It does not need a place of its own.`, fx: [[fmtMoney(x.ask), 'cost']], act: 'sale_offer', args: [id, 100, true], locked: saleBlock(s, x, true) || (usedThisYear(s, 'sale_' + id) ? 'They have heard your offer.' : s.person.money < x.ask ? `Needs ${fmtMoney(x.ask)}. You have ${fmtMoney(s.person.money)}.` : null) });
  return { title: b.name, icon: t.icon, text: `${t.name}, open for ${b.years} years. ${x.why}`, html: kvRow('They ask', fmtMoney(x.ask)) + kvRow('Level', b.level) + kvRow('Sales', `${fmtMoney(b.last.sales)} a year`) + kvRow('Profit', `${b.last.profit < 0 ? '-' : ''}${fmtMoney(Math.abs(b.last.profit))} a year`) + statBar('Quality', b.quality) + statBar('Fame', b.fame) + statBar('Staff morale', b.morale) + '<div style="height:8px"></div>', options: o };
});
// Two of the same size make one that is about two levels bigger. A small one hardly shows in a large one.
const foldLevels = (mine, b) => Math.round(Math.log(1 + Math.pow(1.35, b.level - mine.level)) / Math.log(1.35));
registerAct('sale_look', (s, id) => { const x = saleById(s, id); const fee = x && Math.round(x.ask * 0.01); if (!x || x.looked || s.person.money < fee) return null; s.person.money -= fee; x.looked = true; return { ok: true, title: 'The books', text: SNAGS[x.snag][0], stay: true }; });
registerAct('sale_offer', (s, id, pct, fold) => {
  const x = saleById(s, id);
  const p = s.person;
  if (!x || ![100, 90, 78].includes(pct) || usedThisYear(s, 'sale_' + id) || saleBlock(s, x, fold)) return null;
  const mine = fold ? foldInto(s, x) : null;
  if (fold && !mine) return null;
  const v = Math.round(x.ask * pct / 100);
  if (p.money < v) return null;
  markUsed(s, 'sale_' + id);
  if (!chance(pct === 100 ? 1 : (pct === 90 ? 0.55 : 0.25) + (p.stats.smarts - 50) / 400)) return { ok: false, title: 'No', text: pick(['They looked at the number, and then at each other, and then at the door.', 'She folded it up, and gave it back to you.', '"I have a dog that would offer more," he said. He may have.']) };
  p.money -= v;
  p.sales = p.sales.filter(q => q !== x);
  const b = x.biz;
  if (mine) {
    const up = foldLevels(mine, b); mine.level += up; if (!up) mine.boost += 2; mine.quality = clamp(Math.round((mine.quality * 2 + b.quality) / 3), 0, 100); mine.fame = clamp(mine.fame + 6, 0, 100); mine.morale = clamp(mine.morale - 7, 0, 100); mine.cash += b.cash; mine.invested += v; SNAGS[x.snag][1](mine);
    log(s, `You bought ${b.name} for ${fmtMoney(v)}, and made it part of ${mine.name}.`, 'milestone');
    return { ok: true, title: 'Two into one', text: `The old sign came down on a Friday. ${mine.name} is now level ${mine.level}. ${x.looked ? '' : SNAGS[x.snag][0]}` };
  }
  b.invested = v; b.isNew = true; SNAGS[x.snag][1](b); ensureTeam(b); p.biz.push(b); BIZ_OPEN = b.id;
  adjust(s, { happiness: 7, stress: 5 });
  log(s, `You bought ${b.name}, a ${BIZ_BY_ID[b.type].name.toLowerCase()}, for ${fmtMoney(v)}.`, 'milestone');
  return { ok: true, title: 'It is yours', text: `They showed you the fuse box, and the window that sticks, and then they stood on the pavement for a while. ${x.looked ? '' : SNAGS[x.snag][0]}` };
});
function renderSales(s) {
  if (s.person.prison) return '';
  return `<div class="card"><h2>Businesses for sale</h2><p class="small muted">Already open, with a name, a till and a secret. Look at the books first.</p><div class="opts">${salesOf(s).map(x => optionButton({ icon: BIZ_BY_ID[x.biz.type].icon, label: x.biz.name, desc: `${BIZ_BY_ID[x.biz.type].name}, level ${x.biz.level}. ${x.biz.last.profit < 0 ? 'It loses money.' : `It makes ${shortMoney(x.biz.last.profit)} a year.`}`, fx: [[fmtMoney(x.ask), 'cost'], ...(foldInto(s, x) ? [['Fits one of yours']] : [])], act: 'popup_open', args: ['sale', x.id] })).join('') || '<p class="muted">Nothing is for sale this year.</p>'}</div></div>`;
}

/* ---------------- Investors, before the exchange ---------------- */

// [label, icon, share, price x value, years, level, line, yes, no]
const ROUNDS = {
  friends: ['Friends and family', '🫶', 5, 1.1, 0, 1, 'They believe in you. That is the frightening part.', 'Your aunt has put in her bathroom money.', 'Your aunt has read the plan. She asked very good questions.'],
  angel: ['An angel investor', '😇', 12, 1.15, 1, 1, 'She was in your business before you were.', 'She wrote the cheque on her knee, and has rung every Sunday since.', 'She said to come back when it was real.'],
  venture: ['Venture capital', '🚀', 20, 1.35, 2, 3, 'They wear soft shoes, and would like it to be a hundred times bigger.', 'They have put in the money, and a beanbag.', 'They said that they loved it. It means no.'],
  equity: ['Private equity', '🧊', 30, 1.2, 4, 4, 'They have never lost money, and never remembered a birthday.', 'A man called Grant now has a desk.', 'Grant did not finish his coffee.']
};
function roundBlock(s, b, k) {
  const r = ROUNDS[k];
  if (s.person.prison) return 'Not from prison.';
  if (b.listed) return 'You are on the exchange. Sell new shares there.';
  if ((b.rounds || []).some(x => x.k === k)) return 'They are in already.';
  if (b.years < r[4]) return `Needs ${r[4]} year${r[4] > 1 ? 's' : ''} of trading.`;
  if (b.level < r[5]) return `Needs level ${r[5]}.`;
  if (b.own * (100 - r[2]) / 100 < 40) return 'You would not own enough of it.';
  return usedThisYear(s, 'round_' + b.id) ? 'One a year.' : null;
}
// A dollar in the till is worth a dollar, whatever anybody thinks of the rest.
const priced = (b, x) => { const c = Math.max(0, b.cash); return Math.max(0, bizValue(b) - c) * x + c; };
const roundCash = (b, k) => Math.round(priced(b, ROUNDS[k][3]) * ROUNDS[k][2] / 100);
registerPopup('rounds', (s, id) => { const b = bizById(s, id); return b && { title: `Money for ${b.name}`, icon: '💸', text: 'It goes into the till, not to you. They own a piece of it for ever, or until you buy them out.', options: Object.entries(ROUNDS).map(([k, r]) => ({ label: r[0], icon: r[1], desc: r[6], fx: [[`Till +${fmtMoney(roundCash(b, k))}`], [`They own ${r[2]}%`, 'cost']], act: 'round_go', args: [id, k], locked: roundBlock(s, b, k) })) }; });
registerAct('round_go', (s, id, k) => {
  const b = bizById(s, id);
  if (!b || !ROUNDS[k] || roundBlock(s, b, k)) return null;
  const r = ROUNDS[k];
  markUsed(s, 'round_' + id);
  if (!chance(clamp(0.35 + b.fame / 260 + b.quality / 300 + (s.person.stats.smarts - 50) / 250 + (b.last && b.last.profit > 0 ? 0.12 : -0.1) - (k === 'friends' ? -0.25 : 0), 0.1, 0.95))) return { ok: false, title: 'Not this time', text: r[8] };
  const v = roundCash(b, k);
  b.cash += v; b.own = own1(b.own * (100 - r[2]) / 100); b.rounds = (b.rounds || []).concat({ k, who: r[0], pct: r[2] }); b.fame = clamp(b.fame + 4, 0, 100);
  log(s, `${r[0]} put ${fmtMoney(v)} into ${b.name}. You own ${b.own}%.`, 'money');
  return { ok: true, title: 'The money is in', text: `${r[7]} The till has ${fmtMoney(v)} more in it.` };
});
const outCost = b => Math.round(bizCap(b) * (100 - b.own) / 100 * 1.3);
registerAct('round_out', (s, id) => {
  const b = bizById(s, id);
  if (!b || b.own >= 100 || s.person.prison || s.person.money < outCost(b)) return null;
  const v = outCost(b);
  const was = b.listed;
  s.person.money -= v; b.invested += v; b.own = 100; b.rounds = []; b.listed = false; b.pub = null; b.prep = {};
  log(s, was ? `You took ${b.name} off the exchange for ${fmtMoney(v)}. It is all yours.` : `You bought the others out of ${b.name} for ${fmtMoney(v)}.`, 'milestone');
  return { ok: true, title: 'All of it, again', text: was ? 'The little letters went off the screen. Nobody will ever ask you about a quarter again.' : 'You shook hands with all of them. One of them has asked to keep the mug.' };
});

/* ---------------- Getting ready to list ---------------- */

const LEAD_BANKS = { big: ['Goldman Sachs', 7, 32, 'Seven in every hundred. Nine people in very good coats.'], mid: ['HSBC', 5, 22, 'Five in every hundred. One of them remembers your name.'], small: ['A small bank by the river', 2, 10, 'Two in every hundred. He will do it himself, on Sunday.'] };
// [label, icon, line, cost as a share of sales, readiness, text]
const PREP = {
  books: ['Three years of clean books', '📚', 'Auditors. They open every drawer.', 0.015, 24, 'They found nine dollars. They have written four pages about the nine dollars.'],
  board: ['A proper board', '🪑', 'People who are allowed to tell you that you are wrong.', 0.02, 22, 'One of them told you, within a minute.'],
  tour: ['The roadshow', '✈️', 'Eleven cities, nine days, one story.', 0.02, 22, 'By the end you believed it as well.']
};
function readiness(b) { const q = b.prep || {}; return Math.min(100, Object.keys(PREP).reduce((t, k) => t + (q[k] ? PREP[k][4] : 0), 0) + (q.bank ? LEAD_BANKS[q.bank][2] : 0)); }
const prepCost = (b, k) => Math.round((b.last ? b.last.sales : bizCosts(b)) * PREP[k][3]);
registerAct('ipo_prep', (s, id, k) => {
  const b = bizById(s, id);
  if (!b || !PREP[k] || b.listed || (b.prep || {})[k] || b.cash < prepCost(b, k) || (k === 'tour' && !(b.prep || {}).bank)) return null;
  b.cash -= prepCost(b, k); b.prep = Object.assign({}, b.prep, { [k]: true });
  if (k === 'tour') adjust(s, { stress: 5 });
  return { ok: true, title: PREP[k][0], text: `${PREP[k][5]} You are ${readiness(b)}% ready.` };
});
registerPopup('ipo_bank', (s, id) => { const b = bizById(s, id); return b && { title: 'Who will sell it?', icon: '🏦', options: Object.entries(LEAD_BANKS).map(([k, x]) => ({ label: x[0], desc: x[3], fx: [[`${x[1]}% of the money`, 'cost'], [`Readiness +${x[2]}`]], act: 'ipo_lead', args: [id, k] })) }; });
registerAct('ipo_lead', (s, id, k) => { const b = bizById(s, id); if (!b || b.listed || !LEAD_BANKS[k]) return null; b.prep = Object.assign({}, b.prep, { bank: k }); return { ok: true, title: LEAD_BANKS[k][0], text: `They sent a cake, with your name on it, nearly right. You are ${readiness(b)}% ready.` }; });
const IPO_PRICE = { low: ['Low', 0.86, 'It will jump on the first day, and they will love you.'], fair: ['Fair', 1, 'What it is worth, more or less.'], high: ['High', 1.24, 'If they believe you.'] };
const ipoMult = b => 1.05 + readiness(b) * 0.006;
const ipoOdds = (b, pr) => (pr === 'low' ? 0.97 : pr === 'fair' ? 0.72 + readiness(b) / 400 : 0.2 + readiness(b) / 165);
const ipoCash = (s, b, v, pr) => Math.round(priced(b, ipoMult(b) * IPO_PRICE[pr][1] * economyFactor(s)) * b.own / 100 * v / 100 * (1 - (b.prep && b.prep.bank ? LEAD_BANKS[b.prep.bank][1] : 6) / 100));
registerPopup('ipo_size', (s, id) => { const b = bizById(s, id); return b && { title: `How much of ${b.name}?`, icon: '🔔', text: `You own ${b.own}%. You are ${readiness(b)}% ready.`, options: [10, 20, 40].map(v => ({ label: `Sell ${v}% of what you own`, desc: `You would keep ${own1(b.own * (100 - v) / 100)}%.`, fx: [[`About ${fmtMoney(ipoCash(s, b, v, 'fair'))}`]], act: 'popup_open', args: ['ipo_price', id, v], locked: floatBlocker(b) })) }; });
registerPopup('ipo_price', (s, id, v) => { const b = bizById(s, id); return b && { title: 'At what price?', icon: '🔔', options: Object.entries(IPO_PRICE).flatMap(([k, x]) => ['me', 'till'].map(to => ({ label: `${x[0]}, ${to === 'me' ? 'money to you' : 'money to the business'}`, desc: `${x[2]} ${oddsWord(ipoOdds(b, k))}.`, fx: [[fmtMoney(ipoCash(s, b, v, k))]], act: 'corp_ipo', args: [id, v, k, to] }))) }; });
registerAct('corp_ipo', (s, id, v, pr, to) => {
  v = [10, 20, 40].includes(v) ? v : 40; pr = IPO_PRICE[pr] ? pr : 'fair';
  const b = bizById(s, id);
  if (!b || floatBlocker(b)) return null;
  const well = chance(ipoOdds(b, pr));
  const got = Math.round(ipoCash(s, b, v, pr) * (well ? 1 : 0.6));
  b.own = own1(b.own * (100 - v) / 100);
  b.listed = true; b.fame = clamp(b.fame + 15, 0, 100);
  b.pub = { mood: well ? (pr === 'low' ? 80 : pr === 'fair' ? 62 : 50) : 24, promise: 'fair', was: b.last.profit, hist: [], bid: null };
  if (to === 'till') b.cash += got; else s.person.money += got;
  b.pub.hist = [sharePrice(b)];
  adjust(s, { happiness: well ? 12 : 3, stress: 6 });
  log(s, `${b.name} went public. ${v}% of your share sold for ${fmtMoney(got)}.`, 'milestone');
  return { ok: true, title: 'You rang the bell', text: well ? `It was heavier than it looked. ${fmtMoney(got)}, and four thousand new people who want to know how you are.` : `It was heavier than it looked. The price fell before the sound had stopped. ${fmtMoney(got)}, and a very quiet lunch.` };
});

/* ---------------- Life on the exchange ---------------- */

// What the market says it is worth: the business, times the mood.
function bizCap(b) { return Math.round(b.pub ? priced(b, 0.8 + b.pub.mood / 125) : bizValue(b)); }
const sharePrice = b => Math.round(bizCap(b) / SHARES_OUT * 100) / 100;
const shareText = b => `$${sharePrice(b).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const PROMISES = { low: ['Promise little', 0, 7, -5, 'About the same as last year. You said it very quietly.'], fair: ['Promise a good year', 0.07, 13, -10, 'A little more than last year.'], bold: ['Promise the moon', 0.2, 24, -22, 'You said a number, and somebody gasped.'] };
// [label, icon, line]
const PUB_ACTS = { buyback: ['Buy back shares', '🧲', 'The till buys 5% of the company, and tears it up. You own more of what is left.'], issue: ['Sell new shares', '🖨️', 'One new share for every ten. The till fills, and everybody owns a little less.'], special: ['Pay a special dividend', '🎁', 'A quarter of the till, to everybody who owns a piece.'], sell: ['Sell some of your own', '💼', 'A tenth of what you own. They will notice.'], agm: ['Hold the yearly meeting', '🍪', 'Four hundred people. They come for the biscuits, and one of them has a question.'], analyst: ['Have lunch with the analysts', '🥗', 'They eat very little, and write down everything.'] };
function pubBlock(s, b, k) {
  if (s.person.prison) return 'Not from prison.';
  if (usedThisYear(s, `pub_${b.id}_${k}`)) return 'Done this year.';
  if (k === 'buyback') return b.own >= 100 ? 'It is all yours.' : b.cash < bizCap(b) * 0.05 ? `Needs ${fmtMoney(bizCap(b) * 0.05)} in the till.` : null;
  if (k === 'special') return b.cash < 4000 ? 'The till is empty.' : null;
  if (k === 'issue' || k === 'sell') return b.own < 6 ? 'You have hardly any left.' : null;
  return null;
}
registerAct('pub_do', (s, id, k) => {
  const b = bizById(s, id);
  if (!b || !b.pub || !PUB_ACTS[k] || pubBlock(s, b, k)) return null;
  markUsed(s, `pub_${id}_${k}`);
  const q = b.pub;
  const cap = bizCap(b);
  const mood = d => { q.mood = clamp(q.mood + d, 0, 100); };
  if (k === 'buyback') { b.cash -= Math.round(cap * 0.05); b.own = own1(Math.min(100, b.own / 0.95)); mood(6); return { ok: true, title: 'Bought back', text: `You now own ${b.own}%, without having done anything at all.` }; }
  if (k === 'issue') { const v = Math.round(cap * 0.1 * 0.97); b.cash += v; b.own = own1(b.own / 1.1); mood(-8); return { ok: true, title: 'New shares', text: `${fmtMoney(v)} for the till. You own ${b.own}%.` }; }
  if (k === 'special') { const v = Math.round(b.cash * 0.25); b.cash -= v; const mine = Math.round(v * b.own / 100 * 0.8); s.person.money += mine; mood(9); log(s, `${b.name} paid a special dividend. ${fmtMoney(mine)} was yours, after tax.`, 'money'); return { ok: true, title: 'A present for everybody', text: `${fmtMoney(mine)} for you, after tax. The others have sent flowers.` }; }
  if (k === 'sell') { const pct = b.own * 0.1; const v = Math.round(cap * pct / 100 * 0.98); const tax = Math.round(v * 0.18); s.person.money += v - tax; b.own = own1(b.own - pct); mood(-7); log(s, `You sold some of your shares in ${b.name} for ${fmtMoney(v)}.`, 'money'); return { ok: true, title: 'Sold', text: `${fmtMoney(v)}, less ${fmtMoney(tax)} in tax. A newspaper would like to know what you know.` }; }
  const good = chance(0.55 + (s.person.stats.smarts - 50) / 200 + (b.last && b.last.profit > 0 ? 0.12 : -0.15));
  mood(good ? (k === 'agm' ? 9 : 11) : -8);
  return { ok: true, title: PUB_ACTS[k][0], text: k === 'agm' ? (good ? 'An old man stood up, and said that he had bought one share in 1974, and that he was pleased.' : 'An old man stood up. He had graphs.') : good ? 'They have written "Buy". One of them used an exclamation mark.' : 'They have written "Hold". It does not mean hold.' };
});
registerAct('pub_promise', (s, id, k) => { const b = bizById(s, id); if (!b || !b.pub || !PROMISES[k] || s.person.prison) return null; b.pub.promise = k; return { ok: true, title: PROMISES[k][0], text: PROMISES[k][4], stay: true }; });
registerPopup('pub_bid', (s, id) => {
  const b = bizById(s, id);
  const d = b && b.pub && b.pub.bid;
  if (!d) return null;
  const v = Math.round(d.price * b.own / 100);
  return { title: `A bid for ${b.name}`, icon: '🦈', text: `${d.who} would like to buy all of it, for ${fmtMoney(d.price)}. That is ${d.over}% more than the market says. ${b.own > 50 ? 'You own more than half. It is up to you.' : 'You do not own half of it. The others may say yes without you.'}`, options: [
    { label: 'Take the money', icon: '💰', fx: [[`${fmtMoney(v)} for your ${b.own}%`]], act: 'bid_do', args: [id, 'yes'] }, { label: 'Ask for more', icon: '☝️', desc: 'They may go up. They may go away.', act: 'bid_do', args: [id, 'more'], locked: d.asked ? 'You have asked.' : null }, { label: 'Say no', icon: '✋', desc: b.own > 50 ? 'Politely.' : 'And ask the others to say no as well.', act: 'bid_do', args: [id, 'no'] }] };
});
// Everything of yours in it, for cash.
function cashOut(s, b, price, line, how) {
  const got = Math.round(price * b.own / 100);
  const tax = Math.round(Math.max(0, got - b.invested) * 0.18);
  s.person.money += got - tax;
  s.person.biz = s.person.biz.filter(x => x !== b);
  rememberBiz(s, b, how || 'bid', got - tax);
  log(s, `${line} Your ${b.own}% came to ${fmtMoney(got)}, less ${fmtMoney(tax)} in tax.`, 'milestone');
  return got - tax;
}
registerAct('bid_do', (s, id, k) => {
  const b = bizById(s, id);
  const d = b && b.pub && b.pub.bid;
  if (!d) return null;
  if (k === 'yes') { const v = cashOut(s, b, d.price, `${d.who} bought ${b.name}.`); adjust(s, { happiness: 10, stress: -10 }); return { ok: true, title: 'Sold', text: `${fmtMoney(v)}, after tax. They have changed the font.` }; }
  if (k === 'more') { if (d.asked) return null; d.asked = true; if (chance(0.5)) { d.over += 12; d.price = Math.round(d.price * 1.1); return { ok: true, title: 'They went up', text: `${fmtMoney(d.price)}. He said it without breathing.`, stay: true }; } b.pub.bid = null; return { ok: true, title: 'They have gone', text: 'They have bought somebody else. You saw it on the news, in the bath.' }; }
  b.pub.bid = null;
  if (b.own <= 50 && !chance(0.25 + b.pub.mood / 140 + b.own / 200)) { const v = cashOut(s, b, d.price, `The other owners of ${b.name} sold it to ${d.who}.`); adjust(s, { happiness: -8 }); return { ok: true, title: 'They said yes without you', text: `You stood up and spoke for nine minutes. They clapped, and then they voted. ${fmtMoney(v)}, after tax.` }; }
  b.pub.mood = clamp(b.pub.mood + 4, 0, 100);
  return { ok: true, title: 'No', text: 'You wrote "no, thank you", and underlined the "thank you".' };
});
function yearListed(s, b) {
  b.isNew = false;
  if (!s.person.biz.includes(b) || !b.listed) return;
  const q = b.pub || (b.pub = { mood: 50, promise: 'fair', was: b.last ? b.last.profit : 0, hist: [], bid: null });
  const pr = PROMISES[q.promise];
  const need = q.was + Math.max(Math.abs(q.was), bizCosts(b) * 0.02) * pr[1];
  const beat = b.last.profit >= need;
  q.mood = clamp(Math.round(q.mood * 0.9 + 5 + (beat ? pr[2] : pr[3]) + (economyFactor(s) - 1) * 40), 0, 100);
  q.was = b.last.profit;
  q.hist.push(sharePrice(b)); if (q.hist.length > 16) q.hist.shift();
  log(s, `${b.name} ${beat ? 'did what you had promised' : 'did not do what you had promised'}. A share is ${shareText(b)}.`, 'money');
  if (b.own < 50 && q.mood < 14 && chance(0.5)) { cashOut(s, b, bizCap(b), `The owners of ${b.name} voted you out.`, 'voted'); adjust(s, { happiness: -14, stress: 6 }); return; }
  if (q.bid) { q.bid = null; }
  else if (chance(0.13)) { const over = rand(12, 48); q.bid = { who: `${pick(CORP_A)} ${pick(['Capital', 'Partners', 'Holdings'])}`, over, price: Math.round(bizCap(b) * (1 + over / 100)) }; log(s, `${q.bid.who} have made a bid for ${b.name}.`, 'money'); }
}
function renderBizOwners(b) {
  const s = G;
  const bar = [['You', b.own], ...(b.listed ? [] : (b.rounds || []).map(r => [r.who, null])), ...(b.own < 100 ? [[b.listed ? 'Everybody else' : 'Others', own1(100 - b.own)]] : [])];
  const who = bar.filter(x => x[1] !== null).map(x => kvRow(x[0], `${x[1]}%`)).join('') + ((b.rounds || []).length ? kvRow('Who came in', b.rounds.map(r => r.who).join(', ')) : '');
  if (b.listed) {
    if (!b.pub) b.pub = { mood: 50, promise: 'fair', was: b.last ? b.last.profit : 0, hist: [sharePrice(b)], bid: null };
    const q = b.pub;
    return `${q.bid ? `<div class="opts">${optionButton({ label: `${q.bid.who} have made a bid`, icon: '🦈', desc: `${fmtMoney(q.bid.price)}. It waits until the end of the year.`, act: 'popup_open', args: ['pub_bid', b.id] })}</div>` : ''}
      ${kvRow('A share', shareText(b))}${kvRow('All of it', fmtMoney(bizCap(b)))}${who}${statBar('How the market feels', q.mood)}
      <p class="eyebrow" style="margin-top:12px">What you tell them about this year</p><div class="chip-row">${Object.entries(PROMISES).map(([k, x]) => `<button class="chip ${q.promise === k ? 'on' : ''}" ${actAttr('pub_promise', b.id, k)}>${x[0]}</button>`).join('')}</div><p class="small muted">Beat it and the price goes up. Miss it and it does not. ${b.own < 50 ? 'You own less than half. If they are unhappy enough, they can vote you out.' : ''}</p>
      <div class="opts">${Object.entries(PUB_ACTS).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], act: 'pub_do', args: [b.id, k], locked: pubBlock(s, b, k) })).join('')}${optionButton({ label: 'Take it off the exchange', icon: '🚪', desc: 'Buy all of the others out, at almost a third over the price.', fx: [[fmtMoney(outCost(b)), 'cost']], act: 'round_out', args: [b.id], locked: s.person.money < outCost(b) ? `Needs ${fmtMoney(outCost(b))}.` : null })}</div>`;
  }
  const q = b.prep || {};
  const wait = floatBlocker(b);
  return `${who}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Find an investor', icon: '💸', desc: 'Friends, an angel, venture capital, private equity.', act: 'popup_open', args: ['rounds', b.id] })}${b.own < 100 ? optionButton({ label: 'Buy the others out', icon: '🤝', fx: [[fmtMoney(outCost(b)), 'cost']], act: 'round_out', args: [b.id], locked: s.person.money < outCost(b) ? `Needs ${fmtMoney(outCost(b))}.` : null }) : ''}</div>
    <p class="eyebrow" style="margin-top:14px">Going public</p>${statBar('Ready', readiness(b))}<p class="small muted">${wait ? wait : 'You can list now. The readier you are, the more they pay.'}</p>
    <div class="opts">${Object.entries(PREP).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], fx: [[fmtMoney(prepCost(b, k)), 'cost'], [`Readiness +${x[4]}`]], act: 'ipo_prep', args: [b.id, k], locked: q[k] ? 'Done.' : k === 'tour' && !q.bank ? 'Choose a bank first.' : b.cash < prepCost(b, k) ? `Needs ${fmtMoney(prepCost(b, k))} in the till.` : null })).join('')}
      ${optionButton({ label: q.bank ? `Your bank: ${LEAD_BANKS[q.bank][0]}` : 'Choose a bank', icon: '🏦', desc: 'They sell it for you, and keep a piece.', act: 'popup_open', args: ['ipo_bank', b.id] })}${optionButton({ label: 'Ring the bell', icon: '🔔', desc: 'Choose how much to sell, at what price, and where the money goes.', act: 'popup_open', args: ['ipo_size', b.id], locked: wait })}</div>`;
}

/* ---------------- Other people's companies ---------------- */

const corpEq = c => Math.max(0, c.value - (c.debt || 0));
// What is under the carpet: a percentage of its value, found out when it is yours.
function hidOf(c) { if (c.hid === undefined) c.hid = chance(0.45) ? 0 : chance(0.5) ? rand(4, 14) : -rand(4, 16); return c.hid; }
const lookCost = c => Math.round(clamp(c.value * 0.002, 2000, 25000000));
const hidText = h => (h > 0 ? `It is worth more than anybody thinks. About ${h}% more.` : h < 0 ? `The order book is thinner than it looks. It is worth about ${-h}% less.` : 'It is what it says it is. That is rarer than you would think.');
function tookControl(s, c) { const h = hidOf(c); c.hid = 0; if (!h) return; c.value = Math.round(c.value * (1 + h / 100)); if (!c.looked) corpNews(s, `${c.name}, up close: ${hidText(h).toLowerCase()}`); }
registerAct('corp_look', (s, id) => { const c = companyById(s, id); if (!c || c.looked || c.stake > 50 || s.person.money < lookCost(c)) return null; s.person.money -= lookCost(c); c.looked = true; return { ok: true, title: 'A long look', text: hidText(hidOf(c)), stay: true }; });
registerPopup('corp_counter', (s, id) => { const c = companyById(s, id); if (!c || !c.counter) return null; const v = Math.round(c.value * (1 + c.counter / 100) * (100 - c.stake) / 100); return { title: 'They did not say no', icon: '🤝', text: `${c.boss.name} wrote a number on a napkin, and turned it round.`, options: [{ label: 'Pay it', fx: [[fmtMoney(v), 'cost']], act: 'corp_meet', args: [id, true], locked: s.person.money < v ? `Needs ${fmtMoney(v)}. You have ${fmtMoney(s.person.money)}.` : null }, { label: 'Stand up, slowly', desc: 'One time in three they ask you to sit down again.', act: 'corp_meet', args: [id, false] }] }; });
registerAct('corp_meet', (s, id, yes) => {
  const c = companyById(s, id);
  if (!c || !c.counter) return null;
  const n = yes ? c.counter : Math.round(c.counter * 0.7);
  const v = Math.round(c.value * (1 + n / 100) * (100 - c.stake) / 100);
  c.counter = 0;
  if (!yes && (!chance(0.34) || s.person.money < v)) return { ok: false, title: 'You left', text: 'You got as far as the lift. Nobody came.' };
  const err = buyStake(s, c, 100 - c.stake, v);
  if (err) return { ok: false, text: err };
  corpNews(s, `${c.name} agreed to your offer.`); log(s, `You bought ${c.name} for ${fmtMoney(v)}.`, 'milestone');
  return { ok: true, title: 'It is yours', text: yes ? 'You kept the napkin.' : `"Wait," they said. ${fmtMoney(v)}. You had already pressed the button for the lift.` };
});
// A buyout with borrowed money. The company owes it, not you.
const lboPrice = c => Math.round((c.asking || c.value * 1.32) * (100 - c.stake) / 100);
function lboBlock(s, c) { if (standing(s) < 40) return `Needs a standing of 40. Yours is ${standing(s)}.`; if (s.person.bank.credit < 640) return `Needs a credit score of 640. Yours is ${Math.round(s.person.bank.credit)}.`; if (usedThisYear(s, 'lbo_' + c.id)) return 'Once a year.'; const v = Math.round(lboPrice(c) * 0.35); return s.person.money < v ? `Needs ${fmtMoney(v)}. You have ${fmtMoney(s.person.money)}.` : null; }
registerAct('corp_lbo', (s, id) => {
  const c = companyById(s, id);
  if (!c || c.stake > 50 || lboBlock(s, c)) return null;
  markUsed(s, 'lbo_' + id);
  const price = lboPrice(c);
  if (!c.asking && !chance(clamp(0.5 - c.trend / 40 + (c.seats || 0) * 0.1, 0.1, 0.85))) return { ok: false, title: 'No', text: 'They have seen this done before. They have seen what was left.' };
  if (regulatorBlocks(s, c)) return { ok: false, title: 'Blocked', text: 'The bankers said yes. The regulator did not.' };
  const err = buyStake(s, c, 100 - c.stake, Math.round(price * 0.35));
  if (err) return { ok: false, text: err };
  c.debt = (c.debt || 0) + Math.round(price * 0.65);
  adjust(s, { stress: 10 });
  corpNews(s, `You bought ${c.name}, mostly with other people's money.`); log(s, `You bought ${c.name} with borrowed money. It owes ${fmtMoney(c.debt)}.`, 'milestone');
  return { ok: true, title: 'It bought itself', text: `You put in a third. The banks put in the rest, and ${c.name} will be paying them back for a long time.` };
});
registerAct('corp_repay', (s, id, share) => { const c = companyById(s, id); if (!c || !c.debt || c.stake <= 50) return null; const v = Math.min(c.debt, Math.round(c.debt * (share >= 1 ? 1 : 0.25))); if (s.person.money < v) return null; s.person.money -= v; c.debt -= v; c.paid += v; return { ok: true, title: 'Paid down', text: c.debt ? `It still owes ${fmtMoney(c.debt)}.` : 'It does not owe anybody anything. The banks have stopped sending wine.' }; });

// Seats at the table, for people who own a piece of it.
function seatBlock(s, c) { if ((c.seats || 0) >= 3) return 'You have three. There are only nine.'; if (c.stake < 5) return 'Needs 5% of the shares.'; return usedThisYear(s, 'seat_' + c.id) ? 'Once a year.' : null; }
registerAct('corp_seat', (s, id) => {
  const c = companyById(s, id);
  if (!c || !c.listed || c.stake > 50 || seatBlock(s, c)) return null;
  markUsed(s, 'seat_' + id);
  if (!chance(clamp(0.2 + c.stake * 0.017 + standing(s) / 260 + (c.trend < 0 ? 0.12 : 0), 0.1, 0.92))) return { ok: false, title: 'Not elected', text: 'You wrote to eleven thousand people. Some of them wrote back. It was mostly about the weather.' };
  c.seats = (c.seats || 0) + 1; corpNews(s, `You won a seat on the board of ${c.name}.`);
  return { ok: true, title: `Seat ${c.seats} of nine`, text: 'It is a very good chair. There was a small dish of mints, and a silence.' };
});
const PRESS = { pay: ['Demand a dividend', '💵', 'They have so much of it, lying about.'], boss: ['Move the chief executive on', '🚪', 'With a warm speech.'], sale: ['Push them to sell the whole thing', '🏷️', 'To you, for instance.'] };
registerAct('corp_press', (s, id, k) => {
  const c = companyById(s, id);
  if (!c || !PRESS[k] || c.stake > 50 || (c.seats || 0) < 2 || usedThisYear(s, 'press_' + id)) return null;
  markUsed(s, 'press_' + id);
  if (!chance(0.3 + c.seats * 0.12 + c.stake / 200)) return { ok: false, title: 'Seven to two', text: 'You were one of the two.' };
  if (k === 'pay') { const v = Math.round(c.value * 0.03 * c.stake / 100 * 0.8); s.person.money += v; c.value = Math.round(c.value * 0.97); log(s, `${c.name} paid a special dividend. ${fmtMoney(v)} was yours.`, 'money'); return { ok: true, title: 'Five to four', text: `${fmtMoney(v)} for you, after tax.` }; }
  if (k === 'boss') { const g = pick(['male', 'female']); const old = c.boss.name; c.boss = { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, style: pick(['steady', 'cutter', 'builder', 'fixer']), skill: rand(55, 95) }; return { ok: true, title: 'Five to four', text: `${old} is going to spend more time with the boat. ${c.boss.name} starts on Monday.` }; }
  c.asking = Math.round(c.value * 1.08); return { ok: true, title: 'Six to three', text: `It is for sale, at ${fmtMoney(c.asking)}. You are looking at your papers.` };
});

/* What the owner can do with it: three a year, each once.
   [label, icon, line, chance, [value %, margin, karma, trend] if it works, if not, text, text] */
const CORP_MOVES = {
  product: ['Launch something new', '🎁', 'It has been in a locked room for two years.', 0.55, [9, 0.5, 0, 2], [-5, -0.5, 0, 0], 'There was a queue. There is a picture of the queue, in the lobby.', 'It is back in the locked room.'],
  research: ['Pay for research', '🔬', 'Nobody will thank you until you have gone.', 0.7, [4, 0, 1, 3], [-2, 0, 0, 0], 'They have made it a third smaller. They would not say what it was.', 'They have learned a great deal about what it is not.'],
  abroad: ['Open abroad', '🌏', 'Somewhere with nine hundred million people, and different plugs.', 0.5, [12, 0, 0, 2], [-8, -1, 0, -1], 'They love it there. They eat it with a spoon.', 'The name means something. You should have asked about the name.'],
  cut: ['Cut the costs', '✂️', 'You have a list. It has people on it.', 0.75, [3, 2.5, -6, -1], [-3, 0.5, -7, -2], 'Profits are up. The canteen is very quiet.', 'You have cut the person who knew how it worked.'],
  train: ['Look after the staff', '🧑‍🏫', 'Training, a nursery, a roof garden.', 0.85, [3, 0.5, 5, 1], [-1, -0.5, 2, 0], 'People have begun to say "we".', 'There are bees in the roof garden.'],
  brand: ['A very large campaign', '📣', 'It is one word, on a bus, in nineteen countries.', 0.62, [7, -0.5, 0, 1], [-4, -1, 0, 0], 'Children are drawing it.', 'Nobody knows what the word means. Nor do you.'],
  green: ['Make it clean', '🌱', 'All of it. Even the chimney.', 0.75, [3, -0.5, 8, 1], [-3, -1, 4, 0], 'There is a kingfisher behind the factory.', 'It cost twice as much, and the kingfisher has not come.'],
  factory: ['Build a new factory', '🏗️', 'You will wear a hat, and hold a spade.', 0.65, [8, 1, 0, 1], [-7, 0, 0, -1], 'It hums. Four thousand people have work.', 'It is on a slope.'],
  small: ['Buy a small clever rival', '🐟', 'Before it is a large one.', 0.6, [8, 0, -1, 2], [-5, -0.5, 0, 0], 'They have brought a dog, and nine good ideas.', 'The clever ones left on the Monday. You own the dog.'],
  division: ['Sell off a part of it', '🧱', 'The part that makes the other thing.', 0.8, [-6, 2, 0, 0], [-9, 0.5, 0, 0], 'It is smaller, and it breathes better.', 'It turns out that everything went through that part.']
};
const corpLeft = (s, c) => 3 - ((s.groupUsed && s.groupUsed['corp_' + c.id]) || 0);
registerPopup('corp_moves', (s, id) => { const c = companyById(s, id); if (!c || c.stake <= 50) return null; const n = corpLeft(s, c); return { title: `Run ${c.name}`, icon: '🗂️', text: n > 0 ? `${n} of 3 big things left this year.` : 'That is enough for one year.', options: Object.entries(CORP_MOVES).map(([k, m]) => ({ label: m[0], icon: m[1], desc: `${m[2]} ${oddsWord(m[3])}.`, fx: [[`Value ${m[4][0] > 0 ? '+' : ''}${m[4][0]}%`, m[4][0] < 0 ? 'down' : ''], ...(m[4][1] ? [[`Margin ${m[4][1] > 0 ? '+' : ''}${m[4][1]}`, m[4][1] < 0 ? 'down' : '']] : []), ...(m[4][2] ? [[`Karma ${m[4][2] > 0 ? '+' : ''}${m[4][2]}`, m[4][2] < 0 ? 'down' : '']] : [])], act: 'corp_move', args: [id, k], locked: usedThisYear(s, `cm_${id}_${k}`) ? 'Done this year.' : n <= 0 ? 'Next year.' : null })) }; });
registerAct('corp_move', (s, id, k) => {
  const c = companyById(s, id);
  const m = CORP_MOVES[k];
  if (!c || !m || c.stake <= 50 || s.person.prison || usedThisYear(s, `cm_${id}_${k}`) || corpLeft(s, c) <= 0) return null;
  markUsed(s, `cm_${id}_${k}`); s.groupUsed['corp_' + id] = (s.groupUsed['corp_' + id] || 0) + 1;
  const ok = chance(clamp(m[3] + (c.boss.skill - 60) / 250 + (s.person.stats.smarts - 50) / 400, 0.1, 0.95));
  const e = ok ? m[4] : m[5];
  c.value = Math.max(20000, Math.round(c.value * (1 + e[0] / 100))); c.margin = clamp(own1(c.margin + e[1]), -6, 24); c.trend = clamp(c.trend + e[3], -14, 16); if (e[2]) adjust(s, { karma: e[2] });
  corpNews(s, `${c.name}: ${m[0].toLowerCase()}. ${ok ? 'It worked.' : 'It did not work.'}`);
  return { ok: true, title: m[0], text: `${ok ? m[6] : m[7]} It is worth ${fmtMoney(c.value)}.`, stay: true };
});

const mergeWith = (s, c) => controlled(s).filter(x => x !== c && BIZ_BY_ID[x.type].industry === BIZ_BY_ID[c.type].industry);
registerPopup('corp_merge', (s, id) => { const c = companyById(s, id); return c && c.stake > 50 ? { title: `Merge ${c.name} with`, icon: '🧩', text: 'Two canteens, one letterhead.', options: mergeWith(s, c).map(x => ({ label: x.name, fx: [[fmtMoney(x.value), 'cost']], desc: 'The larger one keeps its name.', act: 'corp_join', args: [id, x.id] })) } : null; });
registerAct('corp_join', (s, id, other) => {
  let a = companyById(s, id); let b = companyById(s, other);
  if (!a || !b || !mergeWith(s, a).includes(b) || usedThisYear(s, 'merge')) return null;
  markUsed(s, 'merge');
  if (a.scale !== 'local' && b.scale !== 'local' && chance(0.25)) return { ok: false, title: 'Blocked', text: 'The regulator has drawn an octopus, and has shown it to you.' };
  if (b.value > a.value) [a, b] = [b, a];
  const well = chance(0.68);
  const eq = corpEq(a) + corpEq(b);
  const stake = eq > 0 ? (corpEq(a) * a.stake + corpEq(b) * b.stake) / eq : a.stake;
  a.value = Math.round((a.value + b.value) * (well ? 1.08 : 0.92)); a.debt = (a.debt || 0) + (b.debt || 0); a.stake = clamp(own1(stake), 51, 100); a.paid += b.paid; a.listed = a.listed || b.listed;
  s.corp.companies = s.corp.companies.filter(x => x !== b);
  corpNews(s, `${b.name} became part of ${a.name}.`); log(s, `You merged ${b.name} into ${a.name}.`, 'milestone');
  return { ok: true, title: 'One company', text: well ? `They had been buying the same paper clips. ${a.name} is worth ${fmtMoney(a.value)}.` : `They will not use each other's kettle. ${a.name} is worth ${fmtMoney(a.value)}.` };
});
registerAct('corp_list', (s, id, v) => {
  const c = companyById(s, id);
  if (!c || c.listed || c.stake <= 50 || ![20, 40].includes(v)) return null;
  const pts = own1(c.stake * v / 100);
  const got = Math.round(corpEq(c) * pts / 100 * (1.05 + rand(0, 25) / 100) * economyFactor(s) * 0.94);
  const tax = Math.round(Math.max(0, got - c.paid * v / 100) * 0.18);
  c.paid = Math.round(c.paid * (100 - v) / 100); c.stake = own1(c.stake - pts); c.listed = true; s.person.money += got - tax;
  corpNews(s, `${c.name} went public.`); log(s, `You put ${c.name} on the exchange, and sold ${pts}% for ${fmtMoney(got)}.`, 'milestone');
  return { ok: true, title: 'You rang the bell', text: `${fmtMoney(got)}, less ${fmtMoney(tax)} in tax. You keep ${c.stake}%${c.stake <= 50 ? ', and no longer the last word' : ''}.` };
});
// Extra choices on a company's card (js/corporate.js adds them).
function corpExtras(s, c) {
  const id = c.id;
  const o = [];
  if (c.stake > 50) {
    o.push({ label: 'Run it', icon: '🗂️', desc: `${Object.keys(CORP_MOVES).length} big things to do. Three a year.`, act: 'popup_open', args: ['corp_moves', id] });
    if (mergeWith(s, c).length) o.push({ label: 'Merge it with another of yours', icon: '🧩', act: 'popup_open', args: ['corp_merge', id], locked: usedThisYear(s, 'merge') ? 'One a year.' : null });
    if (!c.listed) for (const v of [20, 40]) o.push({ label: `Put it on the exchange: sell ${v}%`, icon: '🔔', desc: `About ${fmtMoney(corpEq(c) * c.stake * v / 10000 * 1.1)} for you.`, act: 'corp_list', args: [id, v] });
    if (c.debt) for (const x of [0.25, 1]) o.push({ label: x === 1 ? 'Pay off what it owes' : 'Pay down a quarter of its debt', icon: '🏦', fx: [[fmtMoney(c.debt * x), 'cost']], act: 'corp_repay', args: [id, x], locked: s.person.money < c.debt * x ? `Needs ${fmtMoney(c.debt * x)}.` : null });
    return o;
  }
  o.push({ label: 'Look at the books', icon: '🔎', desc: c.looked ? hidText(hidOf(c)) : 'Before you own what is in them.', fx: c.looked ? [] : [[fmtMoney(lookCost(c)), 'cost']], act: 'corp_look', args: [id], locked: c.looked ? hidText(hidOf(c)) : s.person.money < lookCost(c) ? `Needs ${fmtMoney(lookCost(c))}.` : null });
  o.push({ label: 'Buy it with borrowed money', icon: '🏦', desc: `A third from you. ${c.name} owes the rest.`, fx: [[fmtMoney(lboPrice(c) * 0.35), 'cost']], act: 'corp_lbo', args: [id], locked: lboBlock(s, c) });
  if (c.listed) {
    o.push({ label: `Stand for the board (${c.seats || 0} of your 3)`, icon: '🪑', desc: 'Each seat makes a takeover easier. Two give you a voice.', act: 'corp_seat', args: [id], locked: seatBlock(s, c) });
    if ((c.seats || 0) >= 2) for (const [k, x] of Object.entries(PRESS)) o.push({ label: x[0], icon: x[1], desc: x[2], act: 'corp_press', args: [id, k], locked: usedThisYear(s, 'press_' + id) ? 'One a year.' : null });
  }
  return o;
}

/* ---------------- New on the exchange ---------------- */

const freshOne = () => { const t = pick(BIZ_TYPES.filter(x => x.price > 200000)); return { id: uid('f'), name: `${pick(CORP_A)} ${CORP_B[t.industry]}`, type: t.id, hype: rand(20, 95), price: rand(4, 60), put: 0 }; };
function freshOf(s) { const c = corpOf(s); if (!c.fresh) c.fresh = [freshOne(), freshOne()]; return c.fresh; }
registerPopup('fresh', (s, id) => { const f = freshOf(s).find(x => x.id === id); return f && { title: f.name, icon: BIZ_BY_ID[f.type].icon, text: `${BIZ_BY_ID[f.type].name}. It lists before the end of the year, at $${f.price} a share. You ask, and they decide how many you get.`, html: statBar('How much people are talking', f.hype) + (f.put ? kvRow('You have asked for', fmtMoney(f.put)) : amountBox('10,000')), options: [{ label: f.put ? 'You have asked' : 'Ask for that much', icon: '📝', desc: 'What they do not give you comes back.', act: 'fresh_ask', args: [id], locked: f.put ? 'Now you wait.' : s.person.money < 100 ? 'You have no cash.' : null }] }; });
registerAct('fresh_ask', (s, id) => { const f = freshOf(s).find(x => x.id === id); if (!f || f.put || s.person.prison || s.person.age < 18) return null; const v = amountTyped(s.person.money); if (!(v >= 100)) return { ok: false, text: 'Type an amount above. The least is $100.', stay: true }; s.person.money -= v; f.put = v; return { ok: true, title: 'You have asked', text: `${fmtMoney(v)}. So has everybody else's brother-in-law.` }; });
function yearFresh(s) {
  const corp = s.corp;
  for (const f of corp.fresh || []) {
    if (!f.put) continue;
    // Everybody wants the good ones, so you get fewer of them.
    const got = Math.round(f.put * clamp(1.1 - f.hype / 130 + rand(-10, 10) / 100, 0.15, 1));
    const m = clamp(1.05 + (f.hype - 55) / 260 + (Math.random() - 0.48) * 0.8, 0.55, 2.1);
    const back = Math.round(f.put - got + got * m);
    s.person.money += back;
    log(s, `${f.name} went on the exchange. You were given ${fmtMoney(got)} of what you had asked for, and it ${m >= 1 ? 'opened up' : 'fell'} ${Math.abs(Math.round((m - 1) * 100))}%. You sold: ${fmtMoney(back)} came back.`, 'money');
  }
  corp.fresh = [freshOne(), freshOne()];
}

registerSystem({
  id: 'boardroom', order: 53.5,
  init(s) { s.person.sales = null; },
  migrate(s) { if (s.person.sales === undefined) s.person.sales = null; },
  heir(oldS, ns) { ns.person.sales = null; if (ns.corp) ns.corp.companies.forEach(c => { if (c.stake < 5) c.seats = 0; }); },
  year(s) { if (s.person.age < 18) return; const l = (s.person.sales || []).filter(() => chance(0.4)); while (l.length < 6) l.push(newSale(s)); s.person.sales = l; if (s.corp) yearFresh(s); }
});
