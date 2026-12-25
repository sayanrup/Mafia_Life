// Fortune: the House, giving, boards, office, season, the dark ledger, tree, heirs.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const who = money => { G = newLife({ first: 'Ada', last: 'Fox' }); const p = G.person; p.age = 45; p.money = money; p.stats.karma = 60; for (const [r, a] of [['child', 22], ['sibling', 40], ['spouse', 44], ['child', 19]]) addPerson(G, r, { age: a, last: 'Fox', closeness: 70 }); G.pendingEvent = null; G.used = {}; };
    const y = id => SYSTEMS.find(z => z.id === id).year(G);
    who(1000); out.gate = ACTS.house_found(G, 0) === null; G.generation = 2; G.legacyTotal = 1200; out.gen2 = !!ACTS.house_found(G, 0);
    who(3e7); ACTS.house_found(G, 1); const h = G.house; out.newMoney = houseTier(G) === 0 && ACTS.season_go(G, 'opera', false, 2000) === null && ACTS.office_open(G) === null && ACTS.board_join(G, 'bank', 1e5) === null;
    for (const q of ['house_season', 'house_dark', 'house_perks', 'house_look', 'house_rich', 'house_office']) seen(POPUPS[q](G)); for (const g of Object.keys(GIVING)) seen(POPUPS.house_give(G, g)); for (const b of Object.keys(BOARDS)) seen(POPUPS.house_board(G, b));
    out.once = !!ACTS.house_give_do(G, 'art', 0) && ACTS.house_give_do(G, 'art', 0) === null;
    // A family that tries gets there in a life or two; one that does nothing does not.
    const climb = (active, money, gens) => { who(money); G.house = null; ACTS.house_found(G, 0); const t = []; for (let i = 0; i < 40; i++) { G.used = {}; G.pendingEvent = null; G.person.stats.stress = 20; if (active) { for (const g of Object.keys(GIVING)) ACTS.house_give_do(G, g, 0); for (const e of SEASON) ACTS.season_go(G, e[0], houseTier(G) >= 2, houseTier(G) >= 2 ? 60000 : 2000); if (G.house.boards.length < boardSeats(G)) { const b = Object.keys(BOARDS).find(x => !onBoard(G, x)); if (b) ACTS.board_join(G, b, Math.max(100000, Math.round(netWorth(G) * 0.004 / 1000) * 1000)); } for (const b of G.house.boards) ACTS.board_vote(G, b.id, 1); } G.person.money += money * 0.05; y('fortune'); t.push(G.house.standing); } return t; };
    const lazy = climb(false, 1e7); const keen = climb(true, 1e7); const huge = climb(true, 1e9); out.lazy = lazy[39]; out.keen = [keen[9], keen[24], keen[39]]; out.huge = huge[39];
    // Office: careful is steady, bold earns more on average, nothing vanishes.
    for (const st of Object.keys(OFFICE_STYLES)) { let t = 0; let low = 9; for (let i = 0; i < 80; i++) { who(1e6); ACTS.house_found(G, 0); G.house = freshHouse(G, 'x'); G.house.office = { money: 1e6, style: st, adviser: 'none', allowance: 0, last: 0 }; for (let k = 0; k < 20; k++) { SYSTEMS.find(z => z.id === 'economy').year(G); y('fortune'); } const g = Math.pow(G.house.office.money / 1e6, 1 / 20) - 1; t += g; low = Math.min(low, g); } out[st] = [Math.round(t / 80 * 1000) / 10, Math.round(low * 1000) / 10]; }
    // The dark ledger.
    who(5e6); ACTS.house_found(G, 0); out.shy = ACTS.dark_do(G, 'message') === null; G.person.stats.crime = 90; G.person.crime.career = true; for (let i = 0; i < 25; i++) { G.used = {}; G.person.money = 5e6; for (const d of DARK_DEEDS) { ACTS.dark_do(G, d[0]); G.pendingEvent = null; G.eventQueue = []; G.person.law.case = null; } y('fortune'); G.person.law.heat = 10; } out.feared = G.house.feared; out.fearStanding = G.house.standing;
    // Boards: seats follow standing, votes once a year. Bank seat makes loans cheaper.
    who(5e7); ACTS.house_found(G, 0); G.house.standing = 400; const r0 = mortgageRate(G); ACTS.board_join(G, 'bank', 100000); out.rate = Math.round((r0 - mortgageRate(G)) * 1000) === 5; ACTS.board_join(G, 'paper', 100000); out.seats = ACTS.board_join(G, 'museum', 100000) === null; for (const b of Object.keys(BOARDS)) { G.house.boards = [{ id: b, years: 0 }]; for (const side of [0, 1]) for (let k = 0; k < 3; k++) { G.year++; G.used = {}; const x = seen(ACTS.board_vote(G, b, side)); if (!x || ACTS.board_vote(G, b, side)) out.bad.push('vote ' + b); } }
    // Perks reach the heir, never more than three; the House lives on; the office is not taxed.
    G.house.standing = 900; for (const k of Object.keys(HOUSE_PERKS)) ACTS.perk_set(G, k); out.perks = G.house.perks.length; G.house.office = { money: 5e6, style: 'careful', adviser: 'banker', allowance: 0.05, last: 0 }; G.person.money = 100; const kid = G.people.find(n => n.role === 'child'); out.tax = inheritance(G, kid).tax; const n = continueAsHeir(G, kid.id); out.heir = !!n.house && n.house.office.money === 5e6 && n.person.debt === 0; G = n; seen(renderTree());
    // Every event, every choice, twice.
    for (const e of FORTUNE_EVENTS) for (let i = 0; i < e.choices.length; i++) for (let k = 0; k < 6; k++) { who(1e6); G.house = freshHouse(G, 'x'); G.house.standing = 500; G.house.feared = 700; G.person.stats.crime = 60; G.person.stats.stress = 80; if (!e.cond(G)) { out.bad.push('cond ' + e.id); continue; } setPendingEvent(G, e.id); seen(G.pendingEvent); seen(resolvePendingEvent(G, i)); G.pendingEvent = null; }
    for (let i = 0; i < 60; i++) { who(8e6); G.house = freshHouse(G, 'x'); for (let k = 0; k < 12 && G.person.alive; k++) { while (G.pendingEvent) resolvePendingEvent(G, pick(G.pendingEvent.choices).idx); ageUp(G); } if (!isFinite(G.house.standing) || !isFinite(netWorth(G))) out.bad.push('numbers'); }
    const old = newLife({}); delete old.house; migrate(old); out.old = old.house === null;
    who(3e7); G.house = freshHouse(G, 'Still here'); G.house.standing = 420; for (const t of ['house', 'giving', 'office', 'tree']) { TAB = t; render(); seen(document.querySelector('.content').innerText); if (document.documentElement.scrollWidth > innerWidth) out.bad.push('wide ' + t); }
    TAB = 'house'; POPUP = null; render(); return out;
  });
  console.log('B13:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  for (const k of ['gate', 'gen2', 'newMoney', 'once', 'shy', 'rate', 'seats', 'heir', 'old']) if (r[k] !== true) fail(`${k}: ${r[k]}`);
  if (r.lazy > 260) fail('doing nothing reaches ' + r.lazy); if (r.keen[0] < 150 || r.keen[2] < 550 || r.keen[2] > 800) fail('effort reaches ' + r.keen); if (r.huge < 700) fail('a billion and effort reaches ' + r.huge);
  if (!(r.careful[0] > 2 && r.careful[0] < r.balanced[0] && r.balanced[0] < r.bold[0] && r.bold[0] < 11)) fail('office returns'); if (r.careful[1] < 0) fail('careful can lose');
  if (r.feared < 600) fail('feared ' + r.feared); if (r.perks !== 3) fail('perks ' + r.perks); if (r.tax) fail('office taxed ' + r.tax);
  await page.click('.opt:has-text("The season")'); await page.click('#popup-root .opt:has-text("The opera") >> nth=0'); await page.click('#popup-root .close'); await page.keyboard.press('Escape');
  await page.click('.nav-btn:has-text("People")'); await page.click('.subtabs .chip:has-text("Family tree")'); await page.click('.kin:not([disabled]) >> nth=0'); if (!await page.$('#popup-root')) fail('tree opens people');
};
