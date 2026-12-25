// Smoke test for Second Chance. Usage: node smoke.js <baseUrl> <oldSaveFixture.json> [extra-checks.js]
// 1) Real UI walk-through  2) every tab renders  3) 40 random full lives
// 4) an old save loads and plays  5) optional phase-specific checks
const { chromium } = require('playwright');
const fs = require('fs');
const [base, fixturePath, extraPath] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  const fail = msg => { console.log('FAIL: ' + msg); process.exitCode = 1; };

  await page.goto(base + '/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 1) Real UI
  await page.click('text=Start a random life');
  for (let i = 0; i < 20; i++) {
    if (await page.$('#modal-root')) { await page.click('#modal-root .choices button >> nth=0'); continue; }
    await page.click('.age-btn');
  }
  if (await page.$('#modal-root')) await page.click('#modal-root .choices button >> nth=0');
  // 2) Every tab through the nav bar
  const tabs = await page.$$eval('.bottom-nav .nav-btn', bs => bs.map(b => b.textContent.trim()));
  for (const t of tabs) {
    if (t === 'Crime') continue;
    await page.click(`.bottom-nav .nav-btn:text-is("${t}")`);
    const html = await page.innerHTML('.content');
    if (html.trim().length < 20) fail(`tab ${t} rendered empty`);
  }
  console.log('Tabs:', tabs.join(', '));

  // 3) Random lives
  const stats = await page.evaluate(() => {
    const out = { deaths: [], events: {}, jailed: 0, actions: 0 };
    for (let life = 0; life < 40; life++) {
      G = newLife({});
      let guard = 0;
      while (G.person.alive && guard++ < 400) {
        for (const a of availableActivities(G)) if (Math.random() < 0.4) { if (doActivity(G, a.id).ok) out.actions++; }
        for (const n of G.people.filter(x => x.alive)) {
          const acts = personActions(G, n);
          if (acts.length && Math.random() < 0.3) doPersonAction(G, n.id, acts[Math.floor(Math.random() * acts.length)].id);
        }
        if (!G.person.job && G.jobBoard.length && Math.random() < 0.6) applyForJob(G, Math.floor(Math.random() * G.jobBoard.length));
        if (G.person.age >= 18 && G.person.education.level === 'highschool' && !G.person.education.enrolled && Math.random() < 0.1) careerAction(G, 'college');
        // Later-phase systems (each call is skipped if that phase is not built yet).
        const r = Math.random;
        if (typeof lieLow === 'function' && r() < 0.1) lieLow(G);
        if (typeof startHobby === 'function' && r() < 0.3) startHobby(G, HOBBIES[Math.floor(r() * HOBBIES.length)].id);
        if (typeof dropHobby === 'function' && r() < 0.05 && G.person.hobbies.active.length) dropHobby(G, G.person.hobbies.active[0]);
        if (typeof fullCheckup === 'function' && r() < 0.2) fullCheckup(G);
        if (typeof treatCondition === 'function' && G.person.medical) for (const c of G.person.medical.conditions) if (r() < 0.5) treatCondition(G, c.id);
        if (typeof setInsurance === 'function' && G.person.age >= 18 && r() < 0.05) setInsurance(G, ['none', 'basic', 'standard', 'premium'][Math.floor(r() * 4)]);
        if (typeof timeWithEveryone === 'function' && r() < 0.2) timeWithEveryone(G, r() < 0.5 ? 'family' : 'friends');
        if (typeof deposit === 'function' && r() < 0.2) deposit(G, 0.5);
        if (typeof withdrawAll === 'function' && r() < 0.05) withdrawAll(G);
        if (typeof takeLoan === 'function' && G.person.age >= 18 && r() < 0.05) takeLoan(G, 5000);
        if (typeof buyHome === 'function' && G.person.age >= 18 && G.homeMarket && G.homeMarket.length && r() < 0.1) buyHome(G, G.homeMarket[0].id);
        if (typeof sellHome === 'function' && G.person.homes && G.person.homes.length && r() < 0.03) sellHome(G, G.person.homes[0].id);
        if (typeof toggleRent === 'function' && G.person.homes && G.person.homes.length > 1 && r() < 0.1) toggleRent(G, G.person.homes[1].id);
        if (typeof setWill === 'function' && r() < 0.05) { const kids = heirsOf(G); if (kids.length) setWill(G, kids[0].id); }
        if (typeof doSchoolAction === 'function') {
          for (const a of availableSchoolActions(G)) if (r() < 0.4 && doSchoolAction(G, a.id).ok) out.actions++;
          if (r() < 0.3) toggleClub(G, SCHOOL_CLUBS[Math.floor(r() * SCHOOL_CLUBS.length)].id);
          if (r() < 0.3) setFocus(G, SCHOOL_SUBJECTS[Math.floor(r() * SCHOOL_SUBJECTS.length)].id);
        }
        if (typeof window.PHASE_RANDOM_ACTIONS === 'function') window.PHASE_RANDOM_ACTIONS(G);
        let g2 = 0;
        while (G.pendingEvent && g2++ < 10) {
          out.events[G.pendingEvent.id] = (out.events[G.pendingEvent.id] || 0) + 1;
          const c = G.pendingEvent.choices; resolvePendingEvent(G, c[Math.floor(Math.random() * c.length)].idx);
        }
        if (G.person.prison) out.jailed++;
        ageUp(G);
        if (guard % 7 === 0) { for (const t of navTabs()) { if (t.id !== 'crime') { TAB = t.id; render(); } } TAB = 'life'; }
      }
      render();
      out.deaths.push(G.person.age);
      const heirs = heirsOf(G);
      if (heirs.length) { G = continueAsHeir(G, heirs[0].id); for (let k = 0; k < 5 && G.person.alive; k++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); ageUp(G); } render(); }
    }
    out.deaths.sort((a, b) => a - b);
    return out;
  });
  const d = stats.deaths;
  console.log(`Random lives: median death ${d[Math.floor(d.length / 2)]}, min ${d[0]}, max ${d[d.length - 1]}, events seen ${Object.keys(stats.events).length}, actions done ${stats.actions}, prison-years ${stats.jailed}`);

  // 4) Old save loads and plays
  if (fixturePath) {
    const save = fs.readFileSync(fixturePath, 'utf8');
    await page.evaluate(sv => { localStorage.clear(); localStorage.setItem(SAVE_KEY, sv); G = null; render(); }, save);
    await page.click('text=Continue');
    const ok = await page.evaluate(() => {
      for (let i = 0; i < 5 && G.person.alive; i++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); ageUp(G); }
      for (const t of navTabs()) { if (t.id !== 'crime') { TAB = t.id; render(); } }
      TAB = 'life'; render();
      return G.person.first;
    });
    console.log('Old save loaded and played:', ok);
  }

  // 5) Phase-specific checks
  if (extraPath) {
    const extra = require(require('path').resolve(extraPath));
    await extra(page, fail);
  }

  console.log('Console errors:', errors.length, errors.slice(0, 8));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
