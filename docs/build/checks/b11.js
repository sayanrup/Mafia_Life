// Property company, housing development, letting, your own landlord.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const est = () => SYSTEMS.find(x => x.id === 'estate'); const prop = () => SYSTEMS.find(x => x.id === 'property'); const eco = () => SYSTEMS.find(x => x.id === 'economy');
    const who = money => { G = newLife({}); const p = G.person; p.age = 40; p.money = money; p.bank.credit = 760; G.pendingEvent = null; G.used = {}; G.groupUsed = {}; refreshHomeMarket(G); };
    const boss = cash => { who(20000); G.person.homes = [normalHome({ id: 'seed', name: 'Townhouse', value: 600000, mortgage: 0, years: 0 })]; ACTS.co_start(G, 'Test Homes'); const c = G.person.estate; c.money = cash; return c; };
    const seen = v => { if (/undefined|NaN/.test(JSON.stringify(v))) out.bad.push('text ' + JSON.stringify(v).slice(0, 160)); return v; };
    who(100000); out.gate = !!companyBlocker(G) && ACTS.co_start(G, 'X') === null;
    // Play each size the sensible way, many times.
    const play = (size, fin, builder, plan, mix) => {
      const c = boss(DEV_SIZES[size].cost * 1.6); c.built = [{ name: 'a', size: 'estate', area: 'mills', homes: 120, mood: 55, quality: 55, year: 1, profit: 1 }]; c.staff = [];
      for (let i = 0; i < 5; i++) eco().year(G);
      const start = c.money; const l = c.plots.find(x => x.size === size); seen(POPUPS.dev_plot(G, l.id)); ACTS.dev_survey(G, l.id); ACTS.dev_haggle(G, l.id); ACTS.dev_buy(G, l.id); const d = c.devs[0]; let y = 0;
      while (c.devs.length && y < 40 && G.person.estate) {
        G.used = {}; G.person.bank.credit = 760;
        if (d.step === 'permission' && !d.mix) { ACTS.dev_meet(G, d.id); ACTS.dev_apply(G, d.id, mix || 'third'); }
        if (d.step === 'money') { seen(POPUPS.dev_fund(G, d.id)); ACTS.dev_fund_set(G, d.id, fin); }
        if (d.step === 'build' && !d.builder) { ACTS.dev_extra(G, d.id, 'park'); seen(POPUPS.dev_builder(G, d.id)); ACTS.dev_start(G, d.id, builder); }
        if (d.step === 'build') ACTS.dev_visit(G, d.id);
        if (d.step === 'sell' && !d.plan) { seen(POPUPS.dev_plan(G, d.id)); ACTS.dev_plan_set(G, d.id, plan); if (!c.devs.length) break; }
        seen(devOptions(G, d)); eco().year(G); est().year(G); y++;
      }
      return { y, profit: c.built.length > 1 ? c.built[c.built.length - 1].profit : null, start, end: c.money - c.debt, alive: !!G.person.estate };
    };
    out.sim = {};
    for (const size of Object.keys(DEV_SIZES)) for (const [fin, b, plan] of [['bank', 'solid', 'slow'], ['own', 'solid', 'all'], ['investors', 'fine', 'all'], ['early', 'cheap', 'all']]) {
      const N = fin === 'bank' ? 200 : 400; const g = []; let yrs = 0; let none = 0;
      for (let i = 0; i < N; i++) { const x = play(size, fin, b, plan); if (x.profit === null) { none++; continue; } g.push(x.profit / DEV_SIZES[size].cost); yrs += x.y; }
      g.sort((a, c) => a - c); out.sim[`${size}/${fin}/${b}`] = [Math.round(g.reduce((t, v) => t + v, 0) / g.length * 100), Math.round(g.filter(v => v < 0).length / g.length * 100), Math.round(yrs / g.length * 10) / 10, none];
    }
    // Company cash and the profit it reports agree (own money, no tax, no staff).
    { const x = play('close', 'own', 'solid', 'all'); const c = G.person.estate; out.books = Math.abs((x.end - x.start) - (x.profit - (c.tax || 0))) < 60000 ? true : [x, c.tax]; }
    // Keep and let: a pooled building with a mortgage, rent to the company, never to you.
    { let h = null; for (let i = 0; i < 12 && !h; i++) { play('street', 'bank', 'solid', 'keep'); h = G.person.homes.find(z => z.flats === 24); } // the bank may refuse in a bad year
      out.keep = !!h && h.co && h.mortgage > 0; const me = G.person.money; prop().year(G); est().year(G); out.rentCo = G.person.money >= me - 7000 && G.person.money <= me + 60000 && h.pool.filled > 12; TAB = 'property'; render(); seen(POPUPS.rent_roll(G)); seen(POPUPS.home(G, h.id)); }
    // Failure takes the company and nothing else, unless you signed.
    for (const sign of [false, true]) { const c = boss(0); G.person.homes[0].co = true; G.person.homes.push(normalHome({ id: 'mine', name: 'Studio', value: 100000, mortgage: 0, years: 0 })); c.money = 0; c.loan = 300000; c.guaranteed = sign; c.debt = 900000; G.person.money = 50000; const d0 = G.person.debt; est().year(G); out['fail' + sign] = [!G.person.estate, G.person.homes.length === 1 && G.person.homes[0].id === 'mine', G.person.money === 50000, sign ? G.person.debt > d0 + 100000 : G.person.debt === d0].join(); }
    // Bribes, leaning and dirty concrete need street smarts, raise heat, and can freeze the site.
    { const c = boss(5e6); const l = c.plots.find(x => x.size === 'close'); ACTS.dev_buy(G, l.id); const d = c.devs[0]; ACTS.dev_apply(G, d.id, 'sale'); out.honest = ACTS.dev_bribe(G, d.id) === null; G.person.stats.crime = 60; const h0 = G.person.law.heat; ACTS.dev_bribe(G, d.id); G.pendingEvent = null; out.heat = G.person.law.heat > h0; let fr = 0; for (let i = 0; i < 200; i++) { d.frozen = 0; d.shady = 3; G.person.law.heat = 80; d.step = 'build'; d.finance = 'own'; d.builder = 'solid'; d.years = 5; d.left = 9; c.money = 9e6; yearDev(G, d); G.pendingEvent = null; if (d.frozen) fr++; } out.froze = fr > 30 && fr < 160; }
    // One press a year.
    { const c = boss(5e6); G.person.money = 1e6; out.once = !!ACTS.co_put(G, 1000) && !ACTS.co_put(G, 1000) && !!ACTS.co_hire(G, 'foreman') && !ACTS.co_hire(G, 'foreman'); }
    // Leases, rent rounds, more than five lets, tax.
    who(400000); G.person.homes = Array.from({ length: 7 }, (_, i) => normalHome({ id: 'h' + i, name: 'Townhouse', value: 300000, mortgage: 0, years: 0 })); for (const h of G.person.homes) toggleRent(G, h.id); out.named = G.person.homes.filter(h => !h.pool).length; ACTS.applicant_take(G, 'h0', 0, 3); const t = G.person.homes[0].tenant; t.bond = 0; t.type = 'good'; const rent0 = t.rent; for (let i = 0; i < 2; i++) prop().year(G); out.lease = G.person.homes[0].tenant === t && t.rent <= rent0 * 1.17 && t.rent >= rent0 * 0.84; out.locked = ACTS.home_rent_set(G, 'h0', 1.35) === null;
    for (const x of LANDLORD_ROUND) if (x[0] !== 'cut') { G.person.money = 400000; if (!ACTS.landlord_do(G, x[0]) || ACTS.landlord_do(G, x[0])) out.bad.push('round ' + x[0]); } seen(POPUPS.landlord(G)); seen(POPUPS.home_tenant(G, 'h0'));
    const hx = G.person.homes[3]; hx.value = 500000; hx.paid = 300000; hx.cond = 100; const m0 = G.person.money; sellHome(G, 'h3', 500000); out.tax = Math.abs(G.person.money - m0 - (485000 - 33300)) < 5; const hy = G.person.homes[3]; G.person.housing = 'owned'; G.person.homeId = hy.id; hy.paid = 1000; const m1 = G.person.money; sellHome(G, hy.id, 100000); out.noTax = G.person.money - m1 === 97000;
    // Your own landlord.
    who(50000); ACTS.rental_take(G, 'onebed'); out.dep = G.person.tenancy.deposit === 2500; seen(POPUPS.my_landlord(G)); for (const a of ['my_repair', 'my_rent', 'my_paint']) { G.used = {}; if (!ACTS[a](G)) out.bad.push(a); } for (let i = 0; i < 30; i++) est().year(G); out.factor = G.person.tenancy.factor >= 0.8 && G.person.tenancy.factor <= 1.25; ACTS.rental_take(G, 'studio'); out.moved = G.person.tenancy.years === 0;
    // Every event works with every choice.
    for (const e of ESTATE_EVENTS) for (let i = 0; i < e.choices.length; i++) for (let k = 0; k < 4; k++) { const c = boss(9e6); const p = G.person; p.housing = 'renting'; p.tenancy = Object.assign(newTenancy(1000), { years: 4, nature: 'strict' }); p.homes.push(normalHome({ id: 'b', name: 'Block of six flats', kind: 'block', value: 900000, mortgage: 0, years: 0, rented: true, pool: { filled: 6, mood: 30 }, cond: 30 }), normalHome({ id: 'q', name: 'Studio', value: 90000, mortgage: 0, years: 0, rented: true, tenant: { name: 'A B', type: 'fair', years: 1, bond: 40, owed: 0, lease: 0 } })); ACTS.dev_buy(G, c.plots[0].id); Object.assign(c.devs[0], { step: 'build', finance: 'own', builder: 'solid', left: 2, years: 2 }); if (!e.cond(G)) { out.bad.push('cond ' + e.id); continue; } setPendingEvent(G, e.id); seen(G.pendingEvent); const x = resolvePendingEvent(G, i); seen(x); G.pendingEvent = null; }
    // An heir runs it. An old block with one tenant becomes a building.
    { const c = boss(2e6); G.person.homes[0].co = true; ACTS.dev_buy(G, c.plots[0].id); const kid = addPerson(G, 'child', { age: 22, last: 'X' }); const n = continueAsHeir(G, kid.id); out.heir = !!n.person.estate && n.person.estate.devs.length === 1 && n.person.homes.some(h => h.co); }
    { const o = newLife({}); o.person.homes = [{ id: 'z', name: 'Block of six flats', kind: 'block', area: 'mills', value: 1e6, mortgage: 0, rented: true, tenant: { name: 'Q', type: 'good', years: 1, bond: 50, owed: 0 } }]; delete o.person.estate; delete o.person.tenancy; migrate(o); out.old = o.person.homes[0].pool.filled === 5 && o.person.estate === null; }
    // Ready for the clicks below.
    boss(3e6); TAB = 'estate'; POPUP = null; render(); return out;
  });
  console.log('B11:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 6).join(' | '));
  for (const k of ['gate', 'keep', 'rentCo', 'honest', 'heat', 'froze', 'once', 'lease', 'locked', 'tax', 'noTax', 'dep', 'factor', 'moved', 'heir', 'old']) if (r[k] !== true) fail(`${k}: ${JSON.stringify(r[k])}`);
  if (r.books !== true) fail('books ' + JSON.stringify(r.books));
  if (r.named !== 5) fail('named tenants ' + r.named);
  for (const k of ['failfalse', 'failtrue']) if (r[k] !== 'true,true,true,true') fail(`${k} ${r[k]}`);
  const goal = { close: 18, street: 22, estate: 27, town: 34 };
  let lose = 0; let n = 0;
  for (const [k, [gain, bad, , none]] of Object.entries(r.sim)) { const g = goal[k.split('/')[0]]; if (k.includes('/bank/') && Math.abs(gain - g) > 9) fail(`${k} returns ${gain}%, plan says ${g}%`); if (gain < 1 || gain > g * 1.8) fail(`${k} returns ${gain}%`); if (none > 6) fail(`${k} never finished ${none}`); lose += bad; n++; }
  if (lose / n < 6 || lose / n > 32) fail(`${Math.round(lose / n)}% lose money`);
  await page.click('.opt:has-text("Look for land")');
  await page.click('#popup-root .opt:has-text("A close") >> nth=0');
  await page.click('#popup-root .opt:has-text("Buy it")');
  await page.click('#popup-root .close');
  await page.click('.opt:has-text("Ask for permission")');
  await page.click('#popup-root .opt:has-text("Half of them")');
  await page.click('#popup-root .close');
  if (!(await page.textContent('.content')).includes('The council is reading it')) fail('development through clicks');
};
