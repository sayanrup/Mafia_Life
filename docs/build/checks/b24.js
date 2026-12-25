// The crown: born to it, marrying in, duties, succession, leaving, losing it, heirs.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const sys = SYSTEMS.find(z => z.id === 'royal');
    const born = (age, ahead) => { G = newLife({ background: 'royal', first: 'Tara', last: 'Reed' }); G.level = 'normal'; const p = G.person; p.traits = []; p.age = age; setBornRoyal(G, ahead || 3); for (const k of ['smarts', 'looks', 'karma', 'creative', 'fitness', 'happiness']) p.stats[k] = 55; G.used = {}; G.pendingEvent = null; G.eventQueue = []; };
    let n = 0; for (let i = 0; i < 3000; i++) { G = newLife({}); if (G.person.royal) n++; } out.rare = n;
    born(20); out.name = G.crown.name === 'Reed' && G.person.last === 'Reed'; out.label = royalTitle(G); out.pay = [royalPay(G)];
    // Three duties a year, each once, some only on the throne.
    born(30, 2); let t = 0; for (const k of Object.keys(DUTIES)) { if (seen(ACTS.duty(G, k))) t++; if (ACTS.duty(G, k)) out.bad.push('twice ' + k); } out.duties = t; G.used = {}; out.throneOnly = ACTS.duty(G, 'speech') === null; crownMe(G); out.pay.push(royalPay(G)); for (const k of Object.keys(DUTIES)) for (let i = 0; i < 8; i++) { G.used = {}; if (!seen(ACTS.duty(G, k))) out.bad.push('duty ' + k); } for (const k of Object.keys(SECRETS)) for (let i = 0; i < 8; i++) { G.used = {}; seen(ACTS.royal_secret(G, k)); if (ACTS.royal_secret(G, k)) out.bad.push('secret twice'); }
    TAB = 'crown'; seen(renderCrown()); seen(POPUPS.royal_leave(G));
    // Your parent dies and you are next; a child has to wait for the abbey.
    born(30, 1); const par = G.people.find(x => x.id === G.crown.monarch.parent); out.linked = !!par; par.alive = false; sys.year(G); out.crowned = reigning(G) && G.eventQueue.includes('r_crown');
    born(9, 1); G.people.find(x => x.id === G.crown.monarch.parent).alive = false; sys.year(G); out.child = reigning(G) && !G.eventQueue.includes('r_crown') && ACTS.duty(G, 'speech') === null; G.person.age = 18; sys.year(G); out.grown = G.eventQueue.includes('r_crown');
    for (const e of ROYAL_EVENTS) for (let i = 0; i < e.choices.length; i++) { born(Math.max(18, e.minAge), 2); if (e.id === 'r_crown') crownMe(G); setPendingEvent(G, e.id); seen(G.pendingEvent); const x = resolvePendingEvent(G, i); if (!x || !x.text) out.bad.push('silent ' + e.id); seen(x); G.pendingEvent = null; }
    // Meeting one: only when single, always the right age, and the wedding makes you one.
    let met = 0; for (let i = 0; i < 800; i++) { G = newLife({ background: 'middle' }); G.level = 'normal'; G.person.traits = []; G.person.age = 26; G.person.stats.looks = 90; G.person.stats.karma = 60; G.people = []; if (!ROYAL_MEET.cond(G)) out.bad.push('meet cond'); setPendingEvent(G, 'r_meet'); seen(resolvePendingEvent(G, 0)); const w = partnerOf(G); if (w) { met++; if (w.age < 18) out.bad.push('age'); if (ROYAL_MEET.cond(G)) out.bad.push('already with somebody'); w.role = 'spouse'; sys.year(G); if (!isRoyal(G) || royalOf(G).how !== 'wed') out.bad.push('wedding'); if (i % 2) { w.role = 'ex'; sys.year(G); if (isRoyal(G)) out.bad.push('divorce'); } else { for (let y = 0; y < 30; y++) { G.eventQueue = []; sys.year(G); } if (reigning(G)) out.bad.push('married people do not reign'); } } } out.met = Math.round(met / 8); G = newLife({}); G.person.age = 16; G.person.stats.looks = 99; out.minor = ROYAL_MEET.minAge >= 18;
    // Whole reigns: careful ones last, careless ones do not.
    const reign = work => { let lost = 0; for (let i = 0; i < 80; i++) { born(30, 1); crownMe(G); for (let y = 0; y < 40 && !G.crown.republic; y++) { G.used = {}; G.eventQueue = []; if (work) for (const k of ['walk', 'sick', 'speech']) ACTS.duty(G, k); else { ACTS.duty(G, 'sign'); ACTS.royal_secret(G, 'paper'); G.person.law.heat = 70; } G.person.age++; sys.year(G); } if (G.crown.republic) lost++; } return Math.round(lost / 0.8); }; out.lost = [reign(true), reign(false)];
    let throne = 0; for (let i = 0; i < 200; i++) { born(18, 3); for (let a = 18; a < 75; a++) { G.person.age = a; G.eventQueue = []; sys.year(G); if (reigning(G)) { throne++; break; } } } out.throne = Math.round(throne / 2);
    // Leaving, prison, heirs, friends.
    born(30, 2); seen(ACTS.royal_go(G)); out.left = !isRoyal(G) && royalPay(G) === 0; seen(renderCrown()); born(30, 1); crownMe(G); sendToPrison(G, 4, 'robbery'); sys.year(G); out.fell = !isRoyal(G) && !G.crown.monarch.you;
    born(60, 1); crownMe(G); const k = addPerson(G, 'child', { age: 30, last: 'Reed' }); let h = continueAsHeir(G, k.id); G = h; out.heir = reigning(h) && h.crown.name === 'Reed'; born(60, 1); crownMe(G); const f = addPerson(G, 'friend', { age: 30, last: 'Other' }); h = continueAsHeir(G, f.id); if (h) out.friend = !h.person.royal && !h.crown.monarch.you; else out.friend = true;
    const o = newLife({}); delete o.crown; delete o.person.royal; migrate(o); out.old = !!o.crown.name && o.person.royal === null;
    born(30, 1); crownMe(G); G.person.education.enrolled = null; G.pendingEvent = null; POPUP = null; SETTINGS.sheet = 'tall'; TAB = 'crown'; render(); return out;
  });
  console.log('B24:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  if (r.rare < 8 || r.rare > 60) fail('born royal, of 3000: ' + r.rare); if (r.duties !== 3) fail('duties ' + r.duties); if (r.pay[1] <= r.pay[0]) fail('pay ' + r.pay);
  for (const k of ['name', 'throneOnly', 'linked', 'crowned', 'child', 'grown', 'minor', 'left', 'fell', 'heir', 'friend', 'old']) if (!r[k]) fail(k);
  if (r.met < 30 || r.met > 80) fail('met ' + r.met); if (r.lost[0] > 12 || r.lost[1] < 45) fail('crowns lost ' + r.lost); if (r.throne < 15 || r.throne > 75) fail('third in line who reign ' + r.throne);
  await page.click('.opt:has-text("Walk among people")'); if (!await page.$('#popup-root')) fail('duty through clicks');
};
