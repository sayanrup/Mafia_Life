// Children, from the wish to the wedding, and old parents.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object|\{n\}).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const who = (age, money) => { G = newLife({ first: 'Ada', last: 'Fox', gender: 'female' }); const p = G.person; p.age = age || 32; p.money = money === undefined ? 200000 : money; p.job = freshJob(CAREERS_BY_ID.teacher); G.people = []; G.pendingEvent = null; G.eventQueue = []; G.used = {}; G.nextPopup = null; };
    const y = () => { for (const f of YEAR_END_HOOKS) f(G); G.used = {}; G.people.forEach(n => n.age++); SYSTEMS.find(z => z.id === 'children').year(G); };
    // Every way to have a child ends with one, or with money spent and a sad line. Never with a crash.
    for (const k of Object.keys(PATHS)) { let got = 0; let years = 0; for (let i = 0; i < 60; i++) { who(); addPerson(G, 'spouse', { age: 33, gender: 'male' }); if (!ACTS.kid_path(G, k)) { out.bad.push('path ' + k); break; } if (ACTS.kid_path(G, k)) out.bad.push('twice ' + k); while (G.person.expecting.length) { y(); years++; } got += kidList(G).length ? 1 : 0; } out[k] = [got, Math.round(years / 6) / 10]; }
    // Trying for a baby takes a year and asks for a name; two women are offered other ways.
    who(); const him = addPerson(G, 'spouse', { age: 33, gender: 'male', closeness: 90 }); let t = 0; while (!G.person.expecting.length && t++ < 40) { G.used = {}; doPersonAction(G, him.id, 'baby'); } out.none = kidList(G).length === 0; y(); out.born = kidList(G).length >= 1 && G.nextPopup.id === 'kid_name'; const kid = kidList(G)[0]; seen(POPUPS.kid_name(G, kid.id)); ACTS.kid_named(G, kid.id, 'Zed'); out.named = kid.first === 'Zed';
    who(); const her = addPerson(G, 'spouse', { age: 33, gender: 'female' }); out.two = !personActions(G, her).some(a => a.id === 'baby') && pathBlocker(G, 'adopt') === null;
    G.person.law.offenses.push({ tier: 2 }); out.record = !!pathBlocker(G, 'adopt');
    // One choice a year. How you raise them decides how they turn out.
    const raise = how => { who(28); addPerson(G, 'spouse', { age: 30, gender: 'male', closeness: 80 }); const n = addPerson(G, 'child', { age: 0, last: 'Fox', closeness: 80 }); ensureKid(G, n); while (n.age < 18) { const pickd = how === 'alone' ? null : how === 'mix' ? Object.keys(RAISING)[n.age % 5] : how; if (pickd) { ACTS.kid_do(G, n.id, pickd); if (ACTS.kid_do(G, n.id, pickd)) out.bad.push('two a year'); } y(); } return n; };
    for (const h of ['mix', 'play', 'strict', 'alone']) { const a = []; for (let i = 0; i < 60; i++) a.push(raise(h)); const m = f => Math.round(a.reduce((q, n) => q + f(n), 0) / a.length); out[h] = { up: m(n => n.kid.up), grades: m(n => n.kid.grades), joy: m(n => n.kid.st.joy), bond: m(n => n.closeness), job: m(n => (n.kid.careerId ? 100 : 0)) }; }
    // Popups, schools, grown children, saying sorry.
    who(50, 300000); const a = addPerson(G, 'child', { age: 12, last: 'Fox', closeness: 60 }); const b = addPerson(G, 'child', { age: 28, last: 'Fox', closeness: 20 }); [a, b].forEach(n => ensureKid(G, n)); addPerson(G, 'grandchild', { age: 2 }).parentId = b.id;
    for (const q of ['kid_year', 'kid_school']) seen(POPUPS[q](G, a.id)); seen(POPUPS.kid_grown(G, b.id)); seen(POPUPS.person(G, a.id)); seen(POPUPS.person(G, b.id)); ACTS.kid_school_set(G, a.id, 'board'); const m0 = G.person.money; y(); out.fees = m0 - G.person.money === 26000; for (const w of ['ring', 'stay', 'money', 'advice', 'sit', 'sorry']) { const x = ACTS.kg_do(G, b.id, w); if (!x || ACTS.kg_do(G, b.id, w)) out.bad.push('grown ' + w); seen(x); }
    // Every event, every choice.
    for (const e of CHILD_EVENTS) for (let i = 0; i < e.choices.length; i++) { who(50, 90000); for (let q = 1; q < 40; q += 1) { const n = addPerson(G, 'child', { age: q, last: 'Fox', closeness: 24 }); ensureKid(G, n); Object.assign(n.kid, { trouble: 2, grades: 40, college: true, love: 'Kim', up: 40 }); } addPerson(G, 'mother', { age: 80 }).frail = 60; if (e.cond && !e.cond(G)) { out.bad.push('cond ' + e.id); continue; } setPendingEvent(G, e.id); seen(G.pendingEvent); seen(resolvePendingEvent(G, i)); G.pendingEvent = null; }
    // Divorce asks where the children live. Looking after an old parent keeps them well.
    who(40); const ex = addPerson(G, 'spouse', { age: 41, gender: 'male' }); const c = addPerson(G, 'child', { age: 7 }); ensureKid(G, c); divorce(G, ex, 'x'); out.custody = G.eventQueue.includes('custody'); setPendingEvent(G, 'custody'); resolvePendingEvent(G, 2); out.away = c.kid.custody === 'away';
    const old = care => { let f = 0; for (let i = 0; i < 40; i++) { who(45, 1e6); const m = addPerson(G, 'mother', { age: 72 }); for (let q = 0; q < 8; q++) { if (care) { ACTS.op_do(G, m.id, 'visit'); ACTS.op_do(G, m.id, 'nurse'); } y(); } f += m.frail; } return Math.round(f / 40); }; out.old = [old(false), old(true)]; { const m = addPerson(G, 'mother', { age: 80 }); m.frail = 50; seen(POPUPS.old_parent(G, m.id)); for (const w of ['move', 'ask']) if (!ACTS.op_do(G, m.id, w) || ACTS.op_do(G, m.id, w)) out.bad.push('old ' + w); }
    // An heir you raised brings it with them.
    const good = raise('mix'); good.age = 30; const job = good.kid.careerId; const smart = good.kid.st.smarts; const n = continueAsHeir(G, good.id); out.heir = n.person.stats.smarts === Math.min(97, smart) && (!n.person.job || n.person.job.careerId === job); JSON.stringify(n);
    // Whole lives with families.
    let kids = 0; let lives = 0; for (let i = 0; i < 25; i++) { G = newLife({}); while (G.person.alive) { while (G.pendingEvent) resolvePendingEvent(G, pick(G.pendingEvent.choices).idx); if (!G.person.alive) break; const q = partnerOf(G); if (!q && G.person.age >= 19 && chance(0.25)) addPerson(G, 'partner', { age: dateAge(G), closeness: 70 }); if (q) { doPersonAction(G, q.id, 'time'); doPersonAction(G, q.id, 'propose'); if (kidList(G).length < 2) doPersonAction(G, q.id, 'baby'); } for (const k of minors(G)) ACTS.kid_do(G, k.id, pick(Object.keys(RAISING))); G.nextPopup = null; ageUp(G); } kids += G.people.filter(q => q.role === 'child').length; lives++; } out.kids = kids / lives;
    who(35); const z = addPerson(G, 'child', { age: 6, first: 'Pip', last: 'Fox', closeness: 70 }); ensureKid(G, z); TAB = 'people'; POPUP = null; render(); return out;
  });
  console.log('B14:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  for (const k of ['none', 'born', 'named', 'two', 'record', 'fees', 'custody', 'away', 'heir']) if (!r[k]) fail(k);
  if (r.ivf[0] < 25 || r.ivf[0] > 50 || r.adopt[0] < 48) fail('paths ' + JSON.stringify([r.ivf, r.adopt]));
  if (r.mix.up < 70 || r.mix.up > 93 || r.play.up > r.mix.up - 2 || r.strict.up > r.play.up || r.alone.up > 25) fail('raising ' + JSON.stringify([r.mix, r.alone]));
  if (r.mix.joy < r.alone.joy + 10) fail('joy');
  if (r.strict.grades < r.play.grades + 5) fail('strict should help grades'); if (r.play.bond < r.strict.bond + 10) fail('play should help the bond'); if (r.old[1] > r.old[0] - 15) fail('care ' + r.old);
  if (r.kids < 0.4 || r.kids > 4) fail('children a life ' + r.kids);
  await page.click('.person:has-text("Pip")'); await page.click('#popup-root .opt:has-text("This year with Pip")'); await page.click('#popup-root .opt:has-text("Play with them")'); if (!/Bond|Happiness|Pip/.test(await page.textContent('#popup-root'))) fail('playing through clicks');
};
