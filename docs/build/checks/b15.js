// Workplace: bosses, first weeks, 80 situations, leave, service pensions, after work, old colleagues.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const who = (id, age, x) => { G = newLife({ first: 'Ada', last: 'Fox' }); const p = G.person; p.age = age || 35; p.money = 90000; p.stats.stress = 30; p.job = freshJob(CAREERS_BY_ID[id || 'teacher'], x); G.people = []; G.pendingEvent = null; G.eventQueue = []; G.used = {}; G.nextPopup = null; ensurePlace(G); };
    const y = () => { G.used = {}; SYSTEMS.find(z => z.id === 'workplace').year(G); };
    // Every situation has a text for each way it can go, and never breaks the numbers.
    const fields = {}; WORK_STORIES.forEach((x, i) => { fields[x.field] = (fields[x.field] || 0) + 1; for (const c of x.choices) { if (!c[3] || (c[1] && !c[5])) out.bad.push('line ' + x.title); if (c[1] && !(c[1] in newLife({}).person.stats)) out.bad.push('stat ' + c[1]); } for (let k = 0; k < x.choices.length; k++) for (const v of [2, 98]) { who(CAREERS.find(c => c.field === x.field).id); for (const q of Object.keys(G.person.stats)) G.person.stats[q] = v; setPendingEvent(G, 'work_' + i); seen(G.pendingEvent); const z = resolvePendingEvent(G, k); seen(z); if (!isFinite(G.person.money) || !isFinite(G.person.job ? G.person.job.progress : 0)) out.bad.push('numbers ' + x.title); G.pendingEvent = null; } });
    out.fields = Object.keys(JOB_FIELDS).every(f => fields[f] >= 5);
    // They come up, in the right field, without repeating at once.
    who('nurse'); let told = 0; const seenIds = []; for (let i = 0; i < 160; i++) { G.eventQueue = []; y(); if (!G.person.job) { who('nurse'); } const e = G.eventQueue.find(q => /^work_/.test(q)); if (e) { told++; if (WORK_STORIES[+e.slice(5)].field !== 'health') out.bad.push('field'); if (seenIds.slice(-3).includes(e)) out.bad.push('repeat'); seenIds.push(e); } } out.told = told;
    // Bosses: every nature, every conversation; they change over the years.
    for (const n of Object.keys(CHIEFS)) for (const w of ['ask', 'credit', 'truth', 'above']) { who(); G.person.job.chief.nature = n; seen(POPUPS.chief(G)); const x = ACTS.chief_do(G, w); if (!x || ACTS.chief_do(G, w)) out.bad.push('chief ' + w); seen(x); }
    let changes = 0; who('lecturer'); for (let i = 0; i < 100; i++) { const a = G.person.job.chief; y(); G.eventQueue = []; if (G.person.job.chief !== a) changes++; } out.changes = changes;
    // The first week comes once, and is remembered.
    who(); startJob(G, CAREERS_BY_ID.lawyer, { employer: 'X' }); out.week = G.nextPopup && G.nextPopup.id === 'first_week'; seen(POPUPS.first_week(G)); ACTS.first_week_do(G, 'friend'); out.once = ACTS.first_week_do(G, 'bold') === null && POPUPS.first_week(G) === null;
    // Leave: half pay for a year, no progress, and it does what it is for.
    who('teacher', 30); const full = jobSalary(G.person.job); out.noBaby = ACTS.leave_take(G, 'baby') === null; const n = addPerson(G, 'child', { age: 1, last: 'Fox' }); ensureKid(G, n); const up = n.kid.up; ACTS.leave_take(G, 'baby'); out.half = Math.abs(jobSalary(G.person.job) - full / 2) <= 1; const pr = G.person.job.progress; const lv = G.person.job.level; yearWork(G); out.noProgress = G.person.job.progress === pr && G.person.job.level === lv; y(); out.leave = G.person.job.leave === null && n.kid.up > up;
    who(); G.person.job.burnout = 90; G.person.stats.stress = 80; ACTS.leave_take(G, 'rest'); y(); out.rest = G.person.job.burnout === 0 && G.person.stats.stress < 65;
    // Service jobs end with a pension for life; then stop, or start again.
    who('soldier', 55); G.person.careerYears = { soldier: 25 }; const pay = jobSalary(G.person.job); y(); out.service = !G.person.job && G.person.servicePension > pay * 0.4 && G.eventQueue[0] === 'place_last'; setPendingEvent(G, 'place_last'); seen(G.pendingEvent); seen(resolvePendingEvent(G, 1)); out.again = !!G.person.job; G.pendingEvent = null; yearMoney(G); out.flow = yearlyFlows(G).some(q => q[0] === 'Service pension');
    // After retiring.
    who('teacher', 66); G.person.lastPay = 100000; ACTS.retire(G); seen(POPUPS.after_work(G)); for (const w of ['advise', 'teach', 'shed']) { const x = ACTS.after_do(G, w); if (!x || ACTS.after_do(G, w)) out.bad.push('after ' + w); seen(x); } const pen = G.person.pension; ACTS.after_do(G, 'back'); out.back = !G.person.retired && G.person.servicePension === pen && G.jobBoard.length > 0;
    // Good colleagues stay; they ring.
    who(); G.person.job.team.forEach(t => { t.bond = 80; }); endJob(G, 'resigned'); out.friends = G.people.filter(q => q.role === 'friend').length === 1 && G.person.contacts.length === 2; G.person.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { if (!G.person.job) { G.person.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); } setPendingEvent(G, 'place_call'); seen(G.pendingEvent); seen(resolvePendingEvent(G, k)); G.pendingEvent = null; }
    // Half days, old saves, the screen.
    who(); G.person.job.hours = 'half'; out.halfDays = jobSalary(G.person.job) < full * 0.55;
    const o = newLife({}); o.person.job = freshJob(CAREERS_BY_ID.nurse); delete o.person.job.chief; delete o.person.contacts; migrate(o); out.old = !!o.person.job.chief && o.person.contacts.length === 0;
    who('nurse'); TAB = 'career'; POPUP = null; render(); seen(document.querySelector('.content').innerText); return out;
  });
  console.log('B15:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  for (const k of ['fields', 'week', 'once', 'noBaby', 'half', 'noProgress', 'leave', 'rest', 'service', 'again', 'flow', 'back', 'friends', 'halfDays', 'old']) if (!r[k]) fail(k);
  if (r.told < 35 || r.told > 85) fail('situations in 160 years: ' + r.told); if (r.changes < 5 || r.changes > 28) fail('boss changes ' + r.changes);
  await page.click('.person:has-text("Your boss")'); await page.click('#popup-root .opt:has-text("Ask how they got here")'); await page.click('#popup-root .close'); await page.keyboard.press('Escape'); await page.click('button:has-text("Take a year")'); if (!(await page.textContent('#popup-root')).includes('Half pay')) fail('leave popup');
};
