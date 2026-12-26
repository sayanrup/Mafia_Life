module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    G = newLife({}); G.person.age = 25; G.person.money = 20000;
    const n = addPerson(G, 'spouse', { age: 25, closeness: 70 });
    const acts = personActions(G, n).map(a => a.id);
    out.acts = acts;
    out.traitSet = !!n.trait && n.trust !== undefined && n.passion !== undefined;
    out.date = doPersonAction(G, n.id, 'date_dinner').ok;
    out.dateAgain = doPersonAction(G, n.id, 'date_dinner').ok;
    // grudge from arguing, then apology chip
    const sib = addPerson(G, 'sibling', { age: 27, closeness: 60 });
    doPersonAction(G, sib.id, 'argue');
    out.grudge = sib.grudge;
    out.apologyChip = personActions(G, sib).some(a => a.id === 'apologize');
    // love decay by stage: honeymoon spouse should lose ~1 + trait
    n.closeness = 60; n.together = 0; n.trait = 'adventurous'; n.trust = 70; n.passion = 50;
    const before = n.closeness;
    while (G.pendingEvent) resolvePendingEvent(G, 0);
    G.person.stats.stress = 10; G.person.stats.health = 100; ageUp(G);
    out.decay = n.closeness - before; // expect -1 (honeymoon) +0 trait
    // affair discovery
    G.person.flags.affair = true; let found = false;
    for (let i = 0; i < 30 && !found; i++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[G.pendingEvent.choices.length - 1].idx); G.person.stats.health = 100; ageUp(G); found = !G.person.flags.affair; }
    out.affairFound = found;
    out.everyone = timeWithEveryone(G, 'family').ok && !timeWithEveryone(G, 'family').ok;
    // An affair can end the marriage, so make sure there is a partner to show.
    if (!partnerOf(G)) { const q = addPerson(G, 'spouse', { age: G.person.age, closeness: 60 }); ensureLove(q); }
    TAB = 'people'; render();
    out.trustBar = document.querySelector('.content').textContent.includes('Trust');
    return out;
  });
  console.log('P5:', JSON.stringify(r));
  for (const id of ['date_coffee', 'date_dinner', 'date_weekend', 'romance', 'talk']) if (!r.acts.includes(id)) fail('missing partner action ' + id);
  if (!r.traitSet) fail('love fields');
  if (!r.date || r.dateAgain) fail('date once per year');
  if (r.grudge !== 1 || !r.apologyChip) fail('grudge');
  if (r.decay !== -1) fail('honeymoon decay should be -1, got ' + r.decay);
  if (!r.affairFound) fail('affair never discovered');
  if (!r.everyone) fail('family time once per year');
  if (!r.trustBar) fail('trust bar on people tab');
};
