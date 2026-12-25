module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    G = newLife({}); for (let i = 0; i < 16; i++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[G.pendingEvent.choices.length - 1].idx); G.person.stats.health = 100; G.person.prison = null; ageUp(G); }
    out.goalEvent = (G.pendingEvent && G.pendingEvent.id === 'pick_goal') || G.eventQueue.includes('pick_goal');
    while (G.pendingEvent && G.pendingEvent.id !== 'pick_goal') resolvePendingEvent(G, G.pendingEvent.choices[0].idx);
    if (G.pendingEvent) resolvePendingEvent(G, 1); // family goal
    out.goal = G.person.goal && G.person.goal.id;
    // reach goal: 3 children
    for (let i = 0; i < 3; i++) addPerson(G, 'child', { age: 1, last: G.person.last });
    G.person.stats.health = 100; ageUp(G);
    out.goalDone = G.person.goal.done;
    // legacy actions at 60
    G.person.age = 60; G.person.money = 100000; G.used = {}; G.groupUsed = {};
    out.memoir = doActivity(G, 'memoir').ok;
    out.capOne = !doActivity(G, 'mentor').ok;
    // will: primary heir gets 60%
    const kids = heirsOf(G);
    setWill(G, kids[1].id);
    G.person.money = 100000; G.person.debt = 0;
    killPlayer(G, 'old age');
    out.score = legacyScore(G);
    TAB = 'life'; render();
    out.deathSummary = document.body.textContent.includes('Legacy score'); out.alive = G.person.alive; out.pend = G.pendingEvent && G.pendingEvent.id; out.prison = !!G.person.prison;
    const totalBefore = G.legacyTotal;
    const ns = continueAsHeir(G, kids[1].id);
    out.primaryShare = ns.person.money; // 0.8 * estate * 0.6
    out.dynasty = ns.legacyTotal - totalBefore === out.score;
    G = ns; TAB = 'settings'; render();
    out.moreTab = document.querySelector('.content').textContent.includes('Dynasty total');
    TAB = 'life'; G.person.age = Math.max(G.person.age, 10); render();
    out.thisYear = !!document.querySelector('.this-year');
    return out;
  });
  console.log('P7:', JSON.stringify(r));
  if (!r.goalEvent) fail('goal event at 16');
  if (r.goal !== 'family' || !r.goalDone) fail('life goal');
  if (!r.memoir || !r.capOne) fail('legacy actions');
  if (!r.deathSummary) fail('legacy summary on death screen');
  if (!r.dynasty) fail('dynasty total');
  if (!r.moreTab) fail('legacy card on More tab');
  if (!r.thisYear) fail('this year panel');
};
