// Phase 5: businesses.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], rate: {} };
    const sys = SYSTEMS.find(x => x.id === 'business');
    const eco = SYSTEMS.find(x => x.id === 'economy');
    const rich = t => { G = newLife({}); const p = G.person; p.age = 45; p.money = t.price * 3; p.stats.karma = 90; p.stats.smarts = 70; G.used = {}; G.groupUsed = {}; };
    out.count = BIZ_TYPES.length;
    for (const t of BIZ_TYPES) {
      rich(t); G.person.money = Math.max(G.person.money, 200e6);
      const f = foundBusiness(G, t.id, 'Test House'); if (!f.ok) { out.bad.push(`${t.id}: ${f.text}`); continue; }
      const b = f.biz; b.cash = t.price * 50;
      for (const a of t.actions) for (let k = 0; k < 8; k++) { G.used = {}; G.groupUsed = {}; const x = ACTS.biz_do(G, b.id, a[0]); if (!x || !x.ok || /undefined|NaN/.test(x.text)) out.bad.push(`${t.id}/${a[0]}`); }
      for (const u of t.upgrades) { const x = ACTS.biz_upgrade(G, b.id, u[0]); if (!x || !x.ok) out.bad.push(`${t.id}/${u[0]}`); }
      BIZ_OPEN = b.id; TAB = 'business'; render();
      for (const pop of ['biz_run', 'biz_money', 'biz_exit']) if (/undefined|NaN/.test(JSON.stringify(POPUPS[pop](G, b.id)))) out.bad.push(pop);
      for (let i = 0; i < 5; i++) yearBusiness(G, b);
      if (![b.cash, b.quality, b.fame, bizValue(b)].every(isFinite)) out.bad.push('numbers ' + t.id);
      sellBusiness(G, b.id); if (G.person.biz.length || !isFinite(G.person.money)) out.bad.push('sell ' + t.id);
    }
    // A careful owner usually makes it; a careless one usually does not.
    const play = (id, careful, years) => { const t = BIZ_BY_ID[id]; rich(t); G.person.money = t.price * 1.6; const b = foundBusiness(G, id, 'X').biz; ACTS.biz_money(G, b.id, 'in', Math.round(t.price * 0.3)); let total = 0;
      for (let y = 0; y < years && G.person.biz.length; y++) { G.used = {}; G.groupUsed = {}; eco.year(G);
        if (careful) { b.ads = 'small'; for (const a of t.actions.slice().sort((x, z) => z[4] - x[4])) ACTS.biz_do(G, b.id, a[0]); ACTS.biz_staff(G, b.id, 'train'); for (let g = 0; g < 5; g++) ACTS.biz_stock_buy(G, b.id, g); for (const u of t.upgrades) if (b.cash > bizCosts(b) * 0.25) ACTS.biz_upgrade(G, b.id, u[0]); }
        else { b.price = 'cheap'; G.person.money = Math.min(G.person.money, t.price * 0.2); }
        yearBusiness(G, b); total += b.last.profit; }
      return { alive: G.person.biz.length > 0, total, last: b.last.profit }; };
    for (const id of ['stall', 'cafe', 'bar', 'hotel', 'airline']) { let ok = 0, dead = 0, prof = 0; const N = 60; for (let i = 0; i < N; i++) { const a = play(id, true, 5); if (a.alive && a.last > 0) ok++; prof += a.last / BIZ_BY_ID[id].price; if (!play(id, false, 8).alive) dead++; } out.rate[id] = [Math.round(ok / N * 100), Math.round(dead / N * 100), Math.round(prof / N * 100)]; }
    // Washing money moves it exactly once.
    rich(BIZ_BY_ID.bar); const b = foundBusiness(G, 'bar', 'Low Lights').biz; G.person.crime.state = { player: { cash: { dirty: 50000 } }, meta: {} }; const before = b.cash; const real = chance; const w = ACTS.biz_wash(G, b.id, 0.33); out.wash = G.person.crime.state.player.cash.dirty < 50000 && (w.title === 'Audit' || b.cash > before) && !ACTS.biz_wash(G, b.id, 1);
    G.person.crime.state = null;
    out.worth = netWorth(G) > G.person.money;
    // Heirs take it over.
    const kid = addPerson(G, 'child', { age: 22, last: G.person.last }); G.person.alive = false; G.person.cause = 'x'; const ns = continueAsHeir(G, kid.id); out.heir = ns.person.biz.length === 1;
    G = newLife({}); G.person.age = 30; G.person.money = 200000; G.pendingEvent = null; G.person.sales = []; TAB = 'business'; BIZ_FILTER = 'open'; render(); return out;
  });
  console.log('B5:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(', '));
  if (r.count < 50) fail('kinds of business ' + r.count);
  for (const [k, v] of Object.entries(r.rate)) { if (v[0] < 55) fail(`${k}: careful owners succeed ${v[0]}%`); if (v[1] < 50) fail(`${k}: careless owners fail ${v[1]}%`); if (v[2] > 135) fail(`${k}: too easy, ${v[2]}% of price a year`); }
  for (const k of ['wash', 'worth', 'heir']) if (!r[k]) fail(k);
  await page.click('.opt:has-text("Cafe") >> nth=0');
  await page.click('#popup-root .opt >> nth=0');
  await page.click('#popup-root .opt >> nth=0');
  if (!(await page.evaluate(() => G.person.biz.length))) fail('founding through clicks');
  await page.click('#popup-root .close');
  await page.click('.opt:not(:disabled):has-text("Bake in the morning")');
  if (!await page.$('#popup-root')) fail('an action should show its result');
};
