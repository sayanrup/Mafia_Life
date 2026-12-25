# Build phase 6: the corporate world

Verdant lets you buy other people's companies. So do we.

**Model:** Haiku, low effort. **Steps:** 3. **Files changed:** `index.html`, `js/corporate.js`, `js/money.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- 36 living companies, local to global, on and off the exchange
- Buy outright, make an offer, buy shares quietly, or go for control
- Choose the chief executive and the plan, take dividends, answer the board
- Break a company up, or float your own business

## How it is put together

- `s.corp` is created the first time the screen opens, so saves stay small.
- Over 50% is control. Everything else is a stake.

## Step 6.1: Create `js/corporate.js` (286 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - the corporate world: buying other companies

   s.corp = { companies: [{ id, name, type, scale, value, margin, trend,
     listed, asking, boss: { name, style, skill }, stake, paid, plan,
     question }], news: [{ age, text }] }
   Over 50% makes it yours: you choose the chief executive and the plan,
   take dividends and answer one board question a year.
   ============================================================ */

const CORP_LIMIT = 8;
const BOSS_STYLES = {
  steady: { label: 'Steady', grow: 0, margin: 0, swing: 0.6 }, cutter: { label: 'Cost-cutter', grow: -1, margin: 1.5, swing: 1 }, dreamer: { label: 'Dreamer', grow: 2, margin: -0.5, swing: 1.7 },
  builder: { label: 'Empire-builder', grow: 1.5, margin: -0.3, swing: 1.2 }, fixer: { label: 'Fixer', grow: -0.5, margin: 0.5, swing: 0.9 }, crook: { label: 'Too charming', grow: 1, margin: 1, swing: 1.4 }
};
const CORP_PLANS = {
  steady: { label: 'Steady as it goes', grow: 0, pay: 0.5, desc: 'Half of profit comes to the owners.' }, grow: { label: 'Grow', grow: 4, pay: 0.1, desc: 'Almost everything goes back in.' },
  milk: { label: 'Take the money', grow: -5, pay: 0.95, desc: 'Big dividends. The company shrinks.' }, clean: { label: 'Do it properly', grow: 1, pay: 0.35, desc: 'Fewer scandals, better sleep, karma.' }
};
const CORP_A = ['Gull', 'Harrow', 'Tern', 'Vesper', 'Alder', 'Marlow', 'Quill', 'Orrin', 'Fable', 'Cobalt', 'Saint', 'Linden', 'Rook', 'Ember', 'Hollis', 'Juniper', 'Pike', 'Sable', 'Wren', 'Castor'];
const CORP_B = { Retail: 'Stores', Food: 'Kitchens', Media: 'Press', Automotive: 'Motors', Property: 'Estates', Nightlife: 'Rooms', Fitness: 'Athletic', Fashion: 'Apparel', Hospitality: 'Hotels', Technology: 'Systems', Sport: 'United', Entertainment: 'Pictures', Health: 'Pharma', Finance: 'Trust', Transport: 'Air' };

function newCompany(scale) {
  const range = { local: [250000, 3000000], national: [8000000, 400000000], global: [900000000, 12000000000] }[scale];
  const pool = BIZ_TYPES.filter(t => scale === 'local' ? t.price < 700000 : scale === 'national' ? t.price > 200000 : t.price > 5000000);
  const t = pick(pool);
  const value = Math.round(range[0] * Math.pow(range[1] / range[0], Math.random()) / 1000) * 1000;
  const g = pick(['male', 'female']);
  return { id: uid('c'), name: `${pick(CORP_A)} ${CORP_B[t.industry]}`, type: t.id, scale, value, margin: rand(4, 16), trend: rand(-4, 6), listed: scale !== 'local' && chance(0.6), asking: null,
    boss: { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, style: pick(Object.keys(BOSS_STYLES)), skill: rand(25, 90) }, stake: 0, paid: 0, plan: 'steady', question: null };
}
function freshCorp() {
  const companies = [];
  const names = new Set();
  const want = { local: 14, national: 16, global: 6 };
  for (const [scale, n] of Object.entries(want)) for (let i = 0; i < n; i++) { let c = newCompany(scale); for (let k = 0; k < 12 && names.has(c.name); k++) c = newCompany(scale); if (names.has(c.name)) continue; names.add(c.name); companies.push(c); }
  companies.forEach(c => { if (chance(0.22)) c.asking = Math.round(c.value * rand(85, 125) / 100); });
  return { companies, news: [] };
}
function corpOf(s) { return s.corp || (s.corp = freshCorp()); }
function companyById(s, id) { return corpOf(s).companies.find(c => c.id === id); }
function holdings(s) { return s.corp ? s.corp.companies.filter(c => c.stake > 0) : []; }
function controlled(s) { return holdings(s).filter(c => c.stake > 50); }
function corpWorth(s) { return holdings(s).reduce((t, c) => t + Math.round(c.value * c.stake / 100), 0); }
NET_WORTH_HOOKS.push(corpWorth);
function corpNews(s, text) { const n = corpOf(s).news; n.unshift({ age: s.person.age, text }); if (n.length > 12) n.pop(); }
function corpHealth(c) { return c.trend >= 4 ? 'Growing' : c.trend >= -1 ? 'Steady' : 'Struggling'; }

// Take a stake. Returns an error text, or null when done.
function buyStake(s, c, pct, cost) {
  const p = s.person;
  if (p.age < 18 || p.prison) return 'Not now.';
  if (p.money < cost) return `Needs ${fmtMoney(cost)}. You have ${fmtMoney(p.money)}.`;
  if (!c.stake && holdings(s).length >= CORP_LIMIT) return `You can hold ${CORP_LIMIT} companies.`;
  p.money -= cost;
  c.stake = Math.min(100, c.stake + pct);
  c.paid += cost;
  if (c.stake > 50) c.asking = null;
  return null;
}
// Two or more of a kind makes the regulator look up.
function regulatorBlocks(s, c) {
  const same = controlled(s).filter(x => BIZ_BY_ID[x.type].industry === BIZ_BY_ID[c.type].industry && x.scale !== 'local').length;
  return same >= 2 && chance(0.5);
}

registerAct('corp_buy', (s, id) => {
  const c = companyById(s, id);
  if (!c || !c.asking) return null;
  if (regulatorBlocks(s, c)) { corpNews(s, `The regulator stopped you buying ${c.name}.`); return { ok: true, title: 'Blocked', text: 'The regulator said you already own enough of that. They used the word "octopus".' }; }
  const err = buyStake(s, c, 100 - c.stake, Math.round(c.asking * (100 - c.stake) / 100));
  if (err) return { ok: false, text: err };
  corpNews(s, `You bought ${c.name}.`);
  log(s, `You bought ${c.name} outright.`, 'milestone');
  return { ok: true, title: 'It is yours', text: `You met the staff in the canteen. Someone asked whether the biscuits would continue. You own ${c.name}.` };
});
registerAct('corp_offer', (s, id, premium) => {
  const c = companyById(s, id);
  if (!c || usedThisYear(s, 'offer_' + id)) return null;
  markUsed(s, 'offer_' + id);
  const cost = Math.round(c.value * (1 + premium / 100) * (100 - c.stake) / 100);
  if (s.person.money < cost) return { ok: false, text: `Needs ${fmtMoney(cost)}. You have ${fmtMoney(s.person.money)}.` };
  const odds = 12 + premium * 1.4 - c.trend * 3 + (standing(s) - 40) / 2 + (c.listed ? -8 : 0);
  if (rand(1, 100) > odds) return { ok: true, title: 'No', text: pick(['The founder walked you to the door herself. She has a very strong handshake.', 'They were flattered. They were not for sale.', 'The answer came on paper so thick it would not fold.']) };
  if (regulatorBlocks(s, c)) return { ok: true, title: 'Blocked', text: 'They said yes. The regulator did not.' };
  buyStake(s, c, 100 - c.stake, cost);
  corpNews(s, `${c.name} agreed to your offer.`);
  log(s, `${c.name} accepted your offer of ${fmtMoney(cost)}.`, 'milestone');
  return { ok: true, title: 'Yes', text: `They shook on it over lunch, and only then ate. You own ${c.name}.` };
});
registerAct('corp_shares', (s, id, pct) => {
  const c = companyById(s, id);
  if (!c || !c.listed) return null;
  if (c.stake + pct > 49 && c.stake <= 50) return { ok: false, text: 'You cannot quietly buy more than 49%. Go for control openly.' };
  const err = buyStake(s, c, pct, Math.round(c.value * pct / 100));
  if (err) return { ok: false, text: err };
  c.value = Math.round(c.value * 1.01);
  return { ok: true, title: 'Shares bought', text: `You now hold ${c.stake}% of ${c.name}. ${c.stake >= 15 ? 'The board has started to use your first name.' : 'Nobody has noticed yet.'}` };
});
registerAct('corp_tender', (s, id) => {
  const c = companyById(s, id);
  if (!c || !c.listed || c.stake > 50 || usedThisYear(s, 'tender_' + id)) return null;
  const need = 51 - c.stake;
  const cost = Math.round(c.value * 1.3 * need / 100);
  if (s.person.money < cost) return { ok: false, text: `Needs ${fmtMoney(cost)}. You have ${fmtMoney(s.person.money)}.` };
  markUsed(s, 'tender_' + id);
  adjust(s, { stress: 8 });
  const odds = 30 + c.stake - c.trend * 3 + (standing(s) - 40) / 3 + s.person.stats.smarts / 8;
  if (rand(1, 100) <= odds && !regulatorBlocks(s, c)) {
    const err = buyStake(s, c, need, cost);
    if (err) return { ok: false, text: err };
    corpNews(s, `You took control of ${c.name}.`);
    log(s, `You took control of ${c.name} against the wishes of its board.`, 'milestone');
    return { ok: true, title: 'Hostile, and done', text: 'At midnight the last shareholder rang. He wanted to know if you were nice.' };
  }
  const fee = Math.round(cost * 0.03);
  s.person.money -= fee;
  corpNews(s, `Your bid for ${c.name} failed.`);
  return { ok: true, title: 'They fought you off', text: `A friendly giant bought the shares you needed. The lawyers cost ${fmtMoney(fee)}.` };
});
registerAct('corp_sell', (s, id, share) => {
  const c = companyById(s, id);
  if (!c || !c.stake) return null;
  const pct = share >= 1 ? c.stake : Math.max(1, Math.round(c.stake * share));
  const got = Math.round(c.value * pct / 100 * (c.listed ? 0.99 : 0.93));
  const basis = Math.round(c.paid * pct / c.stake);
  const tax = Math.round(Math.max(0, got - basis) * 0.18);
  s.person.money += got - tax;
  c.paid -= basis;
  c.stake -= pct;
  if (c.stake <= 0) { c.stake = 0; c.paid = 0; c.question = null; }
  log(s, `You sold ${pct}% of ${c.name} for ${fmtMoney(got)}.`, 'money');
  return { ok: true, title: 'Sold', text: `${fmtMoney(got)}, less ${fmtMoney(tax)} in tax.` };
});
registerAct('corp_strip', (s, id) => {
  const c = companyById(s, id);
  if (!c || c.stake <= 50) return null;
  const got = Math.round(c.value * c.stake / 100 * 1.08);
  s.person.money += got;
  adjust(s, { karma: -14, happiness: -3 });
  s.corp.companies = s.corp.companies.filter(x => x !== c);
  log(s, `You broke up ${c.name} and sold the pieces.`, 'milestone');
  return { ok: true, title: 'In pieces', text: `The buildings went first, then the name, then the lorries. ${fmtMoney(got)}. Somebody left a pair of boots at your gate.` };
});
registerAct('corp_plan', (s, id, plan) => { const c = companyById(s, id); if (!c || c.stake <= 50) return null; c.plan = plan; return { popup: 'company', args: [id] }; });
registerAct('corp_boss', (s, id, style) => {
  const c = companyById(s, id);
  if (!c || c.stake <= 50 || usedThisYear(s, 'boss_' + id)) return null;
  markUsed(s, 'boss_' + id);
  const g = pick(['male', 'female']);
  const old = c.boss.name;
  c.boss = { name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, style, skill: rand(35, 95) };
  c.value = Math.round(c.value * 0.98);
  return { ok: true, title: 'A new chief executive', text: `${old} left with a plant and a very large cheque. ${c.boss.name} has already moved the desk.` };
});

const BOARD_QUESTIONS = [
  ['A factory in a small town loses money. It is the town.', [['Close it', { value: 5, karma: -7 }, 'You saw the gates on the news. Somebody had tied flowers to them.'], ['Keep it', { value: -3, karma: 6 }, 'They wrote to you. Four hundred names, in different pens.'], ['Sell it to the workers', { value: 1, karma: 4 }, 'They painted it blue. It makes money now, which is annoying.']]],
  ['A rival wants to agree on prices. It would be a very quiet lunch.', [['Have the lunch', { value: 9, heat: 14, karma: -5 }, 'It was a good lunch. Nothing was written down, which somebody wrote down.'], ['Send it to the lawyers', { value: 0, karma: 3 }, 'The rival has since had other lunches, in prison.']]],
  ['The chief executive wants a jet.', [['One jet', { value: -2 }, 'It has a bedroom in it. For a two-hour flight.'], ['A train ticket', { value: 1 }, 'There was a photograph of it in the paper. The shares went up.']]],
  ['Something in the product makes people ill. Slightly. Some of them.', [['Recall everything', { value: -8, karma: 10 }, 'It cost a fortune, and people trusted you for thirty years.'], ['Fix it quietly', { value: -2, heat: 8, karma: -6 }, 'It was fixed. One engineer kept a copy of the email.'], ['Say nothing', { value: 3, heat: 18, karma: -14 }, 'You have started reading the letters page first.']]],
  ['You could buy a smaller company with very good ideas.', [['Buy it', { value: 7, cash: -0.03 }, 'You kept the ideas and, mostly, the people.'], ['Copy it', { value: 4, karma: -5 }, 'Theirs was better. Yours was cheaper.'], ['Leave them be', { value: 0, karma: 2 }, 'They are enormous now. They sent you a card.']]],
  ['The staff want a share of the profits.', [['Yes', { value: 3, karma: 7 }, 'Nobody has called in sick on a Friday since.'], ['No', { value: -2, karma: -3 }, 'There was a very quiet strike. The coffee was terrible for a month.']]],
  ['A newspaper has the story. Your friend owns the newspaper.', [['Call your friend', { value: 2, heat: 5, karma: -4 }, 'It ran on page thirty, under a crossword.'], ['Tell it yourself, first', { value: -1, karma: 6 }, 'It was over by the weekend. They had nothing left to find.']]]
];
registerPopup('corp_question', (s, id) => {
  const c = companyById(s, id);
  if (!c || c.question === null || c.question === undefined) return null;
  const q = BOARD_QUESTIONS[c.question];
  return { title: `The board of ${c.name}`, text: q[0], options: q[1].map((o, i) => ({ label: o[0], act: 'corp_answer', args: [id, i] })) };
});
registerAct('corp_answer', (s, id, i) => {
  const c = companyById(s, id);
  if (!c || c.question === null) return null;
  const o = BOARD_QUESTIONS[c.question][1][i];
  c.question = null;
  c.value = Math.round(c.value * (1 + (o[1].value || 0) / 100));
  // Some answers cost you: a share of the company's value, at most half your cash.
  if (o[1].cash) s.person.money -= Math.round(Math.min(c.value * -o[1].cash, Math.max(0, s.person.money) * 0.5));
  if (o[1].karma) adjust(s, { karma: o[1].karma });
  if (o[1].heat) addLawHeat(s, o[1].heat);
  return { ok: true, title: c.name, text: o[2] };
});

// Float your own business on the exchange.
function floatBlocker(b) {
  if (b.own < 100) return 'Already listed.';
  if (b.years < 5) return `Needs five years of trading. It has ${b.years}.`;
  if (!b.last || b.last.sales < 750000) return 'Needs sales of $750,000 a year.';
  if (b.last.profit <= 0) return 'Needs a year in profit.';
  return null;
}
registerPopup('corp_float', s => ({ title: 'Go public', text: 'Sell part of a business to strangers. You keep running it, and they keep an eye on you.', options: s.person.biz.map(b => ({ label: `Float 40% of ${b.name}`, desc: `About ${fmtMoney(bizValue(b) * 0.4 * 1.35)} for you.`, act: 'corp_ipo', args: [b.id], locked: floatBlocker(b) })) }));
registerAct('corp_ipo', (s, id) => {
  const b = bizById(s, id);
  if (!b || floatBlocker(b)) return null;
  const got = Math.round(bizValue(b) * 0.4 * 1.35 * economyFactor(s));
  b.own = 60;
  b.fame = clamp(b.fame + 15, 0, 100);
  s.person.money += got;
  adjust(s, { happiness: 12, stress: 6 });
  log(s, `${b.name} went public. You sold 40% for ${fmtMoney(got)}.`, 'milestone');
  return { ok: true, title: 'You rang the bell', text: `It was heavier than it looked. ${fmtMoney(got)}, and four thousand new people who want to know how you are.` };
});

registerPopup('company', (s, id) => {
  const c = companyById(s, id);
  if (!c) return null;
  const p = s.person;
  const t = BIZ_BY_ID[c.type];
  const mine = c.stake > 50;
  const need = v => p.money < v ? `Needs ${fmtMoney(v)}. You have ${fmtMoney(p.money)}.` : null;
  const o = [];
  if (mine) {
    if (c.question !== null && c.question !== undefined) o.push({ label: 'The board has a question', desc: 'Answer it, or the chief executive will.', act: 'popup_open', args: ['corp_question', id] });
    for (const [k, v] of Object.entries(CORP_PLANS)) o.push({ label: `Plan: ${v.label}`, desc: v.desc, act: 'corp_plan', args: [id, k], locked: c.plan === k ? 'The plan now.' : null });
    o.push({ label: 'Change the chief executive', desc: `Now ${c.boss.name}.`, act: 'popup_open', args: ['corp_bosses', id], locked: usedThisYear(s, 'boss_' + id) ? 'Once a year.' : null });
    o.push({ label: 'Break it up', desc: 'Worth a little more in pieces. People will remember.', fx: [['Karma -14', 'down']], act: 'corp_strip', args: [id] });
  } else {
    if (c.asking) { const v = Math.round(c.asking * (100 - c.stake) / 100); o.push({ label: `Buy it for ${fmtMoney(v)}`, desc: 'It is for sale.', act: 'corp_buy', args: [id], locked: need(v) }); }
    else for (const pr of [15, 40]) { const v = Math.round(c.value * (1 + pr / 100) * (100 - c.stake) / 100); o.push({ label: `Offer ${pr}% over its value`, desc: `${fmtMoney(v)}. ${pr > 20 ? 'Hard to refuse.' : 'They may laugh.'}`, act: 'corp_offer', args: [id, pr], locked: usedThisYear(s, 'offer_' + id) ? 'One offer a year.' : need(v) }); }
    if (c.listed) {
      for (const pct of [1, 5, 15]) if (c.stake + pct <= 49) o.push({ label: `Buy ${pct}% of the shares`, desc: fmtMoney(c.value * pct / 100), act: 'corp_shares', args: [id, pct], locked: need(c.value * pct / 100) });
      const v = Math.round(c.value * 1.3 * (51 - c.stake) / 100); o.push({ label: 'Go for control', desc: `Bid ${fmtMoney(v)} for enough shares to run it, whether they like it or not.`, act: 'corp_tender', args: [id], locked: usedThisYear(s, 'tender_' + id) ? 'One bid a year.' : need(v) });
    }
  }
  if (c.stake) o.push({ label: 'Sell half your stake', desc: fmtMoney(c.value * c.stake / 200), act: 'corp_sell', args: [id, 0.5] }, { label: 'Sell it all', desc: fmtMoney(c.value * c.stake / 100), act: 'corp_sell', args: [id, 1] });
  return { title: c.name, text: `${t.name}, ${c.scale}. ${c.listed ? 'On the exchange.' : 'Private.'}`, html: kvRow('Value', fmtMoney(c.value)) + kvRow('Profit', `${fmtMoney(c.value * c.margin / 100)} a year`) + kvRow('Health', corpHealth(c)) + kvRow('Chief executive', `${c.boss.name} (${BOSS_STYLES[c.boss.style].label.toLowerCase()})`) + kvRow('You own', `${c.stake}%`) + '<div style="height:10px"></div>', options: o };
});
registerPopup('corp_bosses', (s, id) => ({ title: 'Who should run it?', options: Object.entries(BOSS_STYLES).map(([k, v]) => ({ label: v.label, desc: `Growth ${v.grow >= 0 ? '+' : ''}${v.grow}, margin ${v.margin >= 0 ? '+' : ''}${v.margin}. ${v.swing > 1.2 ? 'Big swings.' : v.swing < 0.8 ? 'Few surprises.' : ''}`, act: 'corp_boss', args: [id, k] })) }));

function yearCorp(s) {
  const corp = corpOf(s);
  let income = 0;
  for (const c of corp.companies.slice()) {
    const st = BOSS_STYLES[c.boss.style];
    const plan = c.stake > 50 ? CORP_PLANS[c.plan] : { grow: 0, pay: 0.4 };
    if (c.stake > 50 && c.question !== null && c.question !== undefined) { c.value = Math.round(c.value * (1 + rand(-4, 2) / 100)); c.question = null; }
    c.trend = clamp(Math.round((c.trend * 0.6 + rand(-6, 7) * st.swing + (c.boss.skill - 50) / 20) * 10) / 10, -14, 16);
    const grow = c.trend + st.grow + plan.grow + (economyOf(s).score - 56) / 7;
    c.value = Math.max(20000, Math.round(c.value * (1 + clamp(grow, -35, 40) / 100)));
    c.margin = clamp(Math.round((c.margin + (rand(-2, 2) + st.margin * 0.5) * 0.5 + (9 - c.margin) * 0.1) * 10) / 10, -6, 24);
    if (c.stake > 0) {
      const share = Math.round(c.value * c.margin / 100 * plan.pay * c.stake / 100);
      if (share > 0) { const net = Math.round(share * 0.8); s.person.money += net; income += net; }
      if (c.stake > 50 && c.plan === 'clean') adjust(s, { karma: 1 });
      if (c.boss.style === 'crook' && chance(0.12)) { c.value = Math.round(c.value * 0.7); corpNews(s, `${c.boss.name} of ${c.name} was led out of the building.`); log(s, `The head of ${c.name} had been stealing for years. It lost a third of its value.`, 'money'); c.boss.style = 'steady'; if (c.stake > 50) addLawHeat(s, 6); }
      if (c.stake > 50) c.question = chance(0.65) ? rand(0, BOARD_QUESTIONS.length - 1) : null;
      if (c.trend < -10 && chance(0.12)) { log(s, `${c.name} collapsed. Your ${c.stake}% is worth nothing.`, 'milestone'); corpNews(s, `${c.name} collapsed.`); corp.companies = corp.companies.filter(x => x !== c); continue; }
    }
    if (!c.stake) c.asking = c.trend < -5 && chance(0.5) ? Math.round(c.value * 0.85) : chance(0.12) ? Math.round(c.value * rand(95, 125) / 100) : c.asking && chance(0.6) ? c.asking : null;
  }
  while (corp.companies.length < 34) corp.companies.push(newCompany(weightedPick(['local', 'national', 'global'], x => ({ local: 5, national: 4, global: 1 }[x]))));
  const big = corp.companies.slice().sort((a, b) => Math.abs(b.trend) - Math.abs(a.trend))[0];
  corpNews(s, `${big.name} ${big.trend > 0 ? 'had the best year on the street' : 'had a year nobody there will talk about'}.`);
  if (income) log(s, `Your companies paid you ${fmtMoney(income)} in dividends, after tax.`, 'money');
}
registerSystem({
  id: 'corporate', order: 53,
  init(s) { s.corp = null; }, migrate(s) { if (s.corp === undefined) s.corp = null; },
  heir(oldS, ns) {
    ns.corp = oldS.corp ? JSON.parse(JSON.stringify(oldS.corp)) : null;
    const share = Math.max(1, heirsOf(oldS).length);
    if (ns.corp && share > 1) ns.corp.companies.forEach(c => { c.stake = Math.floor(c.stake / share); c.paid = Math.round(c.paid / share); if (c.stake <= 50) c.question = null; });
  },
  year(s) { if (s.corp && s.person.age >= 18) yearCorp(s); }
});

let CORP_TAB = 'market';
let CORP_SIZE = 'sale';
function uiCorp(k, v) { if (k === 'tab') CORP_TAB = v; else CORP_SIZE = v; render(); }
function renderCorporate() {
  const corp = corpOf(G);
  const mine = holdings(G);
  const chip = (k, v, label, on) => `<button class="chip ${on ? 'on' : ''}" onclick="uiCorp('${k}','${v}')">${label}</button>`;
  const row = c => optionButton({ icon: BIZ_BY_ID[c.type].icon, label: c.name, desc: `${BIZ_BY_ID[c.type].name}, ${c.scale}. ${corpHealth(c)}.`, act: 'popup_open', args: ['company', c.id], fx: [[fmtMoney(c.value), 'cost'], ...(c.asking && c.stake <= 50 ? [[`For sale at ${fmtMoney(c.asking)}`]] : []), ...(c.stake ? [[`You own ${c.stake}%`]] : []), ...(c.question !== null && c.question !== undefined ? [['The board is waiting', 'down']] : [])] });
  const tests = { sale: c => c.asking && !c.stake, local: c => c.scale === 'local', national: c => c.scale === 'national', global: c => c.scale === 'global', listed: c => c.listed };
  let body;
  if (CORP_TAB === 'yours') body = mine.length ? `<div class="opts">${mine.map(row).join('')}</div>` : '<div class="muted">You own no companies yet. Look under Market for one that is for sale, or buy a few shares.</div>';
  else if (CORP_TAB === 'news') body = corp.news.length ? corp.news.map(n => `<div class="kv"><span>${esc(n.text)}</span><span class="muted">Age ${n.age}</span></div>`).join('') : '<div class="muted">Nothing has happened yet. Something will.</div>';
  else body = `<div class="chips" style="margin-bottom:8px">${[['sale', 'For sale'], ['local', 'Local'], ['national', 'National'], ['global', 'Global'], ['listed', 'On the exchange']].map(([k, l]) => chip('size', k, l, CORP_SIZE === k)).join('')}</div><div class="opts">${corp.companies.filter(tests[CORP_SIZE]).sort((a, b) => a.value - b.value).map(row).join('') || '<div class="muted">Nothing here this year.</div>'}</div>`;
  return `<div class="card"><h2>The corporate world</h2><div class="muted small">Buy a company, or enough of one. Over half makes it yours to run.</div>${kvRow('You hold', `${mine.length} of ${CORP_LIMIT}`)}${kvRow('Worth', fmtMoney(corpWorth(G)))}
    <div class="chips" style="margin-top:10px">${chip('tab', 'market', 'Market', CORP_TAB === 'market')}${chip('tab', 'yours', 'Yours', CORP_TAB === 'yours')}${chip('tab', 'news', 'News', CORP_TAB === 'news')}${G.person.biz.length ? `<button class="chip" ${actAttr('popup_open', 'corp_float')}>Go public</button>` : ''}</div></div>
    <div class="card">${body}</div>`;
}
registerTab({ id: 'corporate', label: 'Companies', order: 44, show: s => s.person.age >= 18, render: () => renderCorporate() });
~~~~

## Step 6.2: Edit `js/money.js`, line 148

FIND (starts at line 148):

~~~~js
      ${p.biz && p.biz.length ? `<div class="kv"><span class="muted">Businesses</span><span>${fmtMoney(bizWorth(G))}</span></div>` : ''}
~~~~

REPLACE WITH:

~~~~js
      ${p.biz && p.biz.length ? `<div class="kv"><span class="muted">Businesses</span><span>${fmtMoney(bizWorth(G))}</span></div>` : ''}
      ${corpWorth(G) ? `<div class="kv"><span class="muted">Shares and companies</span><span>${fmtMoney(corpWorth(G))}</span></div>` : ''}
~~~~

## Step 6.3: Edit `index.html`, line 37

FIND (starts at line 37):

~~~~html
  <script src="js/business.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/business.js"></script>
  <script src="js/corporate.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 6
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- With $1 million, open Work, Companies, and look under Local.

## Commit

```bash
git add -A && git commit -m "Build phase 6: the corporate world"
```
