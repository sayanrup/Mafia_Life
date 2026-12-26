// Phase 8: everything together. Sensible lives, balance, speed and save size.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    const quiet = () => { let n = 0; while (G.pendingEvent && n++ < 20) { out.pop = (out.pop || 0) + 1; resolvePendingEvent(G, pick(G.pendingEvent.choices).idx); } G.nextPopup = null; G.banner = null; };
    const worth = [], ages = [], smarts = { 0: [], 1: [], 3: [] }; const times = []; let years = 0, slow = 0, job = 0, home = 0, alive40 = 0, size = 0, rich = 0;
    for (let i = 0; i < 200; i++) {
      G = newLife({}); const p = G.person; const study = [0, 1, 3][i % 3];
      while (p.alive) {
        quiet(); if (!p.alive) break;
        if (p.age < 18) for (const id of ['study', 'library', 'read'].slice(0, study)) doActivity(G, id);
        else {
          if (p.stats.stress > 50) { doActivity(G, 'meditate'); doActivity(G, 'vacation'); }
          if (p.age % 3 === 0) doActivity(G, 'doctor'); doActivity(G, 'workout');
          if (p.age === 18 && p.education.level === 'highschool' && i % 2) confirmCourse(G, p.education.grades >= 50 ? 'state' : 'community', null, pick(['business', 'cs', 'nursing', 'education', 'arts']));
          if (!p.job && !p.retired && !p.prison) { const open = G.jobBoard.map((x, k) => k).filter(k => !applyBlocker(G, k)).sort((a, b) => CAREERS_BY_ID[G.jobBoard[b].careerId].salary[0] - CAREERS_BY_ID[G.jobBoard[a].careerId].salary[0]); for (const k of open.slice(0, 1)) applyForJob(G, k); }
          if (p.job && p.job.progress >= 60) ACTS.promotion_ask(G);
          if (p.age >= 66 && p.job) ACTS.retire(G);
          if (p.money > 45000 && !p.homes.length) { const l = G.homeMarket.filter(x => ['house', 'flat'].includes(x.kind) && !mortgageBlocker(G, x, x.price)).sort((a, b) => a.price - b.price)[1]; if (l) buyHome(G, l.id); }
        }
        const t = performance.now(); ageUp(G); times.push(performance.now() - t); years++;
        if (p.age === 18 && p.alive) smarts[study].push(p.stats.smarts);
        if (p.age === 40 && p.alive) { alive40++; if (p.job) job++; if (p.homes.length) home++; worth.push(netWorth(G)); }
        if (p.age === 60 && netWorth(G) > 1000000) rich++;
      }
      ages.push(p.age); size = Math.max(size, JSON.stringify(G).length);
    }
    // The slowest but for one year in a thousand: a single pause of a busy machine says nothing about the game.
    times.sort((x, y) => x - y); slow = times[Math.floor(times.length * 0.999)];
    const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
    Object.assign(out, { death: mid(ages), worth: Math.round(mid(worth)), smarts: [mid(smarts[0]), mid(smarts[1]), mid(smarts[3])], job: Math.round(job / alive40 * 100), home: Math.round(home / alive40 * 100), rich: Math.round(rich / 2), perYear: Math.round(out.pop / years * 100) / 100, slow: Math.round(slow), size });
    // The legacy score knows about new things.
    G = newLife({}); G.person.age = 50; const a = legacyScore(G); G.person.topJob = 'x'; G.person.money = 1e7; foundBusiness(G, 'cafe', 'T'); out.score = legacyScore(G) > a + 80;
    return out;
  });
  console.log('B8:', JSON.stringify(r));
  if (r.death < 70 || r.death > 86) fail('median death ' + r.death);
  if (r.worth < 15000 || r.worth > 300000) fail('net worth at 40: ' + r.worth);
  if (!(r.smarts[0] < r.smarts[1] && r.smarts[1] < r.smarts[2])) fail('studying should pay: ' + r.smarts);
  if (r.job < 65) fail('employed at 40: ' + r.job); if (r.home < 15) fail('own a home at 40: ' + r.home);
  if (r.rich > 35) fail('millionaires at 60: ' + r.rich); if (r.perYear > 2.2) fail('popups a year ' + r.perYear);
  if (r.slow > 100) fail('a year takes ' + r.slow + ' ms'); if (r.size > 400000) fail('save size ' + r.size); if (!r.score) fail('legacy score');
};
