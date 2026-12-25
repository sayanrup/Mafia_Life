// Phase 4: property.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const adult = (money, credit) => { G = newLife({}); G.person.age = 30; G.person.money = money; G.person.bank.credit = credit || 700; G.pendingEvent = null; refreshHomeMarket(G); };
    adult(20000000, 800); out.listings = G.homeMarket.length;
    // Buy one of every type, do everything to it, live ten years, sell.
    for (const t of PROPERTY_TYPES) {
      adult(60000000, 800); G.homeMarket = [makeListing(G, t)]; const id = G.homeMarket[0].id;
      if (!POPUPS.listing(G, id)) out.bad.push('listing'); ACTS.home_survey(G, id);
      const b = buyHome(G, id, chance(0.5) ? 'cash' : 'mortgage'); if (!b.ok) { out.bad.push(`${t[0]}: ${b.text}`); continue; }
      const h = homeById(G, id); G.person.housing = 'renting'; G.person.homeId = null;
      for (const pop of ['home', 'home_reno', 'home_rent', 'home_mortgage', 'home_sell', 'home_build']) { const v = POPUPS[pop](G, id); if (/undefined|NaN/.test(JSON.stringify(v))) out.bad.push(`${pop} ${t[0]}`); }
      if (h.kind === 'land') { ACTS.build_do(G, id, 'family'); for (let i = 0; i < 2; i++) SYSTEMS.find(x => x.id === 'property').year(G); if (h.kind !== 'house') out.bad.push('build'); }
      if (h.fault) ACTS.home_fault(G, id);
      for (const x of RENOVATIONS) if (x[8].split(' ').includes(h.kind)) { ACTS.reno_do(G, id, x[0]); while (h.work) SYSTEMS.find(y => y.id === 'property').year(G); }
      toggleRent(G, id); G.person.agent = pick([null, 'local', 'agency', 'premium']);
      for (let i = 0; i < 10; i++) { SYSTEMS.find(x => x.id === 'property').year(G); if (h.tenant) { ACTS.tenant_act(G, id, pick(['visit', 'chase'])); } if (!(h.value > 0) || !(h.cond >= 0) || !isFinite(G.person.money)) out.bad.push('numbers ' + t[0]); }
      TAB = 'property'; render(); const n = G.person.homes.length; sellHome(G, id); if (G.person.homes.length !== n - 1) out.bad.push('sell');
    }
    // An ordinary earner can buy; backing out costs only the survey.
    adult(30000, 660); out.reach = G.homeMarket.filter(l => !mortgageBlocker(G, l, l.price)).length;
    const cash = G.person.money; const l = G.homeMarket[0]; POPUPS.listing(G, l.id); ACTS.home_survey(G, l.id); POPUPS.home_pay(G, l.id, l.price); out.back = G.person.money === cash - 500 && !G.person.homes.length;
    // Long run: a let house bought with a mortgage should roughly pay its way.
    let worth = 0; for (let i = 0; i < 120; i++) { adult(80000, 720); G.homeMarket = [makeListing(G, PROPERTY_TYPES.find(t => t[0] === 'Three-bedroom house'))]; const id = G.homeMarket[0].id; G.homeMarket[0].fault = null; G.homeMarket[0].price = 280000; const w = netWorth(G); buyHome(G, id); G.person.housing = 'renting'; toggleRent(G, id); G.person.agent = 'local'; for (let y = 0; y < 15; y++) { SYSTEMS.find(x => x.id === 'economy').year(G); SYSTEMS.find(x => x.id === 'property').year(G); } worth += netWorth(G) - w; }
    out.gain15 = Math.round(worth / 120);
    // Old homes load.
    const old = newLife({}); old.person.homes = [{ id: 'h1', name: 'Townhouse', value: 300000, mortgage: 100000, rate: 0.05, years: 12, rented: true }]; delete old.areas; old.homeMarket = [{ id: 'x', name: 'y', price: 1 }]; migrate(old);
    out.old = old.person.homes[0].cond === 70 && old.homeMarket.length === 0 && marketRent(old, old.person.homes[0]) > 0;
    adult(120000, 720); TAB = 'property'; MARKET_OPEN = false; render(); return out;
  });
  console.log('B4:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(', '));
  if (r.listings < 20) fail('listings'); if (!r.reach) fail('an ordinary earner should afford something');
  if (!r.back) fail('backing out'); if (!r.old) fail('old homes');
  if (r.gain15 < 40000 || r.gain15 > 500000) fail('15 year gain ' + r.gain15);
  await page.click('.chip:has-text("Starter")');
  await page.click('.opt:has-text("Condition") >> nth=0');
  await page.click('#popup-root .opt:has-text("asking price")');
  await page.click('#popup-root .opt:has-text("In cash"):not(:disabled), #popup-root .opt:has-text("With a mortgage"):not(:disabled) >> nth=0');
  if (!(await page.evaluate(() => G.person.homes.length))) fail('buying through clicks');
};
