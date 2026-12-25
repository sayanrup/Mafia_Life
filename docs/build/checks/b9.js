// Careers second pass, one press a year, stock, tenants.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const who = (age, ed) => { G = newLife({}); const p = G.person; p.age = age; Object.assign(p.stats, { smarts: 90, creative: 80, fitness: 80, looks: 70, stress: 20 }); p.education = Object.assign({ level: 'college', enrolled: null, grades: 90, degreeGrade: 90, major: 'biology', collegeYears: 0, postgrad: [], certs: [], certNow: null, place: 'state', program: null }, ed); G.pendingEvent = null; G.used = {}; G.groupUsed = {}; };
    // Paths name real careers, start low, and need fewer years than a life.
    for (const [a, y, b, l] of CAREER_PATHS) if (!CAREERS_BY_ID[a] || !CAREERS_BY_ID[b] || l < 1 || l > 3 || y > 10 || a === b) out.bad.push(`path ${a} ${b}`);
    for (const c of CAREERS) if (c.pace.length !== 5 || !specOf({ careerId: c.id })) out.bad.push('career ' + c.id);
    out.idle = MAJORS.filter(m => !CAREERS.some(c => (c.majors || c.course || []).includes(m.id))).map(m => m.id);
    // Every specialism card works.
    for (const d of SPECIALISMS) for (const a of d.actions) for (let k = 0; k < 6; k++) { who(30); G.person.job = freshJob(CAREERS_BY_ID[d.careers[0]]); const x = ACTS.spec(G, a[0]); if (!x || /undefined|NaN/.test(x.text)) out.bad.push(`${d.id}/${a[0]}`); if (ACTS.spec(G, a[0])) out.bad.push('twice ' + a[0]); }
    // Twelve years of nursing does not make a consultant, and a physics doctorate is not medical school.
    who(40, { postgrad: ['med_school'], major: 'medicine' }); G.person.careerYears = { nurse: 12 }; G.person.experience = { health: 12 }; out.nurse = startLevel(G, CAREERS_BY_ID.doctor).level;
    who(40, { postgrad: ['doctorate'], major: 'medicine' }); out.phd = jobBlockers(G, CAREERS_BY_ID.doctor).length > 0 && jobBlockers(G, CAREERS_BY_ID.lawyer).length > 0;
    // Changing employer keeps your level; a trade course skips the first step; conviction ends clean-record jobs.
    who(35); G.person.job = freshJob(CAREERS_BY_ID.programmer, { level: 3 }); startJob(G, CAREERS_BY_ID.programmer, { employer: 'X' }); out.keeps = G.person.job.level === 3 && G.person.job.raise > 1;
    who(20, { major: 'electrics' }); out.course = startLevel(G, CAREERS_BY_ID.electrician).level === 1;
    who(35); G.person.job = freshJob(CAREERS_BY_ID.teacher, { level: 2 }); G.person.crime.record = 1; yearWork(G); out.record = !G.person.job;
    who(45); out.old = jobBlockers(G, CAREERS_BY_ID.soldier).some(x => /38/.test(x));
    // Evening study keeps the job.
    who(28, { level: 'highschool', major: null, place: null, grades: 80 }); G.person.job = freshJob(CAREERS_BY_ID.retail); confirmCourse(G, 'online', null, 'business'); out.evening = !!G.person.job; for (const g of ['popup', 'x']) if (!POPUPS.career_map(G, 'retail')) out.bad.push('map');
    // Pace: a first promotion in a few years, the top only for the few.
    const run = keen => { let first = 0, top = 0; const tops = []; const N = 80; for (let i = 0; i < N; i++) { who(24); const p = G.person; p.job = freshJob(CAREERS_BY_ID.programmer); let f = 0; for (let y = 1; y <= 35; y++) { G.used = {}; G.groupUsed = {}; p.stats.stress = 30; if (keen) { ACTS.work(G, 'hard'); ACTS.spec(G, 'refactor'); ACTS.spec(G, 'mentor'); ACTS.spec(G, 'ship'); ACTS.promotion_ask(G); } const j = p.job; yearWork(G); if (!p.job) p.job = j; SYSTEMS.find(x => x.id === 'specialisms').year(G); if (!f && p.job.level > 0) f = y; if (p.job.level === 5 && !tops[i]) tops[i] = y; } first += f || 35; if (p.job.level === 5) top++; } return [Math.round(first / N * 10) / 10, Math.round(top / N * 100), tops.filter(Boolean).sort((a, b) => a - b)[Math.floor(N / 2)] || 99]; };
    out.ordinary = run(false); out.keen = run(true);
    // One press a year in hustles.
    who(26); startHustle(G, 'author', {}); ACTS.hustle_work(G, 'author', 'start'); out.push = !!ACTS.hustle_work(G, 'author', 'push') && !ACTS.hustle_work(G, 'author', 'push');
    // Stock: five lines, once each.
    who(30); G.person.money = 500000; const b = foundBusiness(G, 'cafe', 'T').biz; b.cash = 100000; out.stock = [0, 1, 2, 3, 4, 0].map(i => !!ACTS.biz_stock_buy(G, b.id, i)).join(); const with5 = b.now; yearBusiness(G, b); out.stockOk = with5 === 14 && b.stocked === 0; for (const g of Object.keys(BIZ_GOODS)) if (!BIZ_BY_ID[g] || (BIZ_GOODS[g].length < 1 || BIZ_GOODS[g].length > 5)) out.bad.push('goods ' + g);
    // Tenants.
    who(35); G.person.homes = [normalHome({ id: 'h', name: 'Townhouse', value: 300000, mortgage: 0, years: 0 })]; toggleRent(G, 'h'); const h = homeById(G, 'h'); out.apply = h.applicants.length === 3 && !!POPUPS.home_applicants(G, 'h'); ACTS.applicant_take(G, 'h', 1); out.tenant = !!h.tenant && !h.applicants.length; h.tenant = null; h.rented = false; ACTS.home_short(G, 'h'); const m = G.person.money; SYSTEMS.find(x => x.id === 'property').year(G); out.short = h.short && G.person.money > m && !h.tenant;
    who(30); G.person.job = freshJob(CAREERS_BY_ID.paralegal); G.person.careerYears = { paralegal: 4 }; refreshJobBoard(G); TAB = 'career'; render(); return out;
  });
  console.log('B9:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(', ')); if (r.idle.length) fail('degrees that open nothing: ' + r.idle);
  if (r.nurse > 1) fail('nurse starts as doctor level ' + r.nurse);
  for (const k of ['phd', 'keeps', 'course', 'record', 'old', 'evening', 'push', 'stockOk', 'apply', 'tenant', 'short']) if (!r[k]) fail(k);
  if (r.stock !== 'true,true,true,true,true,false') fail('stock ' + r.stock);
  if (r.ordinary[0] < 2 || r.ordinary[0] > 6) fail('ordinary first promotion after ' + r.ordinary[0]); if (r.ordinary[1] > 20) fail(`${r.ordinary[1]}% of ordinary workers reach the top`); if (r.keen[2] < 13 || r.keen[2] > 28) fail(`perfect play reaches the top after ${r.keen[2]} years`);
  await page.click('text=Where this leads');
  if (!(await page.textContent('#popup-root')).includes('Lawyer')) fail('the path should show lawyer');
};
