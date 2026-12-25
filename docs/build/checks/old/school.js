module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    const skip = () => { let n = 0; while (G.pendingEvent && n++ < 20) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); };
    // Smarts: every Study action must raise Smarts, for every IQ, until 100.
    out.stuck = 0;
    for (let i = 0; i < 300; i++) {
      G = newLife({}); G.person.age = 12; G.person.stats.smarts = rand(20, 99);
      const b = G.person.stats.smarts; doActivity(G, 'study'); if (G.person.stats.smarts <= b) out.stuck++;
    }
    const grow = iq => { let t = 0; for (let i = 0; i < 60; i++) { G = newLife({}); G.person.iq = iq; G.person.stats.smarts = 30; for (let y = 0; y < 8; y++) { G.used = {}; G.groupUsed = {}; doActivity(G, 'study'); G.person.age = 12; } t += G.person.stats.smarts; } return t / 60; };
    out.slow = grow(75); out.fast = grow(135);
    // School choice at 5, then the tab.
    G = newLife({}); G.familyWealth = 500000;
    while (G.person.age < 5 && G.person.alive) { G.person.stats.health = 100; skip(); ageUp(G); }
    out.choice = G.pendingEvent && G.pendingEvent.id; out.options = G.pendingEvent ? G.pendingEvent.choices.length : 0;
    skip();
    while (G.person.age < 12) { G.person.stats.health = 100; ageUp(G); skip(); }
    const g0 = G.person.education.grades = 40;
    const h = doSchoolAction(G, 'extra_help'); out.help = h.ok && G.person.education.grades > g0; out.text = h.text;
    out.club = toggleClub(G, 'sports').ok && toggleClub(G, 'chess').ok && !toggleClub(G, 'drama').ok;
    out.focus = setFocus(G, 'math').ok;
    doSchoolAction(G, 'homework'); doSchoolAction(G, 'speak_up'); out.capped = !doSchoolAction(G, 'clown').ok;
    TAB = 'school'; render();
    const t = document.querySelector('.content').textContent;
    out.tab = ['Academic record', 'Middle school', 'Subjects', 'Clubs', 'Report cards'].every(x => t.includes(x));
    out.nav = navTabs().some(x => x.id === 'school');
    G.person.age = 30; G.person.education = { level: 'highschool', enrolled: null, grades: 50, major: null, collegeYears: 0, postgrad: [], certs: [], certNow: null }; render();
    out.adult = document.querySelector('.content').textContent.includes('Apply to college');
    TAB = 'life'; return out;
  });
  console.log('SCHOOL:', JSON.stringify(r));
  if (r.stuck) fail(`Study did not raise Smarts in ${r.stuck}/300 lives`);
  if (r.fast <= r.slow) fail('high IQ should learn faster');
  if (r.choice !== 'choose_school' || r.options < 2) fail('school choice at 5');
  for (const k of ['help', 'club', 'focus', 'capped', 'tab', 'nav', 'adult']) if (!r[k]) fail('school: ' + k);
  if (!/\(.*Smarts \+\d/.test(r.text)) fail('action result should show Smarts gain: ' + r.text);
};
