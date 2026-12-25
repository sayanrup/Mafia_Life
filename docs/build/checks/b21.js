// Ordinary life events from 18 to 100, and what happens to everybody.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const list = EVENTS.filter(e => /^v_/.test(e.id)); out.count = list.length; out.world = WORLD_EVENTS.length;
    const ids = EVENTS.map(e => e.id); out.twins = ids.filter((x, i) => ids.indexOf(x) !== i);
    const setup = a => { G = newLife({}); const p = G.person; p.age = a; p.money = 5000; p.bank.savings = 9000; p.housing = 'renting'; p.licences = ['car']; p.stats.karma = 80; p.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); for (const [q, g] of [['friend', 40], ['child', 5], ['child', 30], ['grandchild', 8], ['spouse', 40]]) { const n = addPerson(G, q, { age: g, closeness: 60 }); if (q === 'child') ensureKid(G, n); if (q === 'spouse') ensureLove(n); } G.pendingEvent = null; };
    for (const e of list.concat(WORLD_EVENTS.map(x => EVENTS_BY_ID['world_' + x[0]]))) for (let i = 0; i < e.choices.length; i++) for (let k = 0; k < 12; k++) { setup(clamp(40, e.minAge, e.maxAge)); if (e.cond && !e.cond(G)) { out.bad.push('cond ' + e.id); break; } setPendingEvent(G, e.id); seen(G.pendingEvent); const x = resolvePendingEvent(G, i); if (!x || !x.text) out.bad.push('silent ' + e.id); seen(x); if (!isFinite(G.person.money) || !isFinite(G.person.bank.savings)) out.bad.push('money ' + e.id); G.pendingEvent = null; }
    // How a whole adult life feels: enough happens, not the same thing twice in a row.
    const per = {}; let years = 0; let ev = 0; let rep = 0; let seenIds = 0; let world = 0; for (let i = 0; i < 60; i++) { G = newLife({}); let last = ''; const mine = new Set(); while (G.person.alive) { let g = 0; while (G.pendingEvent && g++ < 12) { const id = G.pendingEvent.id; if (G.person.age >= 18) { ev++; mine.add(id); const d = Math.floor(G.person.age / 10) * 10; per[d] = (per[d] || 0) + 1; if (id === last) rep++; last = id; if (/^world_/.test(id)) world++; } resolvePendingEvent(G, pick(G.pendingEvent.choices).idx); } G.nextPopup = null; if (G.person.age >= 18) years++; ageUp(G); } seenIds += mine.size; }
    out.perYear = Math.round(ev / years * 100) / 100; out.repeat = Math.round(rep / ev * 1000) / 10; out.kinds = Math.round(seenIds / 60); out.worldALife = Math.round(world / 6) / 10; out.per = per;
    const o = newLife({}); delete o.world; migrate(o); out.old = !!o.world.next; return out;
  });
  console.log('B21:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  if (r.twins.length) fail('two events share a name: ' + r.twins.slice(0, 5)); if (r.count < 40 || r.world !== 8) fail(`events ${r.count}, ${r.world}`);
  if (r.perYear < 0.5 || r.perYear > 2) fail('events a year ' + r.perYear); if (r.repeat > 4) fail('the same event twice running, ' + r.repeat + '%'); if (r.kinds < 28) fail('different events in a life ' + r.kinds); if (r.worldALife < 2 || r.worldALife > 8) fail('world events a life ' + r.worldALife); if (!r.old) fail('old saves');
};
