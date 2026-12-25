// Sport: joining, training, seasons, offers, the cup, injuries, afterwards, money.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object|\{c\}|\{t\}).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const who = (age, id, more) => { G = newLife({}); G.level = 'normal'; const p = G.person; p.traits = []; p.age = age; p.background = 'middle'; p.stats.health = 95; p.stats.fitness = 65; for (const k of ['smarts', 'looks', 'karma', 'happiness', 'creative']) p.stats[k] = 55; G.pendingEvent = null; G.used = {}; if (id) p.sport = Object.assign(freshSport(id, 80, 50), more || {}); };
    const sys = SYSTEMS.find(z => z.id === 'sport');
    // Every moment, every answer, both ways, in every sport.
    for (const id of Object.keys(SPORTS)) { const n = SPORT_MOMENTS[SPORTS[id][3]].length; for (let m = 0; m < n; m++) for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { who(22, id, { tier: 2, peak: 2, skill: 62 }); G.person.sport.play = { order: [m, (m + 1) % n, (m + 2) % n], step: 0, edge: 0, line: null }; seen(POPUPS.season(G)); let x = ACTS.season_reply(G, i); let g = 0; while (x && x.popup && g++ < 4) { seen(POPUPS.season(G)); x = ACTS.season_reply(G, i); } if (!x || !x.text) out.bad.push('season ' + id); seen(x); if (ACTS.sport_season(G)) out.bad.push('two seasons'); if (G.person.sport.offer) { seen(POPUPS.sport_offer(G)); seen(ACTS.sport_sign(G, pick(['yes', 'no', 'more']))); } TAB = 'sport'; seen(renderSport()); } }
    // One press a year each, three in all.
    who(22, 'football', { tier: 3, peak: 3, skill: 80, fans: 60 }); let t = 0; for (const k of Object.keys(TRAIN_ACTS)) { if (seen(ACTS.sport_train(G, k))) t++; if (ACTS.sport_train(G, k)) out.bad.push('twice ' + k); } out.cap = t; for (const k of Object.keys(TRAIN_ACTS)) { G.used = {}; if (!seen(ACTS.sport_train(G, k))) out.bad.push('train ' + k); }
    // Blocks.
    who(5); out.young = ACTS.sport_join(G, 'football') === null; who(40); out.old = ACTS.sport_join(G, 'football') === null; who(12); out.join = !!ACTS.sport_join(G, 'football') && ACTS.sport_join(G, 'tennis') === null; who(22, 'football', { tier: 3, skill: 85, peak: 3 }); G.year = 2030; while (G.year % 4 !== 2) G.year++; let won = 0; for (let i = 0; i < 300; i++) { G.used = {}; const x = ACTS.cup_go(G, i % 3); if (x.ok) won++; seen(x); G.person.stats.happiness = 55; } out.cup = Math.round(won / 3); out.cupOnce = ACTS.cup_go(G, 0) === null; G.year++; G.used = {}; out.cupYear = ACTS.cup_go(G, 0) === null;
    // A job and a contract do not go together.
    who(22, 'football', { tier: 1, peak: 1, skill: 66 }); G.person.job = freshJob(CAREERS_BY_ID.teacher); makeOffer(G, 2); seen(POPUPS.sport_offer(G)); ACTS.sport_sign(G, 'yes'); out.quit = G.person.job === null && G.person.sport.tier === 2; out.label = sportTitle(G); refreshJobBoard(G); const full = G.jobBoard.findIndex(j => !j.partTime); out.noJob = full < 0 || /contract/.test(applyBlocker(G, full)); out.flow = FLOW_HOOKS.some(f => f(G).some(z => z[0] === 'Football'));
    // Whole careers for children who train every year.
    const tally = [0, 0, 0, 0, 0]; let titles = 0; let cups = 0; let hurt = 0; let worth = []; const N = 260; const ids = Object.keys(SPORTS);
    for (let i = 0; i < N; i++) { who(10); const p = G.person; const id = ids[i % ids.length]; p.age = Math.max(9, SPORTS[id][4]); ACTS.sport_join(G, id); let peak = 0; let last = null; while (p.sport && p.sport.role === 'player' && p.age < 50) { last = p.sport; G.used = {}; G.person.stats.health = 90; for (const k of p.sport.tired > 50 ? ['rest', 'coach', 'watch'] : ['extra', 'coach', 'gym']) ACTS.sport_train(G, k); let x = ACTS.sport_season(G); let g = 0; while (x && x.popup && g++ < 5) x = ACTS.season_reply(G, rand(0, 2)); if (p.sport.offer) ACTS.sport_sign(G, 'yes'); if (!cupBlock(G)) ACTS.cup_go(G, 0); if (p.sport.out) hurt++; peak = Math.max(peak, p.sport.peak); p.age++; G.year++; p.money += sportPay(G); sys.year(G); if (!isFinite(p.money)) out.bad.push('money'); } tally[peak]++; titles += last.titles; cups += last.cup; if (peak >= 3) worth.push(p.money); }
    out.tally = tally.map(v => Math.round(v / N * 100)); out.titles = Math.round(titles / N * 10) / 10; out.cups = cups; out.hurt = Math.round(hurt / N * 10) / 10;
    // Children who only turn up.
    let lazy = 0; for (let i = 0; i < 200; i++) { who(10, null); const p = G.person; ACTS.sport_join(G, 'football'); let peak = 0; while (p.sport && p.age < 40) { if (p.sport.offer) ACTS.sport_sign(G, 'yes'); peak = Math.max(peak, p.sport.peak); p.age++; G.year++; sys.year(G); } if (peak >= 2) lazy++; } out.lazy = Math.round(lazy / 2);
    // Afterwards.
    for (const k of Object.keys(AFTER)) { who(34, 'boxing', { tier: 3, peak: 3, fans: 60, skill: 75 }); seen(POPUPS.sport_end(G)); const x = ACTS.sport_after(G, k); if (!x) out.bad.push('after ' + k); seen(x); TAB = 'sport'; seen(renderSport()); if (k !== 'stop' && !(sportPay(G) > 10000)) out.bad.push('pay after ' + k); }
    let coachYears = 0; for (let i = 0; i < 60; i++) { who(36, 'football', { tier: 2, peak: 3, fans: 50, skill: 75 }); ACTS.sport_after(G, 'coach'); while (G.person.sport && G.person.age < 80) { G.used = {}; seen(ACTS.coach_year(G, pick(Object.keys(COACH_WAYS)))); G.person.age++; coachYears++; sys.year(G); } } out.coach = Math.round(coachYears / 60);
    who(24, 'tennis', { tier: 3, peak: 3 }); sendToPrison(G, 3, 'robbery'); sys.year(G); out.prison = G.person.sport === null && !!G.person.sportPast;
    const o = newLife({}); delete o.person.sport; migrate(o); out.save = o.person.sport === null;
    who(17, 'football', { tier: 1, peak: 1, skill: 66, talent: 90 }); makeOffer(G, 2); TAB = 'sport'; POPUP = null; SETTINGS.sheet = 'tall'; render(); return out;
  });
  console.log('B23:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  if (r.cap !== 3) fail('training a year ' + r.cap);
  for (const k of ['young', 'old', 'join', 'cupOnce', 'cupYear', 'quit', 'noJob', 'flow', 'prison', 'save']) if (!r[k]) fail(k);
  if (r.label !== 'Footballer') fail('label ' + r.label);
  const pro = r.tally[2] + r.tally[3] + r.tally[4]; const top = r.tally[3] + r.tally[4];
  if (pro < 20 || pro > 60) fail('who train and are paid ' + pro + '%'); if (top < 6 || top > 30) fail('who reach the top league ' + top + '%'); if (r.tally[4] > 10) fail('the very best ' + r.tally[4] + '%'); if (r.lazy >= pro) fail(`turning up should not be enough: ${r.lazy}% and ${pro}%`);
  if (r.cup < 35 || r.cup > 75) fail('finals won ' + r.cup); if (r.titles > 5) fail('titles ' + r.titles); if (r.hurt < 0.5 || r.hurt > 5) fail('injuries ' + r.hurt); if (r.coach < 6) fail('coaches last ' + r.coach);
  await page.click('.opt:has-text("It will not wait")'); await page.click('#popup-root .opt:has-text("Sign")'); await page.keyboard.press('Escape');
  await page.click('.opt:has-text("Play the season")'); for (let i = 0; i < 3; i++) await page.click('#popup-root .opt >> nth=1'); if (await page.evaluate(() => G.person.sport.seasons.length) !== 1) fail('season through clicks');
};
