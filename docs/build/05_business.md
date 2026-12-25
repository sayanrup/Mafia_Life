# Build phase 5: 23 kinds of business

Every kind of business Verdant has a founding screen for, each with its own moves, upgrades and voice.

**Model:** Haiku, low effort. **Steps:** 6. **Files changed:** `index.html`, `js/business.js`, `js/business_data.js`, `js/money.js`, `js/state.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- From a market stall at $3,000 to an airline at $90 million
- 97 moves and 69 upgrades, each written for its trade
- Quality, fame, morale, prices, advertising, managers, ten levels
- A reason, every year, for why it went well or badly
- Dirty money can go through the till, with heat and audits

## How it is put together

- `js/business_data.js` is data only. Effects use short keys explained at the top.
- `js/business.js` is one engine for all of them. `flatten` makes the first improvements matter most.
- `standing(s)` is how the town sees you. It gates the big businesses.

## Step 5.1: Create `js/business.js` (341 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - running a business

   person.biz = [{ id, type, name, level, cash, quality, fame, morale,
     price, ads, manager, boost, cost, now (sales this year %), done: [],
     years, last: { sales, costs, profit, why }, invested, own (%) }]
   ============================================================ */

const BIZ_MOVES = 4; // type actions per business per year
const PRICE_LEVELS = { cheap: { label: 'Cheap', sales: 1.16, margin: 0.86 }, fair: { label: 'Fair', sales: 1, margin: 1 }, premium: { label: 'Premium', sales: 0.88, margin: 1.16 } };
const AD_LEVELS = { none: ['None', 0, 0], small: ['Posters', 0.02, 5], big: ['Radio and online', 0.05, 11], huge: ['Everywhere', 0.1, 19] };

// How the town sees you, 0-100. Opens the bigger businesses.
function standing(s) {
  const p = s.person;
  const worth = Math.max(0, netWorth(s));
  let v = 18 + p.stats.karma * 0.22 + clamp(Math.log10(1 + worth / 10000) * 11, 0, 36);
  if (p.job) v += p.job.level * 3;
  if (p.education.level === 'college') v += 5;
  v += Math.min(12, p.biz ? p.biz.reduce((t, b) => t + b.fame / 25, 0) : 0);
  v -= p.crime.record * 9;
  return Math.round(clamp(v, 0, 100));
}
function bizSlots(s) { const x = s.person.stats.smarts; return (x >= 80 ? 3 : x >= 65 ? 2 : 1) + (s.person.biz.some(b => b.manager) ? 1 : 0); }
function hasVenture(s) { return (s.person.biz || []).length > 0 || ((s.person.hustles && s.person.hustles.list) || []).some(h => !h.paused); }
function bizById(s, id) { return s.person.biz.find(b => b.id === id); }
function bizCosts(b) {
  const t = BIZ_BY_ID[b.type];
  return Math.round(t.costs * Math.pow(1.35, b.level - 1) * (1 + Math.max(-18, b.cost) / 100) * (b.manager ? 1.06 : 1));
}
// The first improvements matter most: gains flatten out toward `top`.
function flatten(v, top) { return v <= 0 ? v : top * (1 - Math.exp(-v / top)); }
function bizSales(s, b, luck) {
  const t = BIZ_BY_ID[b.type];
  const pr = PRICE_LEVELS[b.price];
  const fit = b.price === 'premium' ? 0.86 + b.quality / 350 : b.price === 'cheap' ? 1.02 - b.quality / 900 : 1;
  return Math.round(t.costs * Math.pow(1.35, b.level - 1) * 1.04 * (0.78 + b.quality * 0.0038) * (0.88 + b.fame * 0.002) * (0.92 + b.morale / 625) * pr.sales * pr.margin * fit
    * (1 + flatten(b.boost, 20) / 100) * (1 + flatten(b.now, 14) / 100) * economyFactor(s) * (luck || 1));
}
function bizValue(b) {
  const t = BIZ_BY_ID[b.type];
  const assets = t.price * 0.62 * Math.pow(1.3, b.level - 1);
  const profit = b.last ? Math.max(0, b.last.profit) : 0;
  return Math.max(0, Math.round((assets + profit * 3.2) * (0.75 + b.fame / 200) + b.cash));
}
function bizWorth(s) { return (s.person.biz || []).reduce((t, b) => t + Math.round(bizValue(b) * b.own / 100), 0); }

function bizBlocker(s, t) {
  const p = s.person;
  if (p.prison) return 'Not from prison.';
  if (p.age < t.needs.age) return `Needs age ${t.needs.age}.`;
  if (t.needs.clean && p.crime.record > 0) return 'Needs a clean record.';
  if (standing(s) < t.needs.standing) return `Needs a standing of ${t.needs.standing}. Yours is ${standing(s)}.`;
  if (p.biz.length >= bizSlots(s)) return `You can run ${bizSlots(s)} at a time. Smarts 65 and 80, or a manager, give you more.`;
  if (p.money < t.price) return `Needs ${fmtMoney(t.price)}. You have ${fmtMoney(p.money)}.`;
  return null;
}
const BIZ_WORDS = [['The Copper', 'The Little', 'Old', 'Honest', 'Blue', 'North Star', 'Second', 'Lucky', 'The Paper', 'Morning'], ['Lantern', 'Fox', 'Harbor', 'Kettle', 'Anchor', 'Orchard', 'Whistle', 'Comet', 'Sparrow', 'Compass']];
function bizNames() { return Array.from({ length: 4 }, () => `${pick(BIZ_WORDS[0])} ${pick(BIZ_WORDS[1])}`); }

function foundBusiness(s, type, name) {
  const t = BIZ_BY_ID[type];
  const err = bizBlocker(s, t);
  if (err) return { ok: false, text: err };
  s.person.money -= t.price;
  const b = { id: uid('b'), type, name, level: 1, cash: Math.round(t.costs * 0.08), quality: 45, fame: 28, morale: 60, price: 'fair', ads: 'none', manager: false, boost: 0, cost: 0, now: 0, done: [], years: 0, last: null, invested: t.price, own: 100, red: 0 };
  s.person.biz.push(b);
  adjust(s, { happiness: 8, stress: 6 });
  log(s, `You opened ${name}, a ${t.name.toLowerCase()}.`, 'milestone');
  return { ok: true, title: 'Open for business', text: `The sign for ${name} went up slightly crooked. You left it.`, biz: b };
}

/* ---------------- Doing things ---------------- */

function applyBizFx(s, b, fx) {
  const out = [];
  const name = { q: 'Quality', f: 'Fame', m: 'Morale' };
  const key = { q: 'quality', f: 'fame', m: 'morale' };
  for (const [k, v] of Object.entries(fx)) {
    if (key[k]) {
      // The better it already is, the harder it is to improve.
      const d = v > 0 ? Math.max(1, Math.round(v * (1.1 - b[key[k]] / 125))) : v;
      b[key[k]] = clamp(b[key[k]] + d, 0, 100);
      out.push([`${name[k]} ${d > 0 ? '+' : ''}${d}`, d < 0 ? 'down' : '']);
    }
    else if (k === 's') { b.now += v; out.push([`Sales this year ${v > 0 ? '+' : ''}${v}%`, v < 0 ? 'down' : '']); }
    else if (k === 'b') { b.boost += v; out.push([`Sales for good +${v}%`]); }
    else if (k === 'c') { b.cost += v; out.push([`Costs ${v > 0 ? '+' : ''}${v}%`, v > 0 ? 'down' : '']); }
    else if (k === 'cash') { const c = Math.round(bizSales(s, b) * v / 100 * (v > 0 ? 0.4 : 1)); b.cash += c; out.push([`Till +${fmtMoney(c)}`]); }
    else if (k === 'heat') { addLawHeat(s, v); out.push([`Heat +${v}`, 'down']); }
  }
  return out;
}
// What the player sees before choosing.
function bizFxTags(fx) {
  const n = { q: 'Quality', f: 'Fame', m: 'Morale', s: 'Sales this year', b: 'Sales for good', c: 'Costs', cash: 'Till', heat: 'Heat' };
  return Object.entries(fx).map(([k, v]) => [k === 'cash' ? 'Cash if it works' : `${n[k]} ${v > 0 ? '+' : ''}${v}${['s', 'b', 'c'].includes(k) ? '%' : ''}`, (v < 0) !== (k === 'c') && k !== 'heat' ? 'down' : k === 'heat' || (k === 'c' && v > 0) ? 'down' : '']);
}
function oddsWord(x) { return x >= 0.85 ? 'Near certain' : x >= 0.7 ? 'Good odds' : x >= 0.5 ? 'Fair odds' : 'Long shot'; }
function bizMoves(s, b) { return BIZ_MOVES - ((s.groupUsed && s.groupUsed['biz_' + b.id]) || 0); }

registerAct('biz_do', (s, id, aid) => {
  const b = bizById(s, id);
  const t = b && BIZ_BY_ID[b.type];
  const a = t && t.actions.find(x => x[0] === aid);
  if (!a || s.person.prison) return null;
  const key = `biz_${id}_${aid}`;
  const cost = Math.round(t.price * a[3] / 100 * Math.pow(1.25, b.level - 1));
  if (usedThisYear(s, key) || bizMoves(s, b) <= 0) return null;
  if (b.cash < cost) return { ok: false, text: `The till holds ${fmtMoney(b.cash)}. That costs ${fmtMoney(cost)}. Put money in first.` };
  markUsed(s, key);
  s.groupUsed['biz_' + id] = ((s.groupUsed && s.groupUsed['biz_' + id]) || 0) + 1;
  b.cash -= cost;
  const ok = chance(clamp(a[4] + (s.person.stats.smarts - 50) / 400 + (b.morale - 50) / 500, 0.1, 0.98));
  let fx = [];
  if (ok) fx = applyBizFx(s, b, a[5]);
  else fx = applyBizFx(s, b, Object.assign({ f: -3 }, a[5].heat ? { heat: a[5].heat * 2 } : {}));
  log(s, `${b.name}: ${ok ? a[6] : a[7]}`, 'career');
  return { ok: true, title: a[1], text: `${ok ? a[6] : a[7]} ${fx.map(f => f[0]).join('. ')}.`, stay: false };
});
registerAct('biz_upgrade', (s, id, uid2) => {
  const b = bizById(s, id);
  const u = b && BIZ_BY_ID[b.type].upgrades.find(x => x[0] === uid2);
  if (!u || b.done.includes(uid2)) return null;
  const cost = Math.round(BIZ_BY_ID[b.type].price * u[3] / 100);
  if (b.cash < cost) return { ok: false, text: `The till holds ${fmtMoney(b.cash)}. That costs ${fmtMoney(cost)}.` };
  b.cash -= cost;
  b.done.push(uid2);
  const fx = applyBizFx(s, b, u[4]);
  return { ok: true, title: u[1], text: `${u[2]} ${fx.map(f => f[0]).join('. ')}.` };
});
registerAct('biz_set', (s, id, key, v) => {
  const b = bizById(s, id);
  if (!b || !['price', 'ads', 'manager'].includes(key)) return null;
  b[key] = v;
  return { popup: 'biz_run', args: [id] };
});
registerAct('biz_money', (s, id, dir, amount) => {
  const b = bizById(s, id);
  const p = s.person;
  if (!b) return null;
  if (dir === 'in') { const v = Math.min(p.money, amount); if (v <= 0) return null; p.money -= v; b.cash += v; b.invested += v; return { popup: 'biz_money', args: [id] }; }
  const v = Math.min(b.cash, amount);
  if (v <= 0) return null;
  // Money you take out is taxed like a dividend.
  const tax = Math.round(v * 0.2);
  b.cash -= v; p.money += v - tax;
  return { ok: true, title: 'Money out', text: `You took ${fmtMoney(v)} out of ${b.name} and paid ${fmtMoney(tax)} in tax.` };
});
registerAct('biz_level', (s, id) => {
  const b = bizById(s, id);
  if (!b || b.level >= 10) return null;
  const cost = bizLevelCost(b);
  if (b.cash < cost) return { ok: false, text: `The till holds ${fmtMoney(b.cash)}. Growing costs ${fmtMoney(cost)}.` };
  b.cash -= cost;
  b.level++;
  b.quality = clamp(b.quality - 6, 0, 100);
  b.morale = clamp(b.morale - 5, 0, 100);
  log(s, `${b.name} grew to level ${b.level}.`, 'career');
  return { ok: true, title: 'Bigger', text: `${b.name} is now level ${b.level}. Everything costs more and could earn more. Quality slipped a little in the move.` };
});
function bizLevelCost(b) { return Math.round(BIZ_BY_ID[b.type].price * 0.55 * Math.pow(1.32, b.level - 1)); }
registerAct('biz_staff', (s, id, what) => {
  const b = bizById(s, id);
  if (!b || usedThisYear(s, `bizstaff_${id}_${what}`)) return null;
  const cost = Math.round(bizCosts(b) * (what === 'party' ? 0.01 : 0.03));
  if (b.cash < cost) return { ok: false, text: `The till holds ${fmtMoney(b.cash)}. That costs ${fmtMoney(cost)}.` };
  b.cash -= cost;
  markUsed(s, `bizstaff_${id}_${what}`);
  if (what === 'party') { b.morale = clamp(b.morale + 12, 0, 100); return { ok: true, text: 'Somebody from accounts sang. Nobody will let them forget it. Morale +12.' }; }
  b.quality = clamp(b.quality + 7, 0, 100); b.morale = clamp(b.morale + 4, 0, 100);
  return { ok: true, text: 'They came back with folders and a new way of folding things. Quality +7. Morale +4.' };
});
function sellBusiness(s, id, pct) {
  const b = bizById(s, id);
  if (!b) return { ok: false, text: 'You do not own that.' };
  const got = Math.round(bizValue(b) * b.own / 100 * (pct || 1));
  const tax = Math.round(Math.max(0, got - b.invested) * 0.18);
  s.person.money += got - tax;
  s.person.biz = s.person.biz.filter(x => x.id !== id);
  log(s, `You sold ${b.name} for ${fmtMoney(got)}.`, 'milestone');
  return { ok: true, title: 'Sold', text: `${fmtMoney(got)}, less ${fmtMoney(tax)} in tax. You gave them the keys, and told them about the back door.` };
}
registerAct('biz_sell', (s, id) => sellBusiness(s, id, 0.95));
registerAct('biz_close', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  const got = Math.round(BIZ_BY_ID[b.type].price * 0.25 + Math.max(0, b.cash));
  s.person.money += got;
  s.person.biz = s.person.biz.filter(x => x.id !== id);
  adjust(s, { happiness: -6 });
  log(s, `You closed ${b.name}.`, 'career');
  return { ok: true, title: 'Closed', text: `You sold the shelves and turned the sign around. ${fmtMoney(got)}.` };
});

// Dirty money from the mafia game goes through the till.
function dirtyCash(s) { const c = s.person.crime; return c && c.state && c.state.player ? c.state.player.cash.dirty : 0; }
function washLimit(s, b) { return Math.round(bizSales(s, b) * 0.4); }
registerAct('biz_wash', (s, id, share) => {
  const b = bizById(s, id);
  if (!b || usedThisYear(s, 'wash_' + id)) return null;
  const v = Math.min(dirtyCash(s), Math.round(washLimit(s, b) * share));
  if (v <= 0) return null;
  markUsed(s, 'wash_' + id);
  s.person.crime.state.player.cash.dirty -= v;
  b.cash += Math.round(v * 0.85);
  const heat = Math.round(share * 12);
  addLawHeat(s, heat);
  adjust(s, { crime: 2 });
  if (chance(0.04 + share * 0.1)) { const loss = Math.round(b.cash * 0.5); b.cash -= loss; addLawHeat(s, 15); return { ok: true, title: 'Audit', text: `Two people with briefcases counted your napkins against your receipts. They kept ${fmtMoney(loss)}.` }; }
  return { ok: true, title: 'Clean', text: `${fmtMoney(v)} went in at the back and ${fmtMoney(v * 0.85)} is now in the till, with receipts.` };
});

/* ---------------- Popups ---------------- */

registerPopup('biz_new', (s, type) => {
  const t = BIZ_BY_ID[type];
  if (!t) return null;
  return { title: `${t.icon} ${t.name}`, text: t.desc, html: kvRow('To open', fmtMoney(t.price)) + kvRow('Costs', `${fmtMoney(t.costs)} a year`) + kvRow('Your standing', standing(s)), options: [{ label: 'Choose a name', act: 'biz_names', args: [type], locked: bizBlocker(s, t) }] };
});
registerAct('biz_names', (s, type) => ({ popup: 'biz_name', args: [type, bizNames()] }));
registerPopup('biz_name', (s, type, names) => ({ title: 'What is it called?', options: names.map(n => ({ label: n, act: 'biz_found', args: [type, n] })).concat([{ label: 'More ideas', act: 'biz_names', args: [type] }]) }));
registerAct('biz_found', (s, type, name) => foundBusiness(s, type, name));

registerPopup('biz_run', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  const row = (key, table, val) => Object.entries(table).map(([k, v]) => `<button class="chip ${val === k ? 'on' : ''}" ${actAttr('biz_set', id, key, k)}>${v.label || v[0]}</button>`).join('');
  const need = 20000 * Math.pow(1.3, b.level - 1);
  return { title: `Run ${b.name}`, html: `<p class="eyebrow">Prices</p><div class="chip-row">${row('price', PRICE_LEVELS, b.price)}</div><div class="small muted">Premium only works with real quality.</div>
    <p class="eyebrow" style="margin-top:12px">Advertising</p><div class="chip-row">${row('ads', AD_LEVELS, b.ads)}</div><div class="small muted">Costs up to 10% of sales. Fame fades without it.</div><div style="height:10px"></div>`,
  options: [{ label: b.manager ? 'Let the manager go' : 'Hire a manager', desc: b.manager ? 'You go back to doing it all.' : 'Runs it without you, frees a slot, and costs 6% more.', act: 'biz_set', args: [id, 'manager', !b.manager], locked: !b.manager && b.cash < need ? `Needs ${fmtMoney(need)} in the till.` : null },
    { label: 'Train the staff', desc: 'Quality +7, morale +4.', act: 'biz_staff', args: [id, 'train'], locked: usedThisYear(s, `bizstaff_${id}_train`) ? 'Done this year.' : null },
    { label: 'Throw a staff party', desc: 'Morale +12.', act: 'biz_staff', args: [id, 'party'], locked: usedThisYear(s, `bizstaff_${id}_party`) ? 'Done this year.' : null }] };
});
registerPopup('biz_money', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  const p = s.person;
  const t = BIZ_BY_ID[b.type];
  const steps = [0.05, 0.2, 0.5].map(x => Math.max(1000, Math.round(t.price * x / 1000) * 1000));
  const o = steps.map(v => ({ label: `Put in ${fmtMoney(v)}`, act: 'biz_money', args: [id, 'in', v], locked: p.money < v ? `You have ${fmtMoney(p.money)}.` : null }));
  for (const x of [0.5, 1]) o.push({ label: x === 1 ? 'Take it all out' : 'Take half out', desc: `${fmtMoney(b.cash * x)}, taxed at 20%.`, act: 'biz_money', args: [id, 'out', Math.round(b.cash * x)], locked: b.cash <= 0 ? 'The till is empty.' : null });
  if (dirtyCash(s) > 0) for (const x of [0.33, 1]) o.push({ label: x === 1 ? 'Wash as much as you dare' : 'Wash a little', desc: `Up to ${fmtMoney(Math.min(dirtyCash(s), washLimit(s, b) * x))} of dirty cash.`, fx: [[`Heat +${Math.round(x * 12)}`, 'down']], act: 'biz_wash', args: [id, x], locked: usedThisYear(s, 'wash_' + id) ? 'Once a year.' : null });
  return { title: `Money in ${b.name}`, text: `The till holds ${fmtMoney(b.cash)}. You have ${fmtMoney(p.money)}.`, options: o };
});
registerPopup('biz_exit', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  return { title: `Leave ${b.name}?`, options: [{ label: `Sell for about ${fmtMoney(bizValue(b) * b.own / 100 * 0.95)}`, desc: `You have put in ${fmtMoney(b.invested)}.`, act: 'biz_sell', args: [id] },
    { label: 'Close it down', desc: 'You get a quarter of what the shop cost, and the till.', act: 'biz_close', args: [id] }], close: 'Keep it' };
});

/* ---------------- Every year ---------------- */

const BIZ_EVENTS = [
  ['A one-star review mentioned you by name, and spelled it wrong.', { f: -6 }], ['A famous actor came in, bought the cheapest thing and was photographed.', { f: 12 }], ['The inspector came. He ran a finger along everything.', { q: 4, f: -2 }],
  ['Somebody on your staff was taking from the till.', { cash: -4, m: -6 }], ['A supplier went under, and took your order with them.', { s: -7 }], ['It was the hottest summer in years. People wanted to be anywhere but home.', { s: 8 }],
  ['A rival opened across the road with balloons.', { s: -8 }], ['Your oldest employee trained three new ones without being asked.', { q: 6, m: 5 }], ['There was a small fire. Everyone was brave, and slightly singed.', { cash: -6, m: 4 }], ['A local paper called you "a treasure".', { f: 9 }]
];
function yearBusiness(s, b) {
  const p = s.person;
  b.years++;
  if (chance(0.55)) { const e = pick(BIZ_EVENTS); applyBizFx(s, b, e[1]); log(s, `${b.name}: ${e[0]}`, 'career'); }
  const sales = bizSales(s, b, rand(88, 113) / 100);
  const adCost = Math.round(sales * AD_LEVELS[b.ads][1]);
  const costs = bizCosts(b) + adCost;
  const profit = sales - costs;
  const parts = [[b.quality - 55, 'quality'], [b.fame - 45, 'fame'], [(economyFactor(s) - 1) * 130, 'the economy'], [b.now, 'what you did this year'], [b.morale - 58, 'your staff']].sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]));
  b.last = { sales, costs, profit, why: `${parts[0][0] >= 0 ? 'Helped' : 'Held back'} most by ${parts[0][1]}.` };
  b.cash += Math.round(profit * (b.own < 100 && profit > 0 ? b.own / 100 : 1));
  // Without attention, things slip.
  b.fame = clamp(b.fame - 5 + AD_LEVELS[b.ads][2] + (b.quality > 70 ? 2 : 0), 0, 100);
  b.quality = clamp(b.quality - (b.manager ? 2 : 3), 0, 100);
  b.morale = clamp(b.morale - 3 - (b.now > 25 ? 4 : 0), 0, 100);
  b.now = 0;
  adjust(s, { stress: b.manager ? 1 : 3 });
  log(s, `${b.name} ${profit >= 0 ? 'made' : 'lost'} ${fmtMoney(Math.abs(profit))}. ${b.last.why}`, 'money');
  if (b.cash < 0) {
    // You cover it if you can.
    const need = -b.cash;
    if (p.money >= need) { p.money -= need; b.cash = 0; b.invested += need; log(s, `You covered ${fmtMoney(need)} for ${b.name} out of your own pocket.`, 'money'); b.red++; }
    else b.red += 2;
    if (b.red >= 4 || p.money < need && b.cash < -bizCosts(b) * 0.3) {
      p.biz = p.biz.filter(x => x !== b);
      p.debt += Math.round(Math.max(0, -b.cash) * 0.4);
      adjust(s, { happiness: -15, stress: 10 });
      log(s, `${b.name} went under. The chairs were sold in lots of ten.`, 'milestone');
    }
  } else b.red = Math.max(0, b.red - 1);
}

NET_WORTH_HOOKS.push(bizWorth);
function ensureBiz(s) { s.person.biz = s.person.biz || []; s.person.biz.forEach(b => { if (b.own === undefined) b.own = 100; if (b.red === undefined) b.red = 0; }); }
registerSystem({
  id: 'business', order: 52, init: ensureBiz, migrate: ensureBiz,
  heir(oldS, ns) {
    ensureBiz(ns);
    const share = Math.max(1, heirsOf(oldS).length);
    ns.person.biz = (oldS.person.biz || []).filter((_, i) => i % share === 0).map(b => Object.assign({}, b));
    ns.person.biz.forEach(b => log(ns, `${b.name} is yours now. The staff are watching you.`, 'money'));
  },
  year(s) { for (const b of s.person.biz.slice()) yearBusiness(s, b); }
});

/* ---------------- The Business screen ---------------- */

let BIZ_OPEN = null;
let BIZ_FILTER = 'open';
function uiBiz(id) { BIZ_OPEN = BIZ_OPEN === id ? null : id; render(); }
function uiBizFilter(v) { BIZ_FILTER = v; render(); }

function renderBizCard(b) {
  const t = BIZ_BY_ID[b.type];
  const left = bizMoves(G, b);
  const value = Math.round(bizValue(b) * b.own / 100);
  const head = `<div class="card"><h2>${t.icon} ${esc(b.name)}</h2><div class="muted">${t.name}, level ${b.level}${b.manager ? ', run by a manager' : ''}${b.own < 100 ? `, you own ${b.own}%` : ''}</div>
    ${kvRow('Till', fmtMoney(b.cash))}${b.last ? kvRow('Last year', `<span class="${b.last.profit < 0 ? 'debt' : 'gain'}">${b.last.profit < 0 ? '-' : '+'}${fmtMoney(Math.abs(b.last.profit))}</span>`) : ''}${kvRow('Worth', fmtMoney(value))}`;
  if (BIZ_OPEN !== b.id && G.person.biz.length > 1) return `${head}<div class="row"><button onclick="uiBiz('${b.id}')">Open</button></div></div>`;
  const cost = x => Math.round(t.price * x / 100 * Math.pow(1.25, b.level - 1));
  return `${head}${b.last ? `<div class="small muted">Sales ${fmtMoney(b.last.sales)}, costs ${fmtMoney(b.last.costs)}. ${b.last.why}</div>` : '<div class="small muted">Your first year. It usually loses a little money.</div>'}
    ${statBar('Quality', b.quality)}${statBar('Fame', b.fame)}${statBar('Staff morale', b.morale)}
    <div class="row wrap">${actBtn('Run it', 'popup_open', ['biz_run', b.id])}${actBtn('Money', 'popup_open', ['biz_money', b.id])}${actBtn('Leave', 'popup_open', ['biz_exit', b.id])}</div>
    <p class="eyebrow" style="margin-top:14px">${left > 0 ? `${left} of ${BIZ_MOVES} moves left this year` : 'No moves left this year'}</p>
    <div class="opts">${t.actions.map(a => optionButton({ label: a[1], desc: `${a[2]} ${oddsWord(a[4])}.`, fx: (a[3] ? [[fmtMoney(cost(a[3])), 'cost']] : []).concat(bizFxTags(a[5])), act: 'biz_do', args: [b.id, a[0]], locked: usedThisYear(G, `biz_${b.id}_${a[0]}`) ? 'Done this year.' : left <= 0 ? 'No moves left this year.' : b.cash < cost(a[3]) ? `Needs ${fmtMoney(cost(a[3]))} in the till.` : null })).join('')}</div>
    <p class="eyebrow" style="margin-top:14px">Build it up</p>
    <div class="opts">${optionButton({ label: b.level >= 10 ? 'As big as it gets' : `Grow to level ${b.level + 1}`, desc: 'About a third more of everything.', fx: b.level >= 10 ? [] : [[fmtMoney(bizLevelCost(b)), 'cost']], act: 'biz_level', args: [b.id], locked: b.level >= 10 ? 'Level 10.' : b.cash < bizLevelCost(b) ? `Needs ${fmtMoney(bizLevelCost(b))} in the till.` : null })}
      ${t.upgrades.map(u => { const c = Math.round(t.price * u[3] / 100); return optionButton({ label: u[1], desc: u[2], fx: [[fmtMoney(c), 'cost']].concat(bizFxTags(u[4])), act: 'biz_upgrade', args: [b.id, u[0]], locked: b.done.includes(u[0]) ? 'Done.' : b.cash < c ? `Needs ${fmtMoney(c)} in the till.` : null }); }).join('')}</div></div>`;
}
function renderBusiness() {
  const p = G.person;
  if (p.biz.length && !bizById(G, BIZ_OPEN)) BIZ_OPEN = p.biz[0].id;
  const rows = BIZ_TYPES.map(t => ({ t, b: bizBlocker(G, t) }));
  const list = rows.filter(r => BIZ_FILTER === 'all' || !r.b || p.money >= r.t.price * 0.25);
  return `${p.biz.map(renderBizCard).join('')}
    <div class="card"><h2>Start a business</h2>${kvRow('Your standing', `${standing(G)} of 100`)}${kvRow('Running', `${p.biz.length} of ${bizSlots(G)}`)}
      <div class="small muted">Standing comes from karma, wealth, your job and a clean record.</div>
      <div class="chips" style="margin:8px 0"><button class="chip ${BIZ_FILTER === 'open' ? 'on' : ''}" onclick="uiBizFilter('open')">Within reach</button><button class="chip ${BIZ_FILTER === 'all' ? 'on' : ''}" onclick="uiBizFilter('all')">All ${BIZ_TYPES.length}</button></div>
      <div class="opts">${list.map(({ t, b }) => optionButton({ icon: t.icon, label: t.name, desc: t.desc, fx: [[fmtMoney(t.price), 'cost'], [`${fmtMoney(t.costs)} a year to run`, 'cost']], act: 'popup_open', args: ['biz_new', t.id], locked: b })).join('') || '<div class="muted">Nothing within reach yet. Try "All" to see what is out there.</div>'}</div></div>`;
}
registerTab({ id: 'business', label: 'Business', order: 43, show: s => s.person.age >= 18, render: () => renderBusiness() });
~~~~

## Step 5.2: Create `js/business_data.js` (162 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - the 23 kinds of business
   biz(id, icon, name, industry, price, yearlyCosts, needs, desc, actions, upgrades)
     needs   : { age, standing (0-100), clean }
     action  : [id, label, desc, cost in % of price, odds 0-1, effects, good, bad]
     upgrade : [id, label, desc, cost in % of price, effects]
     effects : q quality, f fame, m staff morale (points)
               s sales this year (%), b sales for good (%)
               c yearly costs for good (%, negative is cheaper)
               cash: % of yearly sales, paid in at once
   ============================================================ */

const BIZ_TYPES = [];
function biz(id, icon, name, industry, price, costs, needs, desc, actions, upgrades) {
  BIZ_TYPES.push({ id, icon, name, industry, price, costs, needs: Object.assign({ age: 18, standing: 0 }, needs), desc, actions, upgrades });
}

biz('stall', '🍋', 'Market stall', 'Retail', 3000, 6000, {}, 'A table, a cloth and a good spot by the gate.', [
  ['spot', 'Fight for a better spot', 'Arrive at four in the morning.', 2, 0.6, { s: 14, f: 4 }, 'You got the corner. The man with the cheese is not speaking to you.', 'He was there at three.'],
  ['haggle', 'Learn to haggle', 'With people who have done it for forty years.', 0, 0.75, { b: 4, q: 3 }, 'You said "I am robbing myself" and nearly believed it.', 'You bought your own stock back.'],
  ['stock', 'Find better stock', 'A van, a warehouse, a hunch.', 12, 0.7, { q: 10, s: 8 }, 'Nobody else had them. Everybody wanted them.', 'Four hundred left shoes.'],
  ['regulars', 'Remember the regulars', 'Names, dogs, operations.', 0, 0.9, { f: 8, m: 3 }, 'They come for you now. The lemons are an excuse.', 'You asked after a dog that had died.']],
  [['awning', 'A proper awning', 'It rains. People buy under it.', 10, { b: 7 }], ['card', 'Card machine', 'Nobody carries coins.', 6, { b: 9 }], ['trailer', 'A trailer', 'Three markets a week, not one.', 45, { b: 22, c: 8 }]]);
biz('foodtruck', '🌮', 'Food truck', 'Food', 35000, 48000, {}, 'One recipe, four wheels, no toilet.', [
  ['menu', 'Rework the menu', 'Shorter is better.', 2, 0.75, { q: 8, s: 5 }, 'Four things, all of them wonderful.', 'People asked for the old one.'],
  ['festival', 'Work a festival', 'Three days without lying down.', 6, 0.65, { cash: 16, f: 7, m: -5 }, 'You sold nine hundred, and dreamed about napkins.', 'It rained for three days and the field ate the truck.'],
  ['office', 'Park by the offices', 'They are so hungry, and so bored.', 1, 0.8, { s: 12 }, 'There is a queue at ten to twelve.', 'A sandwich shop called the council.'],
  ['critic', 'Feed a food writer', 'Pretend you did not notice.', 1, 0.45, { f: 18 }, '"Go before everyone else does," it said. Everyone else did.', 'She wrote about the napkins.']],
  [['fryer', 'Second fryer', 'Twice as fast, twice as hot.', 14, { b: 12 }], ['wrap', 'Paint the truck', 'It can be seen from space.', 8, { f: 12 }], ['second', 'A second truck', 'You cannot be in both.', 70, { b: 40, c: 26 }]]);
biz('cafe', '☕', 'Cafe', 'Food', 90000, 140000, {}, 'Steam, chairs, one impossible customer.', [
  ['beans', 'Change your beans', 'It matters to eleven people, loudly.', 2, 0.75, { q: 9 }, 'The eleven people wept.', 'It tastes like a pencil.'],
  ['bake', 'Bake in the morning', 'The smell does the selling.', 1, 0.85, { s: 9, q: 4, m: -3 }, 'People follow it in from the bus stop.', 'The smoke alarm also did some selling.'],
  ['openmic', 'Host an open mic', 'Bravery, mostly.', 1, 0.6, { f: 9, s: 4 }, 'A shy man read a poem about his van. Nobody breathed.', 'Three hours of the same song.'],
  ['laptops', 'Ban laptops at weekends', 'Turn the tables.', 0, 0.55, { s: 14, f: -2 }, 'People talked to each other. Some of them are now married.', 'They wrote about you, on their laptops.'],
  ['suppliers', 'Haggle with suppliers', 'Milk is negotiable.', 0, 0.65, { c: -3 }, 'You saved nine cents a bottle, forever.', 'The milk arrives last now.']],
  [['machine', 'A serious machine', 'It has a name. It is Italian.', 16, { q: 14 }], ['garden', 'Open the garden', 'Twelve more tables and some wasps.', 13, { b: 14 }], ['app', 'Order ahead', 'They walk in, take it, and nod.', 8, { b: 10 }]]);
biz('bookshop', '📚', 'Bookshop', 'Media', 160000, 165000, {}, 'It has never made anyone rich. People go on opening them.', [
  ['reading', 'Host an author', 'Wine, folding chairs, one long question from the back.', 1, 0.75, { f: 10, s: 5 }, 'She signed until midnight and left her scarf.', 'Four people came. One was lost.'],
  ['club', 'Start a book club', 'They will read it. Some of them.', 0, 0.9, { f: 7, b: 3 }, 'They argue about endings and buy the next one.', 'They now meet without you.'],
  ['rare', 'Hunt rare books', 'Attics, estates, luck.', 5, 0.45, { cash: 22, q: 5 }, 'A first edition, holding up a table leg.', 'You bought a very old bus timetable.'],
  ['publish', 'Publish a local writer', 'Somebody has to be first.', 4, 0.4, { cash: 30, f: 14 }, 'It was reviewed in a real newspaper. You reprinted twice.', 'There are nine hundred copies in your hallway.'],
  ['window', 'Do the window properly', 'It takes all night.', 1, 0.85, { s: 8 }, 'Children stood in front of it and would not be moved.', 'The whale fell over at noon.']],
  [['cafecorner', 'A coffee corner', 'They stay longer. They drip.', 9, { b: 13 }], ['online', 'Sell online', 'To people who cannot reach your street.', 6, { b: 12 }], ['vault', 'A case for the rare ones', 'Glass, humidity, a small key.', 8, { q: 12, b: 5 }]]);
biz('pawn', '💍', 'Pawn shop', 'Retail', 120000, 84000, {}, 'Everything here was somebody\'s, on a better day.', [
  ['appraise', 'Train your eye', 'Gold, glass, and people lying about both.', 1, 0.85, { q: 10, b: 3 }, 'You can tell by the weight now, with your eyes shut.', 'You paid ninety dollars for a spoon.'],
  ['loan', 'Lend more', 'Interest is patient.', 6, 0.7, { cash: 14, f: -2 }, 'Most of them came back. They always look at you first.', 'Most of them did not come back.'],
  ['auction', 'Hold an auction', 'Fast talking, slow bidding.', 1, 0.6, { cash: 18, f: 5 }, 'Two brothers bid against each other over a lamp.', 'The hammer broke. It was the best thing in the sale.'],
  ['noquestions', 'Ask fewer questions', 'A man has four bicycles and no helmet.', 0, 0.65, { cash: 26, f: -6, heat: 8 }, 'You did not ask. He did not say. The bicycles were lovely.', 'One of the bicycles belonged to a detective.'],
  ['repair', 'Hire a watch mender', 'He hums.', 2, 0.85, { q: 7, s: 6 }, 'Things come in dead and go out ticking.', 'He hums all day.']],
  [['safe', 'A real safe', 'Now you can take the good stuff.', 5, { b: 10 }], ['cameras', 'Cameras', 'One is even real.', 3, { q: 4, c: -3 }], ['web', 'Online shop', 'Someone in Norway wants the accordion.', 6, { b: 16 }]]);
biz('petshop', '🐹', 'Pet centre', 'Retail', 95000, 110000, {}, 'It smells of hay and responsibility.', [
  ['adopt', 'Run an adoption day', 'Good for everyone, terrible for the carpet.', 1, 0.85, { f: 12, s: 4 }, 'Fourteen went home. One was a donkey.', 'Two of them adopted each other.'],
  ['groom', 'Offer grooming', 'Bring gloves.', 3, 0.8, { b: 6, q: 4 }, 'A poodle left looking like a duchess.', 'The cat won.'],
  ['exotic', 'Stock something exotic', 'It has a warning on the box.', 5, 0.5, { cash: 15, f: 4 }, 'A man drove two hundred miles for a frog.', 'It is somewhere in the ceiling.'],
  ['vet', 'Bring in a vet on Fridays', 'The queue purrs.', 2, 0.85, { q: 9, f: 4 }, 'People trust you with the thing they love most.', 'He is afraid of parrots.']],
  [['aquarium', 'A wall of fish', 'People come just to stand there.', 12, { f: 10, b: 8 }], ['kennels', 'Holiday kennels', 'Booked until August, always.', 26, { b: 20, c: 6 }], ['van', 'Mobile grooming van', 'It plays a tune.', 15, { b: 12 }]]);
biz('garage', '🔧', 'Repair garage', 'Automotive', 150000, 190000, {}, 'They bring you a noise. You find it.', [
  ['honest', 'Tell them it is a five dollar fix', 'It was only a loose clip.', 0, 0.95, { f: 11, q: 3 }, 'She sent her whole street.', 'He did not believe you and went elsewhere.'],
  ['classic', 'Restore a classic', 'Weekends, chrome, swearing.', 6, 0.5, { cash: 20, f: 8 }, 'It drove out in the rain and people clapped.', 'It is still on the ramp. It has a nest in it.'],
  ['fleet', 'Win a fleet contract', 'Eighty identical vans.', 1, 0.45, { b: 14 }, 'Steady, dull and glorious.', 'Your cousin undercut you.'],
  ['upsell', 'Find extra work', 'Everything needs something.', 0, 0.7, { s: 15, f: -8 }, 'The bills got longer. So did the faces.', 'One of them was a mechanic.']],
  [['lift', 'Second lift', 'Two cars in the air.', 12, { b: 18 }], ['diagnostics', 'Diagnostic computer', 'It says the same as you, but with a chart.', 9, { q: 12 }], ['electric', 'Electric car bay', 'Rubber gloves and the future.', 18, { b: 16 }]]);
biz('realty', '🏘️', 'Estate agency', 'Property', 250000, 200000, { age: 21 }, 'You sell the light in the kitchen.', [
  ['listing', 'Win new listings', 'Tea with strangers.', 1, 0.75, { s: 12 }, 'She chose you because you patted the dog.', 'She chose her nephew.'],
  ['open', 'Host open houses', 'Bread in the oven. It is not even your oven.', 1, 0.7, { s: 9, f: 4 }, 'Two couples met on the stairs and began a war.', 'Someone used the bath.'],
  ['photos', 'Better photographs', 'Every room is now enormous.', 2, 0.85, { q: 9, s: 3 }, 'The cupboard looks like a cathedral.', 'A man is visible in the mirror, eating.'],
  ['luxury', 'Go after luxury homes', 'New shoes first.', 4, 0.4, { cash: 30, f: 9 }, 'One sale paid for the whole year.', 'He bought it from the other agent, in your chair.'],
  ['lettings', 'Take on lettings', 'Boilers, forever.', 2, 0.85, { b: 8 }, 'It pays every month, and rings every night.', 'All eleven boilers, one weekend.']],
  [['crm', 'A proper system', 'No more sticky notes.', 4, { q: 6, b: 6 }], ['office', 'High street office', 'Big window, small trees.', 14, { f: 14, c: 5 }], ['academy', 'Train your own agents', 'They all have the same handshake.', 9, { b: 14, m: 8 }]]);
biz('bar', '🍸', 'Bar and nightclub', 'Nightlife', 280000, 320000, { age: 21 }, 'It is dark for a reason.', [
  ['dj', 'Book a name', 'Her rider includes a goose.', 5, 0.6, { cash: 13, f: 11 }, 'The queue went around two corners.', 'She played one song, for two hours.'],
  ['drinks', 'New drinks list', 'One of them smokes.', 2, 0.8, { q: 9, s: 4 }, 'People photograph them and forget to drink.', 'One of them smoked, and then the curtain did.'],
  ['theme', 'Theme night', 'It is always the seventies.', 1, 0.7, { s: 10, m: 4 }, 'Your accountant came in flares.', 'You came as the only one in costume.'],
  ['door', 'Fix the door', 'Who gets in is who you are.', 1, 0.75, { q: 6, f: 6 }, 'There is a rule. Nobody can work out what it is.', 'They turned away the owner. That is you.'],
  ['late', 'Serve after hours', 'The lights are off. The till is not.', 0, 0.6, { cash: 18, heat: 9 }, 'What happened after three stayed there, mostly.', 'The inspector likes gin.']],
  [['sound', 'A real sound system', 'You feel it in your teeth.', 10, { q: 13 }], ['vip', 'VIP room', 'The same room, with a rope.', 9, { b: 15 }], ['terrace', 'Roof terrace', 'The city, and somebody crying.', 20, { b: 18, f: 6 }]]);
biz('gym', '🏋️', 'Gym', 'Fitness', 400000, 380000, { age: 21 }, 'January pays for everything.', [
  ['january', 'New year campaign', 'Shame is a renewable resource.', 3, 0.85, { s: 15 }, 'Six hundred joined. You will see forty of them again.', 'Everyone joined the one with the pool.'],
  ['classes', 'Add classes', 'One involves a trampoline.', 2, 0.8, { q: 8, m: 3 }, 'The seven o\'clock has a waiting list and a song.', 'The trampoline met the ceiling fan.'],
  ['trainers', 'Hire good trainers', 'They say "we" and mean "you".', 3, 0.8, { q: 7, b: 5 }, 'People got stronger and told people.', 'He left, with all of his clients.'],
  ['athlete', 'Sponsor an athlete', 'Your logo, on a very fast shirt.', 4, 0.45, { f: 20 }, 'He won, and pointed at the shirt.', 'He was injured lifting your trophy.']],
  [['pool', 'A pool', 'Warm, loud, profitable.', 24, { b: 22, c: 8 }], ['spa', 'A spa', 'Whispering is included.', 13, { q: 12, b: 7 }], ['branch', 'A second branch', 'Across the river.', 65, { b: 48, c: 38 }]]);
biz('clothing', '👕', 'Clothing brand', 'Fashion', 320000, 260000, {}, 'A logo, a dream, four thousand boxes.', [
  ['collection', 'Launch a collection', 'Everyone has an opinion on the sleeves.', 5, 0.55, { cash: 20, f: 9, q: 4 }, 'It sold out in a day, and then on other people\'s websites.', 'The sleeves were wrong.'],
  ['influencer', 'Dress someone famous', 'Send it and pray.', 2, 0.5, { f: 17 }, 'She wore it to a trial. It was a good trial for you.', 'Her dog wore it.'],
  ['collab', 'Work with an artist', 'He paints only elbows.', 4, 0.55, { f: 10, s: 8 }, 'People queued overnight for a sock.', 'Nobody understood the elbows.'],
  ['ethical', 'Clean up your factories', 'It costs what it costs.', 6, 0.95, { q: 9, f: 8, c: 4 }, 'You can say where every button came from.', 'The report found one more.'],
  ['cheap', 'Cut every corner', 'Nobody reads the label.', 0, 0.7, { c: -8, q: -9, f: -4 }, 'The margin went up. The hems came down.', 'Somebody read the label.']],
  [['flagship', 'Flagship shop', 'Concrete, one plant.', 22, { f: 16, b: 10, c: 6 }], ['studio', 'Design studio', 'With a table the size of a boat.', 9, { q: 13 }], ['web', 'Better website', 'It guesses your size, kindly.', 6, { b: 14 }]]);
biz('dealer', '🚗', 'Car dealership', 'Automotive', 650000, 420000, { age: 23 }, 'Everyone is about to talk to their partner about it.', [
  ['targets', 'Set hard targets', 'There is a bell.', 0, 0.7, { s: 14, m: -8 }, 'The bell rang all month.', 'Your best seller took the bell and left.'],
  ['used', 'Buy a used lot', 'Forty cars, one key.', 5, 0.55, { cash: 19 }, 'One of them was a legend under a tarpaulin.', 'One of them was two of them.'],
  ['service', 'Push the service plan', 'It is where the money lives.', 1, 0.8, { b: 9 }, 'They come back every spring, like birds.', 'They read the small print.'],
  ['testday', 'Test drive weekend', 'Free sausages.', 1, 0.75, { s: 8, f: 5 }, 'Nine sold, two hundred sausages.', 'One came back in a different colour.']],
  [['showroom', 'Glass showroom', 'It glows at night.', 18, { f: 13, b: 9 }], ['bays', 'Service bays', 'Six, and a coffee machine.', 14, { b: 17 }], ['charging', 'Charging forecourt', 'They wait. They browse.', 11, { b: 12 }]]);
biz('press', '📰', 'Print and media company', 'Media', 300000, 240000, { age: 20 }, 'Ink, screens, and one very angry councillor.', [
  ['scoop', 'Chase a scoop', 'Somebody does not want it printed.', 2, 0.45, { f: 20, s: 8 }, 'You printed it. He resigned before lunch.', 'You printed it. It was his brother.'],
  ['ads', 'Sell more adverts', 'The front page is only paper.', 0, 0.8, { s: 13, q: -4 }, 'There is news on page nine.', 'The funeral home cancelled, next to that headline.'],
  ['podcast', 'Launch a podcast', 'Two voices, one cupboard.', 1, 0.55, { f: 11, b: 4 }, 'Murder on Mondays. The whole city is behind on laundry.', 'It is two men agreeing.'],
  ['bury', 'Bury a story for a friend', 'A favour is a kind of money.', 0, 0.65, { cash: 22, q: -8, heat: 5 }, 'It ran on page thirty, under the weather.', 'A rival ran it on page one, with your name.']],
  [['presses', 'New presses', 'They shake the building.', 16, { b: 15 }], ['site', 'Pay for the site', 'Five free, then please.', 7, { b: 17 }], ['desk', 'Investigations desk', 'Three people and a locked door.', 12, { q: 16, f: 6, c: 5 }]]);
biz('grocery', '🛒', 'Grocery chain', 'Retail', 3000000, 2700000, { age: 25, standing: 35 }, 'Everyone eats. Nobody thanks you.', [
  ['own', 'Launch own-brand', 'The same beans, a plainer tin.', 2, 0.8, { b: 7 }, 'The beans won a prize. They are the same beans.', 'The tin leaks.'],
  ['price', 'Start a price war', 'Milk below cost.', 3, 0.5, { s: 14, f: 6 }, 'The other shop on the corner is now a gym.', 'They had more milk than you.'],
  ['local', 'Buy from local farms', 'With their faces on the wall.', 2, 0.85, { q: 9, f: 6, c: 2 }, 'People stroke the carrots.', 'One of the farms is a car park.'],
  ['loyalty', 'Loyalty card', 'You know when they are lonely.', 1, 0.85, { b: 6 }, 'You know what they want on Thursday.', 'You sent a widower a card for two.']],
  [['depot', 'Regional depot', 'A town made of pallets.', 14, { c: -7, b: 6 }], ['delivery', 'Home delivery', 'Up four floors, with water.', 9, { b: 15, c: 4 }], ['hyper', 'A very large one', 'It has weather.', 28, { b: 30, c: 17 }]]);
biz('hotel', '🏨', 'Hotel', 'Hospitality', 2500000, 1900000, { age: 25, standing: 40 }, 'Two hundred beds and one lost sock.', [
  ['concierge', 'Hire a legendary concierge', 'He can get you anything. Anything.', 1, 0.8, { q: 10, f: 5 }, 'He found a grand piano at midnight.', 'He found one, in the pool.'],
  ['wedding', 'Sell weddings', 'Forty Saturdays a year.', 1, 0.75, { s: 12, m: -4 }, 'Somebody always cries on the same sofa.', 'The groom checked out early.'],
  ['chef', 'Get a famous chef', 'He throws things.', 3, 0.5, { f: 17, q: 5 }, 'They come for the chef and stay for the bill.', 'He threw it at the inspector.'],
  ['refresh', 'Refresh the rooms', 'Beige, but newer.', 4, 0.95, { q: 11 }, 'Guests steal the towels again, which is a compliment.', 'The paint had a smell. It has a smell.']],
  [['spa', 'A spa in the basement', 'Where the boiler used to shout.', 11, { b: 13, q: 5 }], ['ballroom', 'A ballroom', 'For conferences, sadly.', 14, { b: 17 }], ['tower', 'A new wing', 'Ninety more doors.', 34, { b: 36, c: 24 }]]);
biz('social', '📱', 'Social network', 'Technology', 8000000, 5200000, { age: 22, standing: 30 }, 'Everyone is there because everyone is there.', [
  ['feature', 'Copy a feature', 'Everyone does. Nobody says it.', 1, 0.65, { s: 11, q: 3 }, 'You called it something else. It worked.', 'You left their logo in.'],
  ['algorithm', 'Turn up the arguments', 'Anger scrolls.', 0, 0.85, { s: 20, f: -12, heat: 2 }, 'They could not look away. Neither could the senate.', 'They logged off. All of them, on a Tuesday.'],
  ['moderate', 'Clean it up', 'Hire people. Look after them.', 3, 0.9, { q: 12, f: 10, s: -4 }, 'It got quieter, and people began to post pictures of bread.', 'You banned a mayor by accident.'],
  ['adsale', 'Sell better adverts', 'It knew you wanted a tent.', 1, 0.75, { b: 8 }, 'It knew before you did.', 'It showed coffins to a hospital.']],
  [['servers', 'Your own servers', 'In a cold country.', 11, { c: -9 }], ['video', 'Short video', 'Goodbye, evening.', 13, { b: 26, c: 8 }], ['shop', 'Shopping', 'They can buy the tent now.', 8, { b: 15 }]]);
biz('stadium', '🏟️', 'Stadium', 'Sport', 8000000, 1500000, { age: 21, standing: 30 }, 'Forty thousand seats, most of them wet.', [
  ['concert', 'Book a world tour', 'Nine lorries and a llama.', 3, 0.7, { cash: 24, f: 9 }, 'You could hear it in the next county.', 'The llama got the dressing room.'],
  ['naming', 'Sell the name', 'It is now called after a crisp.', 0, 0.75, { cash: 30, f: -5 }, 'The crisp people were very pleased.', 'The fans put the old letters back at night.'],
  ['food', 'Improve the food', 'It was not difficult.', 1, 0.95, { q: 9, s: 6 }, 'People arrive early, on purpose.', 'The pies were too hot for a lawsuit.']],
  [['roof', 'A roof', 'It opens. Usually.', 22, { b: 25 }], ['boxes', 'Glass boxes', 'For people who do not look at the pitch.', 13, { b: 20 }], ['museum', 'A museum', 'Eleven boots and a whistle.', 5, { b: 7, f: 5 }]]);
biz('studio', '🎬', 'Film studio', 'Entertainment', 12000000, 7000000, { age: 28, standing: 45 }, 'You will be told it cannot fail.', [
  ['blockbuster', 'Make a blockbuster', 'Everything explodes, including the budget.', 14, 0.45, { cash: 62, f: 16 }, 'It made more than some countries.', 'It made a small, sad noise.'],
  ['small', 'Make a small one', 'Two people in a kitchen.', 3, 0.5, { cash: 14, f: 12, q: 7 }, 'It won the big prize. The kitchen was on the poster.', 'Two people saw it, in a kitchen.'],
  ['sequel', 'Make a sequel', 'There are nine of them now.', 9, 0.7, { cash: 26, q: -5 }, 'Nobody liked it. Everybody went.', 'Nobody liked it. Nobody went.'],
  ['star', 'Sign a star', 'Her people will call your people.', 4, 0.6, { f: 13, s: 7 }, 'She was kind to the crew. It was in all the papers.', 'She was in all the papers.']],
  [['lot', 'Your own back lot', 'New York, made of plywood.', 13, { c: -9 }], ['effects', 'Effects house', 'Nobody is really on the boat.', 11, { q: 14 }], ['streaming', 'Your own channel', 'Everything, forever, for the price of a sandwich.', 24, { b: 32, c: 10 }]]);
biz('football', '⚽', 'Sports club', 'Sport', 15000000, 9000000, { age: 21, standing: 40 }, 'Buying it is easy. Being forgiven is not.', [
  ['signing', 'Sign a star player', 'He kisses the badge at every club.', 9, 0.55, { q: 13, f: 12 }, 'Twenty-six goals and a statue.', 'His knee arrived separately.'],
  ['manager', 'Sack the manager', 'It is tradition.', 3, 0.5, { q: 10, m: -6 }, 'The new one shouts in a better language.', 'The new one was the old one.'],
  ['youth', 'Trust the youth team', 'They are children. They are terrifying.', 2, 0.65, { b: 8, f: 6, c: -2 }, 'A local boy scored. His whole street was in the stand.', 'They were relegated by some adults.'],
  ['cup', 'Go for the cup', 'Rest everyone else.', 1, 0.35, { cash: 26, f: 22 }, 'There was a bus with no roof, and you were on it.', 'You went out to a team with a postman in goal.']],
  [['academy', 'An academy', 'Forty boys and a physio.', 9, { q: 12, b: 6 }], ['kit', 'A better shirt deal', 'It is orange now. Sorry.', 3, { b: 13 }], ['ground', 'Expand the ground', 'They still sing the old name.', 21, { b: 24, c: 5 }]]);
biz('pharma', '💊', 'Pharmaceutical company', 'Health', 20000000, 13000000, { age: 32, standing: 55, clean: true }, 'Nine years, one pill, no promises.', [
  ['trial', 'Run a drug trial', 'It works in mice.', 11, 0.35, { cash: 55, q: 16, f: 10 }, 'It works in people.', 'It works in mice.'],
  ['price', 'Raise your prices', 'They cannot stop taking it.', 0, 0.8, { s: 24, f: -16 }, 'The graph went up. So did the letters.', 'You were asked to explain it, on television.'],
  ['charity', 'Give it away abroad', 'Where it is needed most.', 5, 0.98, { f: 18, q: 4 }, 'A village named a well after your company.', 'The boat was late.'],
  ['patent', 'Defend a patent', 'With forty lawyers.', 4, 0.6, { b: 11 }, 'Seven more years.', 'The judge had asthma.']],
  [['lab', 'New laboratories', 'Very white. Very quiet.', 15, { q: 18 }], ['plant', 'Your own plant', 'It makes four million a day.', 18, { c: -10, b: 6 }], ['vaccines', 'A vaccine line', 'For next time.', 14, { b: 17, f: 8 }]]);
biz('telecom', '📡', 'Phone company', 'Technology', 25000000, 15000000, { age: 30, standing: 45 }, 'You are thanked only when it is down.', [
  ['plans', 'Simplify the plans', 'From ninety-one to three.', 1, 0.8, { q: 9, f: 7 }, 'Someone understood their bill and cried.', 'There are now ninety-four.'],
  ['rural', 'Reach the valleys', 'One mast, eleven sheep.', 6, 0.9, { f: 11, b: 6, c: 2 }, 'A grandmother saw a baby that afternoon.', 'The sheep pulled it down.'],
  ['fees', 'Add a small fee', 'It is called an adjustment.', 0, 0.75, { s: 15, f: -11 }, 'Nobody noticed, then everybody did.', 'A schoolboy noticed. He is famous now.'],
  ['phones', 'Exclusive phone deal', 'It folds, for some reason.', 5, 0.6, { cash: 19, f: 6 }, 'They queued in the snow.', 'It folds. Only once.']],
  [['masts', 'Next-generation masts', 'Faster than thought.', 17, { q: 15, b: 9 }], ['cable', 'An undersea cable', 'A shark is interested.', 24, { b: 24 }], ['service', 'Human beings on the line', 'They answer. With a name.', 6, { q: 9, f: 10, c: 3 }]]);
biz('bank', '🏦', 'Private bank', 'Finance', 50000000, 24000000, { age: 35, standing: 65, clean: true }, 'Marble, silence and other people\'s money.', [
  ['clients', 'Court rich clients', 'You will need a yacht, or a friend with one.', 2, 0.65, { b: 9, f: 5 }, 'He moved it all in one phone call.', 'He moved it all in one phone call, away.'],
  ['lend', 'Lend more freely', 'What could happen?', 0, 0.6, { cash: 34, q: -6 }, 'They paid it back, with flowers.', 'What could happen happened.'],
  ['quiet', 'Open some quiet accounts', 'Numbers, no names.', 0, 0.6, { cash: 40, heat: 14, f: -4 }, 'Nobody asked where it came from, least of all you.', 'A man from the treasury asked where it came from.'],
  ['trust', 'Refuse a bad client', 'He was wearing a very good coat.', 0, 0.98, { q: 10, f: 9 }, 'He was arrested in the coat.', 'He bought the building opposite.']],
  [['digital', 'A bank in a phone', 'The marble is now blue.', 9, { b: 18 }], ['vault', 'A deeper vault', 'Even you do not have the code.', 6, { q: 13 }], ['abroad', 'A branch by a lake', 'Very discreet. Very cold.', 20, { b: 22, c: 7 }]]);
biz('airline', '✈️', 'Airline', 'Transport', 90000000, 60000000, { age: 35, standing: 65 }, 'The fastest way to make a small fortune from a large one.', [
  ['route', 'Open a new route', 'Somewhere warm with a short runway.', 4, 0.6, { b: 9, f: 4 }, 'It was full by March.', 'It was full of priests, once.'],
  ['fares', 'Sell seats for nothing', 'Then charge for the window.', 0, 0.75, { s: 17, f: -9 }, 'They paid for the bag, the seat and the air.', 'There was a song about you.'],
  ['service', 'Bring back the hot meal', 'With a small spoon.', 2, 0.9, { q: 12, f: 8 }, 'People kept the spoon.', 'It was fish. It was all fish.'],
  ['fuel', 'Buy fuel ahead', 'Bet on the weather and three presidents.', 5, 0.5, { cash: 21 }, 'You were right, and everyone else was grounded.', 'You own a lake of it, at last year\'s price.']],
  [['fleet', 'New planes', 'They whisper.', 20, { c: -11, q: 9 }], ['lounge', 'A lounge', 'Olives, silence, contempt.', 4, { q: 10, b: 5 }], ['cargo', 'Carry cargo', 'Roses, horses, one tank.', 9, { b: 16 }]]);

const BIZ_BY_ID = Object.fromEntries(BIZ_TYPES.map(b => [b.id, b]));
~~~~

## Step 5.3: Edit `js/money.js`, line 147

FIND (starts at line 147):

~~~~js
      <div class="kv"><span class="muted">Home equity</span><span>${fmtMoney(homeEquity(G))}</span></div>
~~~~

REPLACE WITH:

~~~~js
      <div class="kv"><span class="muted">Home equity</span><span>${fmtMoney(homeEquity(G))}</span></div>
      ${p.biz && p.biz.length ? `<div class="kv"><span class="muted">Businesses</span><span>${fmtMoney(bizWorth(G))}</span></div>` : ''}
~~~~

## Step 5.4: Edit `js/state.js`, line 201

FIND (starts at line 201):

~~~~js
}
function netWorth(s) {
~~~~

REPLACE WITH:

~~~~js
}
// Other files add what you own: NET_WORTH_HOOKS.push(s => amount)
const NET_WORTH_HOOKS = [];
function netWorth(s) {
~~~~

## Step 5.5: Edit `js/state.js`, line 208

FIND (starts at line 208):

~~~~js
  return p.money + savings + homes - p.debt;
~~~~

REPLACE WITH:

~~~~js
  const other = NET_WORTH_HOOKS.reduce((t, fn) => t + fn(s), 0);
  return p.money + savings + homes + other - p.debt;
~~~~

## Step 5.6: Edit `index.html`, line 35

FIND (starts at line 35):

~~~~html
  <script src="js/money.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/money.js"></script>
  <script src="js/business_data.js"></script>
  <script src="js/business.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 5
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- With $150,000, open a cafe, make four moves and age up twice.
- Read the line that explains last year.

## Commit

```bash
git add -A && git commit -m "Build phase 5: 23 kinds of business"
```
