// Investing: returns, trading rules, tax, accountant, money abroad, heirs.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const who = money => { G = newLife({}); const p = G.person; p.age = 30; p.money = money; G.people = []; G.pendingEvent = null; G.eventQueue = []; G.used = {}; };
    const y = () => { G.used = {}; SYSTEMS.find(z => z.id === 'economy').year(G); SYSTEMS.find(z => z.id === 'invest').year(G); };
    out.count = [SHARES.length, FUNDS.length];
    // $10,000 for 30 years, dividends put back in.
    const grow = id => { const a = []; for (let i = 0; i < 450; i++) { who(0); let v = 10000; for (let k = 0; k < 30; k++) { const b = priceOf(G, id); y(); v *= priceOf(G, id) / b + ASSETS[id].div * 0.85; } a.push(v); } a.sort((q, w) => q - w); return [Math.round(a[225] / 1000), Math.round(a[45] / 1000), Math.round(a[405] / 1000)]; };
    for (const id of ['wide', 'calm', 'keen', 'crumb', 'quarx', 'wag']) out[id] = grow(id);
    // Trading: once a year each way, never negative, tax only on gains.
    who(10000); G.person.inv.xp = 100; for (const a of Object.values(ASSETS)) { seen(POPUPS.asset(G, a.id)); } out.buy = !!ACTS.asset_buy(G, 'wide', 5000) && ACTS.asset_buy(G, 'wide', 1000) === null && ACTS.asset_buy(G, 'crumb', 99999) === null && G.person.money === 5000; const w0 = netWorth(G); out.fee = w0 > 9970 && w0 < 10000; out.taxFree = sellTax(G, 'wide', 1) === 0; G.market.price.wide.push(priceOf(G, 'wide') * 2); const v = heldValue(G, 'wide'); const tax = sellTax(G, 'wide', 1); out.tax = Math.abs(tax - (v - 5000) * 0.18) < 2; const m0 = G.person.money; seen(ACTS.asset_sell(G, 'wide', 0.5)); out.half = Math.abs(G.person.money - m0 - (v / 2 * (1 - FEE) - tax / 2)) < 5 && ACTS.asset_sell(G, 'wide', 1) === null; G.used = {}; ACTS.asset_sell(G, 'wide', 1); out.gone = !G.person.port.wide;
    who(5000); out.coin = Object.values(ASSETS).filter(a => a.kind === 'coin').every(a => { G.used = {}; G.person.inv.xp = 0; G.person.money = 5e5; const x = ACTS.asset_buy(G, a.id, 1000); return !!x && x.ok && Math.abs(heldValue(G, a.id) - 1000) < 60; }); /* open to beginners */ G.person.age = 17; out.young = ACTS.asset_buy(G, 'wide', 1000) === null;
    // A long life in the market: numbers stay sane.
    for (let i = 0; i < 25; i++) { who(1e6); G.person.inv.xp = 900; for (let k = 0; k < 50; k++) { G.used = {}; const id = pick(Object.keys(ASSETS)); ACTS.asset_buy(G, id, Math.floor(G.person.money / 3)); const mine = Object.keys(G.person.port); if (mine.length && chance(0.4)) ACTS.asset_sell(G, pick(mine), pick([0.5, 1])); y(); while (G.eventQueue.length) { const e = G.eventQueue.shift(); if (/market_crash|new_listing/.test(e)) { setPendingEvent(G, e); seen(G.pendingEvent); seen(resolvePendingEvent(G, pick(G.pendingEvent.choices).idx)); G.pendingEvent = null; } } if (!isFinite(netWorth(G)) || G.person.money < -1 || portWorth(G) < 0) { out.bad.push('numbers'); break; } } if (JSON.stringify(G.market).length > 14000) out.bad.push('market is big in the save'); }
    // Accountants: honest ones save a little, the other kind saves more until it does not.
    const acc = id => { let t = 0; let caught = 0; for (let i = 0; i < 200; i++) { who(100000); G.person.job = freshJob(CAREERS_BY_ID.lawyer, { level: 3 }); G.person.books.accountant = id; G.person.books.filed = G.year - 1; const b = G.person.money; y(); t += G.person.money - b; if (id === 'shark' && G.person.books.accountant === 'none') caught++; } return [Math.round(t / 200), caught]; }; out.acc = { none: acc('none'), firm: acc('firm'), shark: acc('shark') };
    who(200000); ACTS.abroad_do(G, 'send', 100000); out.abroad = G.person.money === 100000 && G.person.books.abroad === 100000 && netWorth(G) === 200000 && ACTS.abroad_do(G, 'home', 1) === null; seen(POPUPS.abroad(G)); seen(POPUPS.accountant(G)); G.used = {}; seen(ACTS.abroad_do(G, 'home', 100000)); out.home = G.person.books.abroad === 0 && G.person.money >= 150000;
    // Heirs, bankruptcy, old saves.
    who(100000); ACTS.asset_buy(G, 'wide', 50000); const k = addPerson(G, 'child', { age: 25, last: 'X' }); const n = continueAsHeir(G, k.id); out.heir = Math.abs(portWorth(n) - 49800) < 30 && n.person.port.wide.paid > 49000; G.person.debt = 9e5; G.person.money = 0; goBankrupt(G, true); out.bankrupt = !Object.keys(G.person.port).length;
    const o = newLife({}); delete o.market; delete o.person.port; delete o.person.books; delete o.person.inv; migrate(o); out.old = !!o.market.price.wide && portWorth(o) === 0;
    who(50000); G.person.inv.xp = 900; ACTS.asset_buy(G, 'wide', 5000); G.used = {}; TAB = 'invest'; INVEST_VIEW = 'tech'; POPUP = null; render(); seen(document.querySelector('.content').innerText); return out;
  });
  console.log('B16:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 6).join(' | '));
  for (const k of ['buy', 'fee', 'taxFree', 'tax', 'half', 'gone', 'coin', 'young', 'abroad', 'home', 'heir', 'bankrupt', 'old']) if (!r[k]) fail(k);
  if (r.count.join() !== '24,4') fail('assets ' + r.count);
  if (r.wide[0] < 50 || r.wide[0] > 110) fail('the wide fund ends at ' + r.wide); if (r.calm[0] < 22 || r.calm[1] < 15) fail('quiet fund ' + r.calm); if (r.quarx[2] < r.quarx[0] * 4) fail('wild shares should be wild ' + r.quarx); if (r.wag[0] > 60) fail('the coin is a bad plan on average ' + r.wag);
  if (r.acc.firm[0] < 0 || r.acc.shark[1] < 2) fail('accountants ' + JSON.stringify(r.acc));
  // Bitcoin, by hand, on the first day of investing.
  await page.evaluate(() => { G = newLife({}); G.person.age = 25; G.person.money = 20000; G.person.inv.xp = 0; G.pendingEvent = null; TAB = 'invest'; POPUP = null; render(); });
  await page.click('.chip:has-text("Coins")'); await page.click('.asset:has-text("Bitcoin")'); await page.fill('#biz-amount', '1500'); await page.click('#popup-root .opt:has-text("Buy that much")'); const btc = await page.evaluate(() => [Math.round(heldValue(G, 'bitm')), G.person.money].join()); if (!/^1[45]\d\d,18500$/.test(btc)) fail('Bitcoin by hand ' + btc); await page.evaluate(() => { G.person.port = {}; G.used = {}; POPUP = null; render(); }); await page.click('.chip:has-text("Technology")');
  await page.click('.asset:has-text("Apple")'); await page.click('#popup-root .opt:has-text("10% of your cash")'); await page.click('#popup-root .close'); if (!(await page.textContent('#popup-root')).includes('You own')) fail('buying through clicks');
};
