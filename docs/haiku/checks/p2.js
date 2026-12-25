module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    G = newLife({});
    const seen = {};
    for (let age = 0; age < 40; age++) {
      for (const a of availableActivities(G)) seen[a.group] = (seen[a.group] || 0) + 1;
      while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx);
      ageUp(G); if (!G.person.alive) break;
    }
    const groups = Object.keys(seen);
    const ids = new Set(); let dup = false;
    for (const a of ACTIVITIES) { if (ids.has(a.id)) dup = a.id; ids.add(a.id); }
    // every new option runs without error at age 25 with money
    G = newLife({}); G.person.age = 25; G.person.money = 100000; addPerson(G, 'friend', { age: 25 });
    let ran = 0;
    for (const a of MORE_ACTIVITIES) { if (a.minAge <= 25 && (!a.maxAge || a.maxAge >= 25) && (!a.cond || a.cond(G))) { G.used = {}; G.groupUsed = {}; const res = doActivity(G, a.id); if (res.ok) ran++; } }
    G = newLife({}); G.person.age = 10; let chores = 0;
    for (const a of MORE_ACTIVITIES.filter(x => x.group === 'Chores')) { G.used = {}; G.groupUsed = {}; if (doActivity(G, a.id).ok) chores++; }
    return { groups, dup, total: ACTIVITIES.length, ran, chores };
  });
  console.log('P2:', JSON.stringify(r));
  if (r.dup) fail('duplicate activity id ' + r.dup);
  for (const g of ['Study', 'Exercise', 'Mind & Wellbeing', 'Socialise', 'Self-Care', 'Chores', 'Volunteer']) if (!r.groups.includes(g)) fail('missing group ' + g);
  if (r.ran < 25) fail('too few new adult options ran: ' + r.ran);
  if (r.chores < 4) fail('chores at 10: ' + r.chores);
};
