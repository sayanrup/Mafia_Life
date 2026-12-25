module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    G = newLife({}); G.person.age = 20; G.person.money = 50000;
    out.start1 = startHobby(G, 'painting').ok; out.start2 = startHobby(G, 'chess').ok; out.start3 = startHobby(G, 'guitar').ok;
    const c0 = G.person.stats.creative;
    while (G.pendingEvent) resolvePendingEvent(G, 0);
    G.person.stats.health = 100; ageUp(G);
    out.level = G.person.hobbies.levels.painting; out.creativeUp = G.person.stats.creative >= c0;
    out.paid = G.person.money < 50000;
    // hobby-locked job
    G.person.stats.creative = 60;
    out.artistOk = meetsJobRequirements(G, CAREERS_BY_ID.artist);
    out.musicianBlocked = typeof jobBlockers === 'function' ? jobBlockers(G, CAREERS_BY_ID.musician).join('. ') : meetsJobRequirements(G, CAREERS_BY_ID.musician);
    // conditions
    G.person.medical.conditions.push({ id: 'cancer', known: false, treated: false });
    out.checkup = fullCheckup(G).text;
    setInsurance(G, 'premium');
    out.cost = treatmentCost(G, CONDITIONS_BY_ID.cancer);
    G.person.medical.conditions.push({ id: 'hypertension', known: true, treated: false });
    out.manage = treatCondition(G, 'hypertension').ok && G.person.medical.conditions.find(c => c.id === 'hypertension').treated;
    TAB = 'lifestyle'; render();
    out.tab = document.querySelector('.content').textContent.includes('Health insurance');
    return out;
  });
  console.log('P4:', JSON.stringify(r));
  if (!r.start1 || !r.start2 || r.start3) fail('hobby slots');
  if (r.level !== 2 || !r.paid) fail('hobby year effects');
  if (r.artistOk !== null) fail('artist should be allowed with painting: ' + r.artistOk);
  if (!r.musicianBlocked || !r.musicianBlocked.toLowerCase().includes('guitar')) fail('musician should need guitar');
  if (!r.checkup.includes('Cancer')) fail('checkup did not find cancer');
  if (r.cost !== 3000) fail('premium insurance should make cancer treatment $3,000, got ' + r.cost);
  if (!r.manage) fail('manage condition');
  if (!r.tab) fail('lifestyle tab');
};
