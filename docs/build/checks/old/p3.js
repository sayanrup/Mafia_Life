module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    G = newLife({}); G.person.age = 20; G.person.money = 50000; G.person.stats.crime = 0;
    // force a failed crime -> court
    let tries = 0, opened = false;
    while (tries++ < 40 && !opened) { G.used = {}; G.groupUsed = {}; doActivity(G, 'burglary'); opened = !!(G.pendingEvent && G.pendingEvent.id === 'court_case'); }
    out.courtOpened = opened;
    out.choices = G.pendingEvent ? G.pendingEvent.choices.map(c => c.label) : [];
    // hire lawyer -> court shows again
    const hireIdx = G.pendingEvent.choices.find(c => c.label.startsWith('Hire a criminal')).idx;
    resolvePendingEvent(G, hireIdx);
    out.reshown = G.pendingEvent && G.pendingEvent.id === 'court_case' && G.person.law.lawyer === 'criminal';
    resolvePendingEvent(G, 1); // plea
    out.afterPlea = { record: G.person.crime.record, offenses: G.person.law.offenses.length, probation: G.person.law.probation, prison: !!G.person.prison, case: G.person.law.case };
    // fugitive arrest on age up
    G = newLife({}); G.person.age = 25; G.person.law.heat = 95;
    while (G.pendingEvent) resolvePendingEvent(G, 0);
    ageUp(G);
    out.fugitive = G.pendingEvent && G.pendingEvent.id;
    // tier 3 via mafia arrest helper
    G = newLife({}); G.person.age = 30; G.person.crime.career = true;
    G.person.mob.dirty = 5000; mobArrest(G);
    out.mafia = { pending: G.pendingEvent && G.pendingEvent.id, tier: G.person.law.case && G.person.law.case.tier, dirty: G.person.mob.dirty };
    const yearsAsked = G.person.law.case.years;
    resolvePendingEvent(G, 1);
    out.mafiaPlea = { prison: G.person.prison && G.person.prison.yearsLeft, asked: yearsAsked };
    // law tab and lie low
    TAB = 'law'; render();
    out.lawTab = !!document.querySelector('.content h2') && document.querySelector('.content').textContent.includes('Criminal record');
    out.lieLow = lieLow(G).ok && !lieLow(G).ok;
    return out;
  });
  console.log('P3:', JSON.stringify(r));
  if (!r.courtOpened) fail('court did not open after a failed crime');
  if (!r.reshown) fail('hiring a lawyer did not re-show court');
  if (r.afterPlea.offenses !== 1 || r.afterPlea.record !== 1 || r.afterPlea.case) fail('plea did not record the offense');
  if (r.fugitive !== 'court_case') fail('fugitive was not arrested');
  if (r.mafia.pending !== 'court_case' || r.mafia.tier !== 3 || r.mafia.dirty > 1000) fail('mafia arrest did not go to court');
  if (!r.mafiaPlea.prison) fail('tier 3 plea did not send to prison');
  if (!r.lawTab) fail('law tab');
  if (!r.lieLow) fail('lie low once per year');

  await page.evaluate(() => { resolvePendingEvent(G, 0); G.banner = null; TAB = 'law'; render(); });
};
