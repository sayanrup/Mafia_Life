/* ============================================================
   SECOND CHANCE - running a business

   person.biz = [{ id, type, name, level, cash, quality, fame, morale,
     price, ads, manager, boost, cost, now (sales this year %), done: [],
     years, last: { sales, costs, profit, why }, invested, own (%),
     want: which of the BIZ_GOODS lines people are asking for }]
   Its people, its yearly question and what it pays out: js/bizteam.js
   ============================================================ */

const BIZ_MOVES = 6; // type actions per business per year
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
// Companies that a board runs for you do not take up your time.
const bizBusy = s => s.person.biz.filter(b => !boardRuns(b)).length;
function hasVenture(s) { return (s.person.biz || []).length > 0 || ((s.person.hustles && s.person.hustles.list) || []).some(h => !h.paused); }
function bizById(s, id) { return s.person.biz.find(b => b.id === id); }
function bizCosts(b) {
  const t = BIZ_BY_ID[b.type];
  return Math.round(t.costs * Math.pow(1.35, b.level - 1) * (1 + Math.max(-18, b.cost) / 100) + teamPay(b));
}
// The first improvements matter most: gains flatten out toward `top`.
function flatten(v, top) { return v <= 0 ? v : top * (1 - Math.exp(-v / top)); }
function bizSales(s, b, luck) {
  const t = BIZ_BY_ID[b.type];
  const pr = PRICE_LEVELS[b.price];
  const fit = b.price === 'premium' ? 0.86 + b.quality / 350 : b.price === 'cheap' ? 1.02 - b.quality / 900 : 1;
  return Math.round(t.costs * Math.pow(1.35, b.level - 1) * 1.075 * (0.78 + b.quality * 0.0038) * (0.88 + b.fame * 0.002) * (0.92 + b.morale / 625) * teamLift(b) * pr.sales * pr.margin * fit
    * (1 + flatten(b.boost, 20) / 100) * (1 + flatten(b.now, 14) / 100) * economyFactor(s) * (luck || 1));
}
function bizValue(b) {
  const t = BIZ_BY_ID[b.type];
  const assets = t.price * 0.62 * Math.pow(1.3, b.level - 1);
  const profit = b.last ? Math.max(0, b.last.profit) : 0;
  return Math.max(0, Math.round((assets + profit * 3.2) * (0.75 + b.fame / 200) + b.cash));
}
function bizWorth(s) { return (s.person.biz || []).reduce((t, b) => t + Math.round(bizCap(b) * b.own / 100), 0); }

function bizBlocker(s, t) {
  const p = s.person;
  if (p.prison) return 'Not from prison.';
  if (p.age < t.needs.age) return `Needs age ${t.needs.age}.`;
  if (t.needs.clean && p.crime.record > 0) return 'Needs a clean record.';
  if (standing(s) < t.needs.standing) return `Needs a standing of ${t.needs.standing}. Yours is ${standing(s)}.`;
  if (bizBusy(s) >= bizSlots(s)) return `You can run ${bizSlots(s)} at a time. Smarts 65 and 80, or a manager, give you more.`;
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
  const b = { id: uid('b'), type, name, level: 1, cash: Math.round(t.costs * 0.08), quality: 45, fame: 28, morale: 60, price: 'fair', ads: 'none', manager: false, boost: 0, cost: 0, now: 0, done: [], years: 0, last: null, invested: t.price, own: 100, red: 0, keep: 50, team: [], later: [], ask: null };
  ensureTeam(b);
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
  b.moves = (b.moves || []).concat(aid);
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
  if (!b || !['price', 'ads'].includes(key)) return null;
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
  if (!b) return null;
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
const goodAt = (b, i) => { const g = (BIZ_GOODS[b.type] || [])[i]; return !g ? null : Array.isArray(g) ? { name: g[0], x: g[1], s: g[2], q: g[3] } : { name: g, x: 1, s: 2, q: 0 }; };
/* Stocking up: one to five lines, one press each. The one people are asking for
   sells best. An empty shop sells less. */
function stockCost(b) { return Math.round(bizCosts(b) * 0.012 / 10) * 10; }
function stockedLines(s, b) { return (BIZ_GOODS[b.type] || []).filter((_, i) => usedThisYear(s, `stock_${b.id}_${i}`)).length; }
registerPopup('biz_stock', (s, id) => {
  const b = bizById(s, id);
  const goods = b && BIZ_GOODS[b.type];
  if (!goods) return null;
  const cost = stockCost(b);
  return { title: `Stock up ${b.name}`, text: `${stockedLines(s, b)} of ${goods.length} in. ${goods.length > 1 ? `People keep asking for <b>${goodAt(b, (b.want || 0) % goods.length).name.toLowerCase()}</b>.` : ''} The till holds ${fmtMoney(b.cash)}.`,
    options: goods.map((_, i) => { const g = goodAt(b, i); const c = Math.round(cost * g.x); const hot = i === (b.want || 0) % goods.length; return { label: g.name, desc: hot ? 'What everyone wants this year.' : g.q ? 'Dearer, and better.' : 'Always useful.', fx: [[fmtMoney(c), 'cost'], [`Sales this year +${g.s + (hot ? 4 : 0)}%`], ...(g.q ? [[`Quality +${g.q}`]] : [])], act: 'biz_stock_buy', args: [id, i], locked: usedThisYear(s, `stock_${id}_${i}`) ? 'You have it in.' : b.cash < c ? `Needs ${fmtMoney(c)} in the till.` : null }; }), close: 'Done' };
});
registerAct('biz_stock_buy', (s, id, i) => {
  const b = bizById(s, id);
  const goods = b && BIZ_GOODS[b.type];
  if (!goods || !goods[i] || usedThisYear(s, `stock_${id}_${i}`)) return null;
  const g = goodAt(b, i);
  const cost = Math.round(stockCost(b) * g.x);
  if (b.cash < cost) return { ok: false, text: `Needs ${fmtMoney(cost)} in the till.` };
  markUsed(s, `stock_${id}_${i}`);
  b.cash -= cost;
  b.now += g.s + (i === (b.want || 0) % goods.length ? 4 : 0);
  if (g.q) b.quality = clamp(b.quality + g.q, 0, 100);
  b.stocked = (b.stocked || 0) + 1;
  b.lines = (b.lines || []).concat(i);
  return { popup: 'biz_stock', args: [id] };
});
function sellBusiness(s, id, pct) {
  const b = bizById(s, id);
  if (!b) return { ok: false, text: 'You do not own that.' };
  const got = Math.round(bizCap(b) * b.own / 100 * (pct || 1));
  const tax = Math.round(Math.max(0, got - b.invested) * 0.18);
  s.person.money += got - tax;
  s.person.biz = s.person.biz.filter(x => x.id !== id);
  rememberBiz(s, b, 'sold', got);
  log(s, `You sold ${b.name} for ${fmtMoney(got)}.`, 'milestone');
  return { ok: true, title: 'Sold', text: `${fmtMoney(got)}, less ${fmtMoney(tax)} in tax. You gave them the keys, and told them about the back door.` };
}
// Bought it this year? Everybody knows what you paid.
const sellRate = b => (b.isNew ? 0.72 : 0.95);
registerAct('biz_sell', (s, id) => { const b = bizById(s, id); return sellBusiness(s, id, b ? sellRate(b) : 0.95); });
registerAct('biz_close', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  const got = Math.round(BIZ_BY_ID[b.type].price * 0.25 + Math.max(0, b.cash));
  s.person.money += got;
  s.person.biz = s.person.biz.filter(x => x.id !== id);
  rememberBiz(s, b, 'closed', got);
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
  return { title: t.name, icon: t.icon, text: t.desc, html: kvRow('To open', fmtMoney(t.price)) + kvRow('Costs', `${fmtMoney(t.costs)} a year`) + kvRow('Your standing', standing(s)), options: [{ label: 'Choose a name', act: 'biz_names', args: [type], locked: bizBlocker(s, t) }] };
});
registerAct('biz_names', (s, type) => ({ popup: 'biz_name', args: [type, bizNames()] }));
registerPopup('biz_name', (s, type, names) => ({ title: 'What is it called?', options: names.map(n => ({ label: n, act: 'biz_found', args: [type, n] })).concat([{ label: 'More ideas', act: 'biz_names', args: [type] }]) }));
registerAct('biz_found', (s, type, name) => foundBusiness(s, type, name));

registerPopup('biz_run', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  const row = (key, table, val) => Object.entries(table).map(([k, v]) => `<button class="chip ${val === k ? 'on' : ''}" ${actAttr('biz_set', id, key, k)}>${v.label || v[0]}</button>`).join('');
  return { title: `Run ${b.name}`, html: `<p class="eyebrow">Prices</p><div class="chip-row">${row('price', PRICE_LEVELS, b.price)}</div><div class="small muted">Premium only works with real quality.</div>
    <p class="eyebrow" style="margin-top:12px">Advertising</p><div class="chip-row">${row('ads', AD_LEVELS, b.ads)}</div><div class="small muted">Costs up to 10% of sales. Fame fades without it.</div><div style="height:10px"></div>`,
  options: [{ label: b.manager ? `${esc(managerOf(b).first)} runs it for you` : 'Find a manager', icon: '🗝️', desc: b.manager ? 'See how they are.' : `From about ${fmtMoney(bizWage(b) * 1.8)} a year here. Or promote somebody of your own.`, act: 'popup_open', args: b.manager ? ['team_one', id, managerOf(b).id] : ['team_hire', id] },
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
  o.unshift({ label: 'Put that in', icon: '📥', act: 'biz_custom', args: [id, 'in'], locked: p.money < 1 ? 'You have no cash.' : null }, { label: 'Take that out', icon: '📤', desc: 'Taxed at 20%.', act: 'biz_custom', args: [id, 'out'], locked: b.cash < 1 ? 'The till is empty.' : null });
  return { title: `Money in ${b.name}`, text: `The till holds ${fmtMoney(b.cash)}. You have ${fmtMoney(p.money)}.`, html: amountBox('12,500'), options: o };
});
registerPopup('biz_exit', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  return { title: `Leave ${b.name}?`, options: [{ label: `Sell for about ${fmtMoney(bizCap(b) * b.own / 100 * sellRate(b))}`, desc: `${b.isNew ? 'You have only just bought it, and they know what you paid. ' : ''}You have put in ${fmtMoney(b.invested)}.`, act: 'biz_sell', args: [id] },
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
  yearTeam(s, b);
  // `b.stocked` is what you had in when the year turned (s.used is already cleared).
  const goods = BIZ_GOODS[b.type];
  if (goods) {
    const lines = b.stocked || 0;
    if (!lines && !b.manager) { b.now -= 6; log(s, `${b.name} had half-empty shelves for most of the year.`, 'career'); }
    b.stocked = 0; b.lines = [];
    b.want = rand(0, goods.length - 1);
  }
  b.years++;
  if (chance(0.35)) { const e = pick(BIZ_EVENTS); applyBizFx(s, b, e[1]); log(s, `${b.name}: ${e[0]}`, 'career'); }
  const sales = bizSales(s, b, rand(88, 113) / 100);
  const adCost = Math.round(sales * AD_LEVELS[b.ads][1]);
  const costs = bizCosts(b) + adCost;
  const profit = sales - costs;
  const parts = [[b.quality - 55, 'quality'], [b.fame - 45, 'fame'], [(economyFactor(s) - 1) * 130, 'the economy'], [b.now, 'what you did this year'], [b.morale - 58, 'your staff']].sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]));
  b.last = { sales, costs, profit, why: `${parts[0][0] >= 0 ? 'Helped' : 'Held back'} most by ${parts[0][1]}.` };
  splitProfit(s, b, profit);
  // Without attention, things slip.
  b.fame = clamp(b.fame - 5 + AD_LEVELS[b.ads][2] + (b.quality > 70 ? 2 : 0), 0, 100);
  b.quality = clamp(b.quality - (b.manager ? 2 : 3), 0, 100);
  b.morale = clamp(b.morale - 3 - (b.now > 25 ? 4 : 0), 0, 100);
  b.now = 0;
  adjust(s, { stress: b.manager ? 1 : 3 });
  log(s, `${b.name} ${profit >= 0 ? 'made' : 'lost'} ${fmtMoney(Math.abs(profit))}. ${b.last.why}`, 'money');
  if (billsDue(s, b)) return;
  afterBiz(s, b);
}

NET_WORTH_HOOKS.push(bizWorth);
function ensureBiz(s) { s.person.biz = s.person.biz || []; s.person.biz.forEach(b => { if (b.own === undefined) b.own = 100; if (b.red === undefined) b.red = 0; if (b.listed === undefined) b.listed = b.own < 100; ensureTeam(b); }); }
registerSystem({
  id: 'business', order: 52, init: ensureBiz, migrate: ensureBiz,
  heir(oldS, ns) {
    ensureBiz(ns);
    const share = heirEvery(oldS);
    // What is in the trust goes to the person it is for, whole; the rest is shared out.
    const t = oldS.person.trust; const f = trustFor(oldS);
    const mineNow = (b, i) => (f && t && (t.biz || []).includes(b.id) ? f.id === oldS.inherit.id : i % share === 0);
    const all = oldS.person.biz || [];
    ns.person.biz = all.filter(mineNow).map(b => Object.assign({}, b));
    all.filter((b, i) => !mineNow(b, i)).forEach(b => { rememberBiz(ns, b, 'family', 0); log(ns, `${b.name} went to somebody else in the family.`, 'money'); });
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
  const value = Math.round(bizCap(b) * b.own / 100);
  const head = `<div class="card"><h2>${px(t.icon)} ${esc(b.name)}</h2>${renderTrouble(b)}<div class="muted">${t.name}, level ${b.level}${boardRuns(b) ? ', run by the board' : b.manager && managerOf(b) ? `, run by ${esc(managerOf(b).first)}` : ''}${b.own < 100 ? `, you own ${b.own}%` : ''}</div>
    ${kvRow('Till', fmtMoney(b.cash))}${b.last ? kvRow('Last year', `<span class="${b.last.profit < 0 ? 'debt' : 'gain'}">${b.last.profit < 0 ? '-' : '+'}${fmtMoney(Math.abs(b.last.profit))}</span>`) : ''}${kvRow('Worth', fmtMoney(value))}${sizeLike(bizValue(b)) ? kvRow('About as big as', sizeLike(bizValue(b))) : ''}`;
  if (BIZ_OPEN !== b.id && G.person.biz.length > 1) return `${head}<div class="row"><button onclick="uiBiz('${b.id}')">Open</button></div></div>`;
  const cost = x => Math.round(t.price * x / 100 * Math.pow(1.25, b.level - 1));
  if (boardRuns(b)) return `${head}${renderBoardNote(b)}<div class="row">${actBtn('Leave', 'popup_open', ['biz_exit', b.id])}</div></div>`;
  if (BIZ_TAB !== 'run') return `${head}${bizTabs(b)}${BIZ_TAB === 'team' ? renderBizTeam(b) : BIZ_TAB === 'ask' ? renderBizAsk(b) : BIZ_TAB === 'own' ? renderBizOwners(b) : renderBizMoney(b)}</div>`;
  return `${head}${bizTabs(b)}${b.last ? `<div class="small muted">Sales ${fmtMoney(b.last.sales)}, costs ${fmtMoney(b.last.costs)}. ${b.last.why}</div>` : '<div class="small muted">Your first year. It usually loses a little money.</div>'}
    ${statBar('Quality', b.quality)}${statBar('Fame', b.fame)}${statBar('Staff morale', b.morale)}${renderVision(b)}
    <div class="row wrap">${actBtn('Run it', 'popup_open', ['biz_run', b.id])}${BIZ_GOODS[b.type] ? actBtn(`Stock up (${stockedLines(G, b)}/${BIZ_GOODS[b.type].length})`, 'popup_open', ['biz_stock', b.id]) : ''}${actBtn('Money', 'popup_open', ['biz_money', b.id])}${actBtn('Leave', 'popup_open', ['biz_exit', b.id])}</div>
    <p class="eyebrow" style="margin-top:14px">${left > 0 ? `${left} of ${BIZ_MOVES} moves left this year` : 'No moves left this year'}</p>
    <div class="opts">${t.actions.map(a => optionButton({ label: a[1], desc: `${a[2]} ${oddsWord(a[4])}.`, fx: (a[3] ? [[fmtMoney(cost(a[3])), 'cost']] : []).concat(bizFxTags(a[5])), act: 'biz_do', args: [b.id, a[0]], locked: usedThisYear(G, `biz_${b.id}_${a[0]}`) ? 'Done this year.' : left <= 0 ? 'No moves left this year.' : b.cash < cost(a[3]) ? `Needs ${fmtMoney(cost(a[3]))} in the till.` : null })).join('')}</div>
    <p class="eyebrow" style="margin-top:14px">Build it up</p>
    <div class="opts">${optionButton({ label: `Grow to level ${b.level + 1}`, desc: 'About a third more of everything.', fx: [[fmtMoney(bizLevelCost(b)), 'cost']], act: 'biz_level', args: [b.id], locked: b.cash < bizLevelCost(b) ? `Needs ${fmtMoney(bizLevelCost(b))} in the till.` : null })}
      ${t.upgrades.map(u => { const c = Math.round(t.price * u[3] / 100); return optionButton({ label: u[1], desc: u[2], fx: [[fmtMoney(c), 'cost']].concat(bizFxTags(u[4])), act: 'biz_upgrade', args: [b.id, u[0]], locked: b.done.includes(u[0]) ? 'Done.' : b.cash < c ? `Needs ${fmtMoney(c)} in the till.` : null }); }).join('')}</div></div>`;
}
function renderBusiness() {
  const p = G.person;
  if (p.biz.length && !bizById(G, BIZ_OPEN)) BIZ_OPEN = p.biz[0].id;
  const rows = BIZ_TYPES.map(t => ({ t, b: bizBlocker(G, t) }));
  const kinds = [...new Set(BIZ_TYPES.map(t => t.industry))];
  const list = rows.filter(r => BIZ_FILTER === 'all' || (BIZ_FILTER === 'open' ? !r.b || p.money >= r.t.price * 0.25 : r.t.industry === BIZ_FILTER));
  return `${renderProd()}${p.biz.map(renderBizCard).join('')}${renderBizPast(G)}
    ${renderSales(G)}<div class="card"><h2>Start a business</h2>${kvRow('Your standing', `${standing(G)} of 100`)}${kvRow('Running', `${bizBusy(G)} of ${bizSlots(G)}`)}
      <div class="small muted">Standing comes from karma, wealth, your job and a clean record.</div>
      <div class="chips" style="margin:8px 0"><button class="chip ${BIZ_FILTER === 'open' ? 'on' : ''}" onclick="uiBizFilter('open')">Within reach</button><button class="chip ${BIZ_FILTER === 'all' ? 'on' : ''}" onclick="uiBizFilter('all')">All ${BIZ_TYPES.length}</button>${kinds.map(k => `<button class="chip ${BIZ_FILTER === k ? 'on' : ''}" onclick="uiBizFilter('${k}')">${k}</button>`).join('')}</div>
      <div class="opts">${list.map(({ t, b }) => optionButton({ icon: t.icon, label: t.name, desc: t.desc, fx: [[fmtMoney(t.price), 'cost'], [`${fmtMoney(t.costs)} a year to run`, 'cost']], act: 'popup_open', args: ['biz_new', t.id], locked: b })).join('') || '<div class="muted">Nothing within reach yet. Try "All" to see what is out there.</div>'}</div></div>`;
}
registerTab({ id: 'business', label: 'Business', order: 43, show: s => s.person.age >= 18, render: () => renderBusiness() });
