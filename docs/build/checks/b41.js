// Organised crime, inside the life: no second game, one press a year, old saves come across, and it is a risk, not a cash machine.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], end: {}, rate: {} };
    const who = (age, street) => { G = newLife({ first: 'Tara', last: 'Reed' }); const p = G.person; p.age = age; p.stats.crime = street; p.education.enrolled = null; p.education.level = 'highschool'; p.money = 60000; p.crime.record = 0; G.pendingEvent = null; G.eventQueue = []; G.nextPopup = null; SETTINGS.guide = 'off'; ensureTown(G); return p; };
    const once = (id, ...a) => { const x = ACTS[id](G, ...a); const y = ACTS[id](G, ...a); return [x, y]; };
    const calm = () => { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[Math.floor(Math.random() * G.pendingEvent.choices.length)].idx); };
    // Words: every line is there, and nothing is left unfilled.
    for (const g of GIGS_MOB) if (g.scene.length !== 4 || g.scene.slice(1).some(x => x.length !== 4 || !(x[1] in G_STATS()))) out.bad.push('gig ' + g.id);
    for (const x of Object.values(RACKETS)) if (x.moves.length < 4 || x.moves.some(v => !v[5] || (v[3] !== null && !v[6]))) out.bad.push('racket ' + x.id);
    for (const x of MOB_ASK) if (x.length !== 7) out.bad.push('ask ' + x[0]);
    function G_STATS() { return { smarts: 1, crime: 1, looks: 1, fitness: 1, karma: 1, happiness: 1, creative: 1 }; }
    // No second game.
    out.frames = document.querySelectorAll('iframe').length; out.bridge = typeof CRIME_BRIDGE;
    // The way in.
    who(15, 40); out.young = canJoin(G, G.person.mob.gangs[0]); let p = who(25, 40); setPendingEvent(G, 'crime_entry'); out.entry = G.pendingEvent.choices.length; resolvePendingEvent(G, 0); out.joined = !!p.mob.out && p.crime.career && turfMine(G).length === 2 && p.mob.gangs.length === 2;
    // Once a year each.
    const o1 = once('mob_order', ordersNow(G)[0]); const l1 = once('mob_lunch'); out.once = !!o1[0] && o1[1] === null && !!l1[0] && l1[1] === null;
    p.mob.dirty = 60000; const k1 = ACTS.racket_open(G, 'shops'); out.slots = !!k1 && racketBlock(G, 'cards') !== null; const id = p.mob.rackets[0].id; const m1 = once('racket_do', id, 0); const g1 = once('racket_do', id, 'grow'); out.racket = !!m1[0] && m1[1] === null && !!g1[0] && g1[1] === null && p.mob.rackets[0].level === 2;
    const w1 = once('wash', 'car', 'all'); out.wash = !!w1[0] && w1[1] === null; out.low = washBlock(G, 'hotel') !== null && turfBlock(G) !== null;
    // Prison shuts all of it.
    sendToPrison(G, 3, 'a test'); G.used = {}; out.inside = ACTS.racket_do(G, id, 1) === null && ACTS.mob_lunch(G) === null && !navTabs().some(t => ['outfit', 'rackets', 'turf', 'wash', 'gigs'].includes(t.id));
    // Your own, with streets and a war.
    p = who(30, 90); crewOf(G).push({ id: 'a', first: 'A', last: 'B', skill: 60, nerve: 60, loyal: 60 }, { id: 'b', first: 'C', last: 'D', skill: 60, nerve: 60, loyal: 60 }); out.found = !!ACTS.mob_start(G, MOB_NAMES.find(n => !p.mob.gangs.some(g => g.name === n))) && mobRank(G) === 4;
    p.mob.men = Array.from({ length: 14 }, () => Object.assign(newSoldier(95, 99), { role: 'muscle' })); p.mob.dirty = 5e6; let y = 0; while (!p.mob.won && y++ < 60) { G.used = {}; for (let i = 0; i < 8; i++) if (p.mob.turf[i].who !== 'you') ACTS.turf_do(G, i, 'shops'); } out.won = [p.mob.won, y, p.mob.gangs.length];
    // Heirs.
    const kid = addPerson(G, 'child', { age: 24, closeness: 80 }); p.alive = false; const ns = continueAsHeir(G, kid.id); G = ns; out.heir = !!(ns.person.crime.inherit && ns.person.crime.inherit.mob) && !ns.person.mob.out; calm(); out.took = !!mobInherit(ns) && mobRank(ns) === 4 && turfMine(ns).length === 8;
    // A save from the old mafia game.
    const old = newLife({}); delete old.person.mob; old.person.age = 35; old.person.crime = { career: true, state: { player: { rank: 'Capo', cash: { dirty: 90000 }, heat: { feds: 40 }, crew: { size: 9 }, affiliation: { type: 'member', gangId: 'x' }, extortionRackets: [{}], operations: {} }, gangs: { x: { name: 'The Kings' } }, ownedBusinesses: [{ purchasePrice: 10000 }], meta: {} }, monthsLeft: 4, record: 2, inherit: null };
    const mg = migrate(old).person; out.old = mg.mob.dirty === 98000 && mg.mob.out.rank === 2 && mg.mob.out.name === 'The Kings' && mg.mob.men.length === 5 && mg.crime.state === null && mg.crime.record === 2; out.json = JSON.parse(JSON.stringify(mg)).mob.rackets.length === 2;
    // Gigs, over many tries.
    for (const g of GIGS_MOB) { let w = 0; for (let i = 0; i < 480; i++) { who(28, g.street + 8); G.person.mob.gigs = [g.id]; ACTS.gig_go(G, g.id); const x = ACTS.gig_reply(G, g.id, i % 3); if (x && x.ok) w++; } out.rate[g.id] = Math.round(w / 4.8); }
    // Forty years of it, by somebody who does everything.
    const res = { age: [], clean: [], rank: [], jail: 0, killed: 0, probe: [], take: [] };
    for (let n = 0; n < 240; n++) {
      p = who(20, 45); p.traits = p.traits || []; joinOutfit(G, 'g0'); let jail = 0;
      for (let i = 0; i < 35 && p.alive; i++) {
        calm(); for (const a of ['meditate', 'doctor', 'workout', 'rest', 'therapy', 'vacation']) if (ACTIVITIES.some(x => x.id === a)) doActivity(G, a); if (p.prison) jail++; G.banner = null; const m = p.mob;
        for (const g of m.gigs.slice(0, 2)) { ACTS.gig_go(G, g); ACTS.gig_reply(G, g, i % 3); calm(); }
        if (m.out) { if (m.out.chief) { ACTS.mob_order(G, ordersNow(G)[i % 3]); ACTS.mob_lunch(G); } if (m.out.rank < 3) ACTS.mob_up(G); else if (m.out.rank === 3 && i % 5 === 0) ACTS.mob_coup(G); }
        POPUPS.mob_hire(G); if (m.cands[0]) ACTS.mob_hire(G, m.cands[0].id); for (const c of m.men) ACTS.mob_man_do(G, c.id, i % 2 ? 'talk' : 'pay');
        for (const k of Object.keys(RACKETS).reverse()) if (!racketBlock(G, k)) { ACTS.racket_open(G, k); break; }
        m.rackets.forEach((q, j) => { if (m.men[j]) q.boss = m.men[j].id; for (let v = 0; v < 4; v++) ACTS.racket_do(G, q.id, v); ACTS.racket_do(G, q.id, 'grow'); });
        for (const k of Object.keys(WASHES)) ACTS.wash(G, k, 'all'); if (m.probe > 30) for (const k of Object.keys(EYES)) ACTS.eyes(G, k);
        if (p.crime.career === false && !p.prison) joinOutfit(G, p.mob.gangs[0].id);
        ageUp(G);
      }
      res.age.push(p.age); res.clean.push(Math.round(p.money / 1000)); res.rank.push(mobRank(G)); res.take.push(Math.round(p.mob.took / 1000)); res.jail += jail; if (!p.alive) { res.why = res.why || {}; res.why[p.cause] = (res.why[p.cause] || 0) + 1; if (/shot/.test(p.cause || '')) res.killed++; } }
    // Money is judged by the average: these careers end either near nothing or very rich, and the middle one falls in the gap.
    const mid = a => a.sort((x, z) => x - z)[Math.floor(a.length / 2)];
    out.end = { age: mid(res.age), clean: Math.round(res.clean.reduce((t, x) => t + x, 0) / res.clean.length), best: Math.max(...res.clean), rank: mid(res.rank), took: mid(res.take), jail: Math.round(res.jail / 240 * 10) / 10, killed: res.killed, why: res.why };
    // Every screen and popup draws.
    p = who(40, 80); joinOutfit(G, 'g1'); p.mob.out.rank = 3; p.mob.men.push(newSoldier(50, 60)); p.mob.rackets.push(newRacket('shops'), newRacket('casino')); p.mob.dirty = 400000; p.mob.gangs[0].war = true; p.mob.probe = 72;
    out.tabs = navTabs().filter(t => currentHubOf(t.id) === 'crime').map(t => t.id).join(); function currentHubOf(t) { return HUBS.find(h => h.tabs.includes(t)).id; }
    for (const t of ['streets', 'gigs', 'outfit', 'turf', 'rackets', 'wash']) { TAB = t; render(); if (document.querySelector('.content').innerText.length < 60) out.bad.push('screen ' + t); if (/undefined|NaN|\[object/.test(document.querySelector('.content').innerText)) out.bad.push('text ' + t); }
    for (const [i, ...a] of [['mob_orders'], ['mob_kick'], ['mob_coup'], ['mob_out'], ['mob_hire'], ['mob_man', p.mob.men[0].id], ['mob_charge', p.mob.men[0].id], ['rackets_new'], ['racket', p.mob.rackets[1].id], ['turf', 0], ['turf', 5], ['gang', p.mob.gangs[0].id], ['gang', p.mob.gangs[1].id], ['wash', 'art'], ['gig', 'boat'], ['gig_scene', 'boat'], ['mob_way']]) { POPUP = { id: i, args: a }; render(); const x = document.querySelector('#popup-root'); if (!x || /undefined|NaN|\[object/.test(x.innerText)) out.bad.push('popup ' + i); }
    POPUP = null; TAB = 'life'; for (let i = 0; i < MOB_ASK.length; i++) { p.mob.asked = MOB_ASK.map((_, j) => j).filter(j => j !== i); setPendingEvent(G, 'mob_ask'); if (/\{|undefined/.test(JSON.stringify(G.pendingEvent.choices) .replace(/[{}]"|"[{}]|\{"idx|\}\]|\},/g, '') + G.pendingEvent.text)) out.bad.push('ask text ' + i); const t = resolvePendingEvent(G, i % 3); if (!t || /undefined|\{m/.test(t.text)) out.bad.push('ask ' + i); }
    G.pendingEvent = null; G.banner = null; p.law.case = null; p.prison = null; return out;
  });
  console.log('B41:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(' | ')); if (r.frames || r.bridge !== 'undefined') fail('a second game');
  for (const k of ['young', 'joined', 'once', 'slots', 'racket', 'wash', 'low', 'inside', 'found', 'heir', 'took', 'old', 'json']) if (!r[k]) fail(k);
  if (r.entry !== 4) fail('ways in ' + r.entry); if (!r.won[0] || r.won[2] !== 0) fail('winning the town ' + r.won);
  for (const [k, v] of Object.entries(r.rate)) if (v < 38 || v > 88) fail(`gig ${k} ${v}%`);
  if (r.end.jail < 1 || r.end.jail > 16) fail('years inside ' + r.end.jail); if (r.end.clean < 300 || r.end.clean > 60000) fail('money ' + r.end.clean); if (r.end.rank < 1) fail('rank ' + r.end.rank); if (r.end.age < 48) fail('they die too young ' + r.end.age); if (r.end.killed > 84) fail('killed ' + r.end.killed);
  // By hand.
  await page.evaluate(() => { const p = G.person; p.stats.crime = 80; p.mob.dirty = 400000; G.used = {}; SETTINGS.guide = 'off'; TAB = 'life'; render(); });
  await page.click('.nav-btn:has-text("Crime")'); await page.click('.hub .opt:has-text("Illegal businesses")'); await page.click('.asset:has-text("Protection money")'); await page.click('#popup-root .opt:has-text("Mend a window")'); await page.click('#popup-root .close'); if (!(await page.textContent('#popup-root')).includes('Done this year')) fail('a racket by hand');
  await page.keyboard.press('Escape'); await page.click('.sheet-head .round >> nth=0'); await page.click('.hub .opt:has-text("Launder money")'); await page.click('.opt:has-text("Casino chips")'); await page.fill('#popup-root input', '5000'); await page.click('#popup-root .opt:has-text("That much")'); if (await page.evaluate(() => G.person.mob.dirty) !== 395000) fail('typed amount ' + await page.evaluate(() => G.person.mob.dirty));
};
