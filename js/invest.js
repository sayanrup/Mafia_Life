/* ============================================================
   SECOND CHANCE - investing, the accountant and money abroad

   s.market = { mood, left, price: { id: [last 24 yearly prices] },
     news: { id: text }, year }
   person.port = { id: { units, paid } }      (paid = what they cost)
   person.inv = { xp, crash: worst mood lived through }
   person.books = { accountant, abroad, yearTax }
   Buying and selling each asset is once a year.
   ============================================================ */

const MARKET_MOODS = {
  steady: { label: 'Steady', text: 'Men in shirts say "cautious" to each other.', pull: 0.065, next: ['steady', 'bull', 'bear'] },
  bull: { label: 'Rising', text: 'Your hairdresser has a tip.', pull: 0.15, next: ['bull', 'bubble', 'steady'] },
  bubble: { label: 'A bubble', text: 'Your hairdresser has bought a boat.', pull: 0.25, next: ['crash', 'crash', 'bubble'] },
  crash: { label: 'A crash', text: 'There is a man on the news, holding a cardboard box.', pull: -0.36, next: ['recover', 'recover', 'bear'] },
  bear: { label: 'Falling', text: 'Nobody mentions it at parties.', pull: -0.1, next: ['bear', 'recover', 'steady'] },
  recover: { label: 'Recovering', text: 'It is safe to look again.', pull: 0.2, next: ['bull', 'steady'] }
};
const SECTORS = { tech: ['Technology', '💻', 1.35], health: ['Health', '💊', 0.8], energy: ['Energy', '⚡', 1], food: ['Food', '🍞', 0.55], shops: ['Shops', '🛍️', 0.95], money: ['Banks', '🏦', 1.15], travel: ['Travel', '✈️', 1.25], media: ['Entertainment', '🎬', 1.1] };
// [id, name, sector, start price, dividend, swing, line]
const SHARES = [
  ['pebl', 'Apple', 'tech', 84, 0.005, 0.26, 'Telephones with round corners.'],
  ['nimb', 'Microsoft', 'tech', 41, 0.008, 0.22, 'It is on the computer at work. It is on all of the computers at work.'],
  ['quarx', 'Nvidia', 'tech', 17, 0, 0.42, 'Chips. Everybody would like more of them.'],
  ['mendi', 'Johnson & Johnson', 'health', 62, 0.028, 0.14, 'Plasters, pills, and a very quiet building.'],
  ['halek', 'Moderna', 'health', 23, 0, 0.36, 'New medicines. The news moves it.'],
  ['opal', 'UnitedHealth', 'health', 38, 0.016, 0.12, 'Health insurance, on an enormous scale.'],
  ['bright', 'NextEra Energy', 'energy', 55, 0.03, 0.17, 'Wind, sun, and a great deal of wire.'],
  ['petra', 'ExxonMobil', 'energy', 71, 0.045, 0.21, 'Oil, gas, and a cheque every quarter.'],
  ['gust', 'Vestas', 'energy', 19, 0, 0.34, 'Windmills. Very tall ones.'],
  ['crumb', 'Nestlé', 'food', 33, 0.031, 0.09, 'Breakfast, and most of the snacks.'],
  ['oldb', 'Coca-Cola', 'food', 47, 0.031, 0.1, 'Good times, bad times, something cold.'],
  ['zest', 'Starbucks', 'food', 21, 0.022, 0.2, 'They have written your name on it. Nearly.'],
  ['larder', 'Walmart', 'shops', 58, 0.014, 0.13, 'The very big shop, with the very big car park.'],
  ['velve', 'Nike', 'shops', 36, 0.014, 0.24, 'Shoes, and a tick.'],
  ['parce', 'Amazon', 'shops', 92, 0, 0.27, 'It is already at your door.'],
  ['pells', 'JPMorgan Chase', 'money', 49, 0.027, 0.2, 'Marble outside, carpet inside.'],
  ['cinde', 'Goldman Sachs', 'money', 77, 0.022, 0.28, 'They do not make things. They make deals.'],
  ['brolly', 'Allianz', 'money', 44, 0.045, 0.13, 'It rains less often than you would think.'],
  ['aloft', 'Delta Air Lines', 'travel', 27, 0.01, 0.3, 'Planes, and small bags of biscuits.'],
  ['tides', 'Royal Caribbean', 'travel', 31, 0.012, 0.27, 'Eleven restaurants, and one deck of cards.'],
  ['nook', 'Airbnb', 'travel', 65, 0, 0.29, 'Other people\'s bedrooms, for the weekend.'],
  ['lanter', 'Disney', 'media', 52, 0.01, 0.24, 'The one with the castle.'],
  ['blip', 'Netflix', 'media', 14, 0, 0.45, 'Are you still watching?'],
  ['gazet', 'The New York Times', 'media', 29, 0.012, 0.15, 'The news, and the crossword.']
];
const FUNDS = [
  ['wide', 'S&P 500 Index', 100, 0.018, 1, 0.025, 'A little of everything. Boring. That is the idea.'], ['calm', 'Total Bond Market Index', 100, 0.034, 0.32, 0.015, 'Mostly bonds. It falls asleep in a crash.'],
  ['keen', 'Small Cap Growth Fund', 100, 0, 1.4, 0.07, 'Small, clever companies, some of which will exist.'], ['kind', 'World ESG Index', 100, 0.016, 0.92, 0.035, 'No guns, no smoke, a photograph of a field.']
];
// More funds, two metals and more coins: [id, name, kind, icon, start, pays, beta, swing, line]
const EXTRAS = [
  ['chips', 'Nasdaq 100 Index', 'fund', '💻', 100, 0.004, 1.3, 0.05, 'All of the clever ones, including the ones that are not.'], ['bricks', 'US Real Estate Index', 'fund', '🏘️', 100, 0.038, 0.8, 0.05, 'A little bit of nine hundred car parks.'], ['kings', 'Dividend Aristocrats', 'fund', '👑', 100, 0.045, 0.7, 0.03, 'Companies that have paid out every year since the war.'], ['crown', 'US Treasury Bonds', 'fund', '📜', 100, 0.032, 0.05, 0.02, 'You have lent money to the country. It has said thank you.'], ['far', 'Emerging Markets Index', 'fund', '🗺️', 100, 0.02, 1.25, 0.12, 'Places that are about to be rich. They have been about to for some time.'],
  ['gold', 'Gold', 'metal', '🥇', 180, 0, -0.35, 0.13, 'It does nothing. It has always done nothing. People go to war for it.'], ['silver', 'Silver', 'metal', '🥈', 24, 0, -0.1, 0.24, 'Gold\'s cousin, who drinks.'],
  ['bitm', 'Bitcoin', 'coin', '🪙', 60000, 0, 1.6, 0.5, 'The first one. Nobody knows who made it. He is probably very rich, or dead, or Norwegian.'], ['ethra', 'Ethereum', 'coin', '💠', 3000, 0, 1.8, 0.58, 'It is a computer, and a coin, and an argument.'], ['moonp', 'Shiba Inu', 'coin', '🐶', 0.02, 0, 2.4, 0.95, 'Dogecoin\'s puppy. Please do not.']
];
const COIN = ['wag', 'Dogecoin', 0.15, 0, 'It began as a joke about a dog. The joke is worth billions.'];
const ASSETS = Object.fromEntries(
  SHARES.map(x => [x[0], { id: x[0], name: x[1], kind: 'share', sector: x[2], start: x[3], div: x[4], beta: SECTORS[x[2]][2], swing: x[5], line: x[6], icon: SECTORS[x[2]][1] }])
    .concat(FUNDS.map(x => [x[0], { id: x[0], name: x[1], kind: 'fund', start: x[2], div: x[3], beta: x[4], swing: x[5], line: x[6], icon: '🧺' }]), [[COIN[0], { id: COIN[0], name: COIN[1], kind: 'coin', start: COIN[2], div: 0, beta: 2.2, swing: 0.75, line: COIN[4], icon: '🐕' }]]).concat(EXTRAS.map(x => [x[0], { id: x[0], name: x[1], kind: x[2], icon: x[3], start: x[4], div: x[5], beta: x[6], swing: x[7], line: x[8] }])));
const INVESTOR_LEVELS = [[0, 'Beginner', 'Funds and shares.'], [60, 'Careful reader', 'Coins.'], [180, 'Old hand', 'New companies ask you first, and you may bet against things.'], [400, 'Sees it coming', 'A hint about next year.'], [800, 'The Oracle', 'Clearer hints, and lower fees.']];
const FEE = 0.004;
const GAINS_TAX = 0.18;

function marketOf(s) {
  if (!s.market || !s.market.price) {
    s.market = { mood: 'steady', left: 2, price: {}, news: {}, hint: null };
  }
  const m = s.market;
  for (const a of Object.values(ASSETS)) if (!m.price[a.id]) { let v = a.start * rand(80, 120) / 100; const h = []; for (let i = 0; i < 8; i++) { h.push(v < 1 ? Math.round(v * 10000) / 10000 : Math.round(v * 100) / 100); v *= 1 + 0.06 * a.beta + (Math.random() - 0.5) * a.swing; v = Math.max(a.kind === 'coin' ? 0.001 : 0.5, v); } m.price[a.id] = h; }
  return m;
}
function priceOf(s, id) { const h = marketOf(s).price[id]; return h[h.length - 1]; }
function held(s, id) { return (s.person.port || {})[id] || null; }
function heldValue(s, id) { const h = held(s, id); return h ? Math.round(h.units * priceOf(s, id)) : 0; }
function portWorth(s) { return s.person.port ? Object.keys(s.person.port).reduce((t, id) => t + heldValue(s, id), 0) : 0; }
NET_WORTH_HOOKS.push(portWorth);
NET_WORTH_HOOKS.push(s => (s.person.books ? s.person.books.abroad : 0));
function investorLevel(s) { const xp = s.person.inv ? s.person.inv.xp : 0; let i = 0; while (i < INVESTOR_LEVELS.length - 1 && xp >= INVESTOR_LEVELS[i + 1][0]) i++; return i; }
function feeRate(s) { const b = s.person.inv && BROKERS[s.person.inv.broker]; const f = b ? b[3] : FEE; return investorLevel(s) >= 4 ? f / 4 : f; }

/* ---------------- Buying and selling ---------------- */

function chartSvg(h, w, ht) {
  const pts = h.slice(-16);
  const lo = Math.min(...pts); const hi = Math.max(...pts);
  const y = v => ht - 3 - (hi > lo ? (v - lo) / (hi - lo) : 0.5) * (ht - 6);
  const x = i => pts.length > 1 ? i / (pts.length - 1) * (w - 4) + 2 : w / 2;
  const up = pts[pts.length - 1] >= pts[Math.max(0, pts.length - 2)];
  return `<svg class="chart" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--${up ? 'good' : 'bad'})" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
const priceText = v => v < 1 ? `$${v.toFixed(4)}` : v >= 100 ? `$${Math.round(v).toLocaleString('en-US')}` : `$${v.toFixed(2)}`;
function change(s, id) { const h = marketOf(s).price[id]; return h.length > 1 ? h[h.length - 1] / h[h.length - 2] - 1 : 0; }
const signed = v => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;

registerPopup('asset', (s, id) => {
  const a = ASSETS[id];
  if (!a) return null;
  const p = s.person;
  const h = held(s, id);
  const m = marketOf(s);
  const v = heldValue(s, id);
  const locked = p.age < 18 ? 'Needs age 18.' : p.prison ? 'Not from in here.' : a.kind === 'coin' && investorLevel(s) < 1 ? 'Learn a little first: be a Careful reader.' : usedThisYear(s, 'buy_' + id) ? 'You bought this year.' : null;
  const sellLock = usedThisYear(s, 'sell_' + id) ? 'You sold this year.' : p.prison ? 'Not from in here.' : null;
  const o = [0.1, 0.25, 0.5, 1].map(f => { const c = Math.floor(p.money * f / 100) * 100; return { label: `Buy ${fmtMoney(c)}`, icon: '📥', desc: f === 1 ? 'Everything you have. Think about that sentence.' : `${Math.round(f * 100)}% of your cash.`, act: 'asset_buy', args: [id, c], locked: locked || (c < 100 ? 'You need at least $100.' : null) }; });
  if (h) for (const f of [0.5, 1]) { const tax = sellTax(s, id, f); o.unshift({ label: f === 1 ? `Sell it all, ${fmtMoney(v)}` : `Sell half, ${fmtMoney(v / 2)}`, icon: '📤', fx: [tax ? [`Tax ${fmtMoney(tax)}`, 'cost'] : ['No tax']], act: 'asset_sell', args: [id, f], locked: sellLock }); }
  const typedO = [{ label: 'Buy that much', icon: '📥', act: 'asset_typed', args: [id, 'buy'], locked: locked || (p.money < 100 ? 'From $100.' : null) }];
  if (h) typedO.push({ label: 'Sell that much', icon: '📤', act: 'asset_typed', args: [id, 'sell'], locked: sellLock });
  typedO.push({ label: 'Bet that much against it', icon: '📉', desc: 'If it falls, you win. If it doubles, you lose all of it.', act: 'asset_typed', args: [id, 'short'], locked: shortBlock(s, id) });
  o.unshift(...typedO);
  const g = h ? v - h.paid : 0;
  return { title: a.name, icon: a.icon, text: a.line, html: `<div class="chart-box">${chartSvg(m.price[id], 300, 90)}</div>` + kvRow('Price', `${priceText(priceOf(s, id))} (${signed(change(s, id))})`) + (a.sector ? kvRow('Kind', SECTORS[a.sector][0]) : '') + kvRow('Pays out', a.div ? `${Math.round(a.div * 1000) / 10}% a year` : 'Nothing') + kvRow('Moves', a.swing < 0.06 ? 'Gently' : a.swing < 0.18 ? 'A little' : a.swing < 0.3 ? 'A lot' : 'Wildly') + (h ? kvRow('You own', `${fmtMoney(v)} <span class="${g < 0 ? 'debt' : 'gain'}">(${g < 0 ? '-' : '+'}${fmtMoney(Math.abs(g))})</span>`) : '') + (m.news[id] ? `<p class="small muted">${m.news[id]}</p>` : '') + amountBox('1,000'), options: o };
});
function sellTax(s, id, f) { const h = held(s, id); return h ? Math.max(0, Math.round((heldValue(s, id) - h.paid) * f * GAINS_TAX)) : 0; }
registerAct('asset_buy', (s, id, cash) => {
  const a = ASSETS[id];
  const p = s.person;
  if (!a || !(cash >= 100) || p.money < cash || p.age < 18 || p.prison || usedThisYear(s, 'buy_' + id) || (a.kind === 'coin' && investorLevel(s) < 1)) return null;
  markUsed(s, 'buy_' + id);
  p.money -= cash;
  const h = p.port[id] || (p.port[id] = { units: 0, paid: 0 });
  h.units += cash * (1 - feeRate(s)) / priceOf(s, id);
  h.paid += cash;
  p.inv.xp += 6;
  return { ok: true, title: a.name, text: pick(['You looked at the number, and then you looked at it again in the kitchen.', 'It is yours. It looks exactly as it did before.', 'You told nobody, for an hour.']), stay: true };
});
registerAct('asset_sell', (s, id, f) => {
  const p = s.person;
  const h = held(s, id);
  if (!h || !(f > 0 && f <= 1) || p.prison || usedThisYear(s, 'sell_' + id)) return null;
  markUsed(s, 'sell_' + id);
  const got = Math.round(heldValue(s, id) * f);
  const tax = sellTax(s, id, f);
  const gain = got - Math.round(h.paid * f);
  p.money += Math.round(got * (1 - feeRate(s))) - tax;
  h.units *= 1 - f;
  h.paid = Math.round(h.paid * (1 - f));
  if (f === 1) delete p.port[id];
  const lost = gain < -got * 0.3 && s.market.mood === 'crash';
  p.inv.xp = Math.max(0, p.inv.xp + (lost ? -30 : gain > 0 ? Math.min(80, Math.round(gain / 500)) : 0));
  if (Math.abs(gain) > 5000) log(s, `You sold ${ASSETS[id].name} for a ${gain >= 0 ? 'profit' : 'loss'} of ${fmtMoney(Math.abs(gain))}.`, 'money');
  return { ok: gain >= 0, title: gain >= 0 ? `Up ${fmtMoney(gain)}` : `Down ${fmtMoney(-gain)}`, text: lost ? 'You sold at the very bottom, with everybody else. It is warm down there, and crowded.' : gain >= 0 ? 'You sold. It went up again the next day. It always does. Do not look.' : 'It is only money, you said. Then you went for a long walk.' };
});

/* ---------------- The accountant, and money abroad ---------------- */

registerPopup('abroad', s => {
  const b = s.person.books;
  const p = s.person;
  const once = usedThisYear(s, 'abroad') ? 'Once a year.' : null;
  const dirty = dirtyCash(s);
  return { title: 'An account abroad', icon: '🏝️', text: 'A small bank on a small island. The manager is also the harbour master. It grows at 5%, and nobody here can see it, unless they look.', html: kvRow('There now', fmtMoney(b.abroad)) + amountBox('25,000'), options: [{ label: 'Send that much', icon: '🛥️', fx: [['Heat +5', 'down']], act: 'abroad_typed', locked: once || (p.money < 10000 ? 'They do not open the door for less than $10,000.' : null) }].concat([0.25, 0.6].map(f => { const v = Math.floor(p.money * f / 1000) * 1000; return { label: `Send ${fmtMoney(v)}`, icon: '🛥️', fx: [['Heat +5', 'down']], act: 'abroad_do', args: ['send', v], locked: once || (v < 10000 ? 'They do not open the door for less than $10,000.' : null) }; })).concat(dirty > 0 ? [{ label: `Send dirty cash, ${fmtMoney(Math.min(dirty, 500000))}`, icon: '🧺', desc: 'A quarter stays with the harbour master.', fx: [['Heat +12', 'down']], act: 'abroad_do', args: ['dirty', Math.min(dirty, 500000)], locked: once }] : [], b.abroad > 0 ? [{ label: `Bring home ${fmtMoney(b.abroad)}`, icon: '🧳', desc: 'In a suitcase, past a man with a hat.', act: 'abroad_do', args: ['home', b.abroad], locked: once }] : []) };
});
registerAct('abroad_do', (s, what, v) => {
  const p = s.person;
  const b = p.books;
  if (usedThisYear(s, 'abroad') || p.age < 18 || p.prison) return null;
  if (what === 'send') { if (!(v >= 10000) || p.money < v) return null; p.money -= v; b.abroad += v; addLawHeat(s, 5); }
  else if (what === 'dirty') { if (!(v > 0) || dirtyCash(s) < v) return null; p.crime.state.player.cash.dirty -= v; b.abroad += Math.round(v * 0.75); addLawHeat(s, 12); }
  else { if (!(b.abroad > 0)) return null; const all = b.abroad; b.abroad = 0; markUsed(s, 'abroad'); if (chance(0.12)) { p.money += Math.round(all * 0.5); addLawHeat(s, 14); return { ok: false, title: 'The man with the hat', text: 'He asked what was in the suitcase. He asked it very politely. Half of it is his government\'s now.' }; } p.money += all; return { ok: true, text: 'The man in the hat was looking at somebody else\'s suitcase.' }; }
  markUsed(s, 'abroad');
  return { ok: true, text: 'You were given a number, and told to remember it, and not the bank.' };
});

/* ---------------- Every year ---------------- */

const SHARE_NEWS = { up: ['has had its best year in a decade', 'sold far more than anybody had expected', 'was on the cover of everything', 'cannot make them fast enough'], down: ['had a hard year', 'sold less than people had hoped', 'has a new chief executive', 'said that next year would be better'] };
function yearMarket(s) {
  const m = marketOf(s);
  m.left--;
  if (m.left <= 0) {
    const eco = economyOf(s).phase;
    let next = pick(MARKET_MOODS[m.mood].next);
    if (eco === 'recession' && ['bull', 'bubble'].includes(next)) next = 'bear';
    if (eco === 'boom' && next === 'bear') next = 'steady';
    m.mood = next;
    m.left = next === 'crash' ? 1 : next === 'bubble' ? rand(1, 2) : rand(1, 3);
    if (s.person.age >= 18 && Object.keys(s.person.port).length && ['crash', 'bubble'].includes(next)) log(s, `The markets: ${MARKET_MOODS[next].label.toLowerCase()}. ${MARKET_MOODS[next].text}`, 'money');
  }
  const pull = MARKET_MOODS[m.mood].pull;
  const wind = Object.fromEntries(Object.keys(SECTORS).map(k => [k, (Math.random() - 0.5) * 0.16]));
  if (m.hint) wind[m.hint.sector] += m.hint.up ? 0.14 : -0.14;
  m.news = {};
  for (const a of Object.values(ASSETS)) {
    const h = m.price[a.id];
    const luck = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * a.swing;
    let r = pull * a.beta + (a.sector ? wind[a.sector] + sectorWind(s, a.sector) : 0) + luck - a.div * 0.5 - a.swing * a.swing * 0.12;
    if (a.kind === 'fund') r = pull * a.beta + luck - a.div * 0.6 + (a.id === 'calm' ? 0.012 : 0);
    if (a.kind === 'metal') r = 0.045 + pull * a.beta + luck + (s.news && s.news.log.length && NEWS_BY_ID[s.news.log[s.news.log.length - 1].id][4] <= -12 ? 0.12 : 0);
    if (a.kind === 'coin') r = pull * a.beta + luck * 1.5 - 0.06 + sectorWind(s, 'coin');
    r = clamp(r, a.kind === 'coin' ? -0.93 : -0.75, a.kind === 'coin' ? 4 : 1.6);
    const v = Math.max(a.kind === 'coin' ? 0.001 : 0.5, h[h.length - 1] * (1 + r));
    h.push(v < 1 ? Math.round(v * 10000) / 10000 : Math.round(v * 100) / 100);
    if (h.length > 24) h.shift();
    if (a.kind === 'share' && Math.abs(r) > 0.3) m.news[a.id] = `${a.name} ${pick(SHARE_NEWS[r > 0 ? 'up' : 'down'])}`.replace(/\.?$/, '.');
  }
  m.hint = chance(0.6) ? { sector: pick(Object.keys(SECTORS)), up: chance(0.5) } : null;
}
registerSystem({
  id: 'invest', order: 54,
  init(s) { s.market = null; marketOf(s); Object.assign(s.person, { port: {}, inv: { xp: 0 }, books: { accountant: 'none', abroad: 0, yearTax: 0 } }); },
  migrate(s) { marketOf(s); const p = s.person; p.port = p.port || {}; p.inv = p.inv || { xp: 0 }; p.books = Object.assign({ accountant: 'none', abroad: 0, yearTax: 0 }, p.books || {}); for (const id of Object.keys(p.port)) if (!ASSETS[id]) delete p.port[id]; },
  heir(oldS, ns) {
    ns.market = JSON.parse(JSON.stringify(marketOf(oldS)));
    const cut = heirCut(oldS);
    const p = ns.person;
    p.port = {};
    // The tax clock starts again for the next owner.
    for (const [id, h] of Object.entries(oldS.person.port || {})) { const units = h.units * cut; if (units * priceOf(oldS, id) >= 50) p.port[id] = { units, paid: Math.round(units * priceOf(oldS, id)) }; }
    p.inv = { xp: Math.round((oldS.person.inv ? oldS.person.inv.xp : 0) * 0.15) };
    p.books = { accountant: 'none', abroad: Math.round((oldS.person.books ? oldS.person.books.abroad : 0) * cut), yearTax: 0 };
    if (Object.keys(p.port).length) log(ns, `You inherited ${fmtMoney(portWorth(ns))} of shares.`, 'money');
  },
  year(s) {
    const p = s.person;
    const was = portWorth(s);
    yearMarket(s);
    let paid = 0;
    for (const id of Object.keys(p.port)) paid += Math.round(heldValue(s, id) * ASSETS[id].div);
    if (paid && p.inv.roll) { for (const id of Object.keys(p.port)) { const v = Math.round(heldValue(s, id) * ASSETS[id].div * 0.85); if (v > 0) { p.port[id].units += v / priceOf(s, id); p.port[id].paid += v; } } }
    else if (paid) p.money += Math.round(paid * 0.85);
    p.inv.paid = Math.round(paid * 0.85);
    p.inv.last = portWorth(s) - was;
    if (was > 0) { p.inv.xp += 4 + (s.market.mood === 'crash' ? 20 : 0); if (was > 1000 && s.market.mood === 'crash' && !s.eventQueue.includes('market_crash')) s.eventQueue.push('market_crash'); }
    const b = p.books;
    yearTax(s); // js/tax.js
    if (b.abroad > 0) {
      b.abroad = Math.round(b.abroad * 1.05);
      if (chance(0.015 + (p.law ? p.law.heat / 1200 : 0))) { const lost = Math.round(b.abroad * 0.6); b.abroad -= lost; addLawHeat(s, 18); log(s, `Somebody posted a list of names from a small island. Yours was on page two. ${fmtMoney(lost)} is gone.`, 'money'); if (chance(0.35)) openCase(s, 'tax evasion', 2); }
    }
    if (investorLevel(s) >= 2 && !p.prison && chance(0.12) && s.eventQueue.length < 2) s.eventQueue.push('new_listing');
  }
});
FLOW_HOOKS.push(s => { const p = s.person; const out = []; const d = Object.keys(p.port || {}).reduce((t, id) => t + heldValue(s, id) * ASSETS[id].div * 0.85, 0); if (d >= 1) out.push(['Dividends', Math.round(d)]); if (p.books && ACCOUNTANTS[p.books.accountant] && ACCOUNTANTS[p.books.accountant][2]) out.push(['Accountant, after what they save', Math.round((p.books.yearTax || 0) * ACCOUNTANTS[p.books.accountant][3]) - ACCOUNTANTS[p.books.accountant][2]]); return out; });

const INVEST_EVENTS = [
  { id: 'market_crash', milestone: true, minAge: 18, maxAge: 120, title: 'It has all fallen down', text: s => `Your shares are worth ${fmtMoney(portWorth(s))}. Last year it was ${fmtMoney(portWorth(s) - (s.person.inv.last || 0))}. A man on the radio is shouting. Your hand is on the telephone.`, choices: [
    { label: 'Do nothing', effect: s => { s.person.inv.xp += 25; adjust(s, { stress: 5 }); return 'You put the telephone in a drawer, and the drawer in a cupboard. It is the hardest thing there is, doing nothing.'; } },
    { label: 'Sell all of it', effect: s => { const p = s.person; const v = portWorth(s); p.money += Math.round(v * 0.985); p.port = {}; p.inv.xp = Math.max(0, p.inv.xp - 30); adjust(s, { stress: -6 }); return `You got ${fmtMoney(v)}, and slept. In spring it had all come back, without you.`; } },
    { label: 'Buy more', cond: s => s.person.money >= 1000, effect: s => { const p = s.person; const v = Math.round(p.money * 0.4); const ids = Object.keys(p.port); const id = ids.length ? ids.sort((a, b) => heldValue(s, b) - heldValue(s, a))[0] : 'wide'; p.money -= v; const h = p.port[id] || (p.port[id] = { units: 0, paid: 0 }); h.units += v / priceOf(s, id); h.paid += v; p.inv.xp += 35; adjust(s, { stress: 8 }); return `Everybody was running out. You went in, holding ${fmtMoney(v)}, saying "excuse me".`; } }] },
  { id: 'new_listing', milestone: true, minAge: 18, maxAge: 100, title: 'Before the bell', setup: s => ({ v: clamp(Math.round(s.person.money * 0.15 / 1000) * 1000, 1000, 2000000), name: pick(['Moth', 'Sprocket', 'Larkmind', 'Honeyfield', 'Tin Roof', 'Ferrybox']) }), text: (s, c) => `A new company, ${c.name}, goes public tomorrow. Somebody has kept some back for you: ${fmtMoney(c.v)} worth.`, choices: [
    { label: 'Take them', cond: (s, c) => s.person.money >= c.v, effect: (s, c) => { const r = rand(62, 190) / 100; s.person.money += Math.round(c.v * (r - 1) * (r > 1 ? 1 - GAINS_TAX : 1)); s.person.inv.xp += 30; return r > 1.1 ? `By lunch it had gone up ${Math.round((r - 1) * 100)}%. You sold it before the soup.` : r >= 0.95 ? 'It went up, and down, and stopped where it had begun, looking pleased with itself.' : `The bell rang. It fell ${Math.round((1 - r) * 100)}%. The bell was the best part.`; } },
    { label: 'Ask what the company does', effect: (s, c) => { s.person.inv.xp += 12; return `Nobody could tell you. You had a nice lunch, and kept your money. ${c.name} is a car park now.`; } },
    { label: 'Not for you', effect: () => 'You will never know. That is a kind of profit.' }] }
];
for (const e of INVEST_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- The Invest screen ---------------- */

let INVEST_VIEW = 'fund';
function uiInvest(v) { INVEST_VIEW = v; render(); }
function renderInvest() {
  const p = G.person;
  const m = marketOf(G);
  const lv = investorLevel(G);
  const v = portWorth(G);
  const cost = Object.values(p.port).reduce((t, h) => t + h.paid, 0);
  const views = [['mine', 'Yours'], ['fund', 'Funds']].concat(Object.entries(SECTORS).map(([k, x]) => [k, x[0]]), [['metal', 'Gold and silver'], ['coin', 'Coins']]);
  const list = Object.values(ASSETS).filter(a => INVEST_VIEW === 'mine' ? p.port[a.id] : a.kind === INVEST_VIEW || a.sector === INVEST_VIEW);
  const hint = (lv >= 3 || p.inv.broker === 'grand') && m.hint ? `<p class="small warn">${lv >= 4 ? `Next year looks ${m.hint.up ? 'good' : 'bad'} for ${SECTORS[m.hint.sector][0].toLowerCase()}.` : `Something is about to happen in ${SECTORS[m.hint.sector][0].toLowerCase()}.`}</p>` : '';
  return `<div class="card"><h2>Your investments</h2><div class="networth">${fmtMoney(v)}</div>
      <div class="trio"><div><small>Put in</small><b>${shortMoney(cost)}</b></div><div><small>Gain</small><b class="${v < cost ? 'debt' : 'gain'}">${v < cost ? '' : '+'}${shortMoney(v - cost)}</b></div><div><small>Paid out/yr</small><b class="gain">${shortMoney(p.inv.paid || 0)}</b></div></div>
      <div style="height:8px"></div>${kvRow('The markets', MARKET_MOODS[m.mood].label)}<p class="small muted" style="margin:6px 0 0">${MARKET_MOODS[m.mood].text}</p>${hint}${kvRow('You are', `${INVESTOR_LEVELS[lv][1]}`)}${lv < 4 ? `<div class="small muted">${INVESTOR_LEVELS[lv + 1][0] - p.inv.xp} more experience: ${INVESTOR_LEVELS[lv + 1][1]}. ${INVESTOR_LEVELS[lv + 1][2]}</div>` : ''}</div>
    <div class="card"><h2>The market</h2><div class="chips" style="margin:0 -6px 8px">${views.map(([k, l]) => `<button class="chip ${INVEST_VIEW === k ? 'on' : ''}" onclick="uiInvest('${k}')">${l}</button>`).join('')}</div>
      ${list.map(a => { const c = change(G, a.id); return `<button class="asset" ${actAttr('popup_open', 'asset', a.id)}>${px(a.icon, 'lg')}<span class="asset-name"><b>${a.name}</b><small>${p.port[a.id] ? `You own ${shortMoney(heldValue(G, a.id))}` : a.div ? `Pays ${Math.round(a.div * 1000) / 10}%` : 'Pays nothing'}</small></span>${chartSvg(m.price[a.id], 64, 26)}<span class="asset-price"><b>${priceText(priceOf(G, a.id))}</b><small class="${c < 0 ? 'debt' : 'gain'}">${signed(c)}</small></span></button>`; }).join('') || '<p class="small muted">You own nothing here yet. Funds are a quiet place to begin.</p>'}</div>
    ${renderStakes()}${renderInvestTools()}<div class="card"><h2>Tax and secrets</h2><div class="opts">${optionButton({ label: 'Your accountant', icon: '🧾', desc: ACCOUNTANTS[p.books.accountant][0] + '.', act: 'popup_open', args: ['accountant'] })}${optionButton({ label: 'An account abroad', icon: '🏝️', desc: p.books.abroad ? `${fmtMoney(p.books.abroad)} on a small island.` : 'Quiet, warm, and not entirely allowed.', act: 'popup_open', args: ['abroad'] })}</div></div>`;
}
registerTab({ id: 'invest', label: 'Invest', order: 50.7, show: s => s.person.age >= 18, render: () => renderInvest() });
