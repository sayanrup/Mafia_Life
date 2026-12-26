// Phase 3: economy, 75+ careers, interviews, work life and specialisms.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], unreachable: [] };
    const quiet = () => { let n = 0; while (G.pendingEvent && n++ < 20) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); G.nextPopup = null; G.banner = null; };
    out.count = CAREERS.length;
    const ids = CAREERS.map(c => c.id); if (new Set(ids).size !== ids.length) out.bad.push('duplicate career id');
    for (const id of ['retail', 'barista', 'warehouse', 'cook', 'driver', 'artist', 'musician', 'writer', 'office', 'police', 'electrician', 'teacher', 'nurse', 'accountant', 'programmer', 'engineer', 'designer', 'lawyer', 'doctor']) if (!CAREERS_BY_ID[id]) out.bad.push('lost ' + id);
    // Every career can be reached by someone who meets its needs, worked in, and promoted to the top.
    const fit = c => { G = newLife({}); const p = G.person; p.age = Math.max(c.minAge, 26); Object.assign(p.stats, { smarts: 90, creative: 90, fitness: 90, looks: 70, stress: 20 });
      p.education = { level: 'college', enrolled: null, grades: 90, degreeGrade: 90, major: c.majors ? c.majors[0] : 'business', collegeYears: 0, postgrad: c.postgrad ? [c.postgrad] : [], certs: c.cert ? [c.cert] : [], certNow: null, place: 'oldquad', program: null };
      if (c.hobby) p.hobbies.active = [c.hobby]; quiet(); };
    for (const c of CAREERS) {
      if (c.ladder.length !== 6 || c.salary.some((v, i) => i && v < c.salary[i - 1]) || c.ladder.some(t => /undefined/.test(t))) out.bad.push('ladder ' + c.id);
      if (!JOB_FIELDS[c.field] || !EMPLOYERS[c.field] || !TEMPTATIONS[c.field]) out.bad.push('field ' + c.id);
      let ok = false; for (let i = 0; i < 40 && !ok; i++) { fit(c); G.jobBoard = [{ careerId: c.id, partTime: false, employer: 'Test' }]; ok = !!(applyForJob(G, 0, 3), G.person.job); }
      if (!ok) { out.unreachable.push(c.id + ': ' + meetsJobRequirements(G, c)); continue; }
      TAB = 'career'; render();
      const d = specOf(G.person.job);
      if (d) { for (const a of d.actions) for (let k = 0; k < 6; k++) { G.used = {}; G.groupUsed = {}; const x = runAct('spec', [a[0]]); if (!x || !x.text || /undefined|NaN/.test(x.text)) out.bad.push(`${d.id}/${a[0]}`); } if (d.choose) for (const o of d.choose.options) { G.used = {}; runAct('spec_pick', [o[0]]); if (!(jobSalary(G.person.job) > 0)) out.bad.push('pay ' + o[0]); } }
      POPUP = null; while (G.person.job && G.person.job.level < 5) promote(G); if (G.person.job && G.person.job.level !== 5) out.bad.push('top ' + c.id);
    }
    // Colleagues, raises, hours, pension, quitting, retiring.
    fit(CAREERS_BY_ID.office); G.person.job = freshJob(CAREERS_BY_ID.office);
    for (const what of ['coffee', 'advice', 'truce', 'undermine', 'cover', 'friend']) for (let i = 0; i < 3; i++) { G.used = {}; const x = ACTS.team(G, i, what); if (!x || !x.text) out.bad.push('team ' + what); }
    out.friend = G.people.some(n => n.role === 'friend');
    for (const how of ['results', 'market', 'loyalty']) { G.used = {}; const x = ACTS.raise_ask(G, how); if (!POPUPS[x.popup](G, ...x.args)) out.bad.push('raise'); }
    G.person.job.pension = 8; const pot = G.person.pensionPot; G.person.age = 60; G.person.workYears = 30; yearWork(G); out.pension = G.person.pensionPot > pot;
    G.person.job = G.person.job || freshJob(CAREERS_BY_ID.office); ACTS.retire(G); out.retired = G.person.retired && G.person.pension > 0;
    // Hard times make it harder.
    fit(CAREERS_BY_ID.office); G.economy.score = 80; const boom = hireChance(G, CAREERS_BY_ID.office, false, 2); G.economy.score = 26; out.gap = boom - hireChance(G, CAREERS_BY_ID.office, false, 2);
    // Someone with nothing can always find something.
    out.always = 0; for (let i = 0; i < 100; i++) { G = newLife({}); G.person.age = 18; G.person.crime.record = 2; G.person.stats.smarts = 15; G.person.stats.fitness = 15; G.person.stats.creative = 15; G.person.stats.looks = 20; refreshJobBoard(G); if (G.jobBoard.some(x => !meetsJobRequirements(G, CAREERS_BY_ID[x.careerId]))) out.always++; }
    // An old three-level job still works.
    const old = newLife({}); old.person.age = 40; old.person.job = { careerId: 'nurse', level: 1, years: 6, levelYears: 2, performance: 60, raise: 1 }; delete old.person.workHistory; migrate(old); out.old = old.person.job.level === 2 && old.person.job.team.length === 3 && jobSalary(old.person.job) > 0;
    // Ordinary working lives.
    const pay = []; let work = 0; const N = 150;
    for (let i = 0; i < N; i++) { G = newLife({}); while (G.person.age < 40) { quiet(); G.person.stats.health = 90; G.person.alive = true; G.person.prison = null; if (Math.random() < 0.4) doActivity(G, 'study'); if (!G.person.job) for (let k = 0; k < G.jobBoard.length; k++) if (!applyBlocker(G, k)) { applyForJob(G, k); break; } if (G.person.job && Math.random() < 0.3) runAct('work', ['hard']); ageUp(G); } if (G.person.job) { work++; pay.push(jobSalary(G.person.job)); } }
    pay.sort((a, b) => a - b); out.work = Math.round(work / N * 100); out.pay = pay[Math.floor(pay.length / 2)];
    fit(CAREERS_BY_ID.lawyer); G.person.job = freshJob(CAREERS_BY_ID.lawyer); G.person.money = 5000; refreshJobBoard(G); POPUP = null; TAB = 'career'; render();
    return out;
  });
  console.log('B3:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 10).join(', '));
  if (r.unreachable.length) fail('unreachable: ' + r.unreachable.slice(0, 6).join('; '));
  if (r.count < 70) fail('expected 70+ careers');
  for (const k of ['friend', 'pension', 'retired', 'old']) if (!r[k]) fail(k);
  if (r.gap < 10) fail('a recession should cost at least 10 points');
  if (r.always < 100) fail('always one job for anyone: ' + r.always);
  if (r.work < 60) fail('employment at 40: ' + r.work);
  if (r.pay < 32000 || r.pay > 95000) fail('median pay at 40: ' + r.pay);
  // Through real clicks: a move at work, then an interview.
  await page.click('.opt:has-text("Take a big case")');
  await page.click('#popup-root .close');
  await page.evaluate(() => { G.used = {}; G.applied = 0; G.jobBoard = [{ careerId: 'office', partTime: false, employer: 'Pell Associates' }]; CAREER_TAB = 'full'; render(); });
  await page.click('.opt:has-text("Pell Associates")');
  for (let i = 0; i < 3; i++) await page.click('#popup-root .opt >> nth=0');
  if (!/got the job|went with somebody else/.test(await page.textContent('#popup-root'))) fail('interview should end in an answer');
};
