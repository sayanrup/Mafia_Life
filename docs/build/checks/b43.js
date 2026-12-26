// The dating app: stats, one range of ages or several, a line of your own; and a prenup with terms.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] }; const who = (age, money) => { G = newLife({ first: 'Tara', last: 'Reed' }); const p = G.person; p.age = age; p.money = money || 50000; p.education.enrolled = null; G.pendingEvent = null; G.eventQueue = []; G.nextPopup = null; G.used = {}; SETTINGS.guide = 'off'; return p; };
    const seen = v => { if (/undefined|NaN|\[object/.test(typeof v === 'string' ? v : JSON.stringify(v))) out.bad.push('text ' + JSON.stringify(v).slice(0, 80)); return v; };
    // Nobody under 18 is in it, whatever is asked for; a teenager is never offered an adult.
    if (AGE_RANGES.some(x => x[0] < 18)) out.bad.push('a range under 18');
    let p = who(16); p.seekAges = [0, 1, 4]; for (let i = 0; i < 400; i++) { const a = dateAge(G, 6); if (a < 16 || a > 17) out.bad.push('teen with ' + a); } out.teen = ACTS.app_open(G) === null && ACTS.app_age(G, 1) === null && POPUPS.app_home(G).options[0].locked !== null;
    // One range, several, none.
    p = who(30); ACTS.app_age(G, 0); ACTS.app_age(G, 3); const ages = Array.from({ length: 300 }, () => newProspect(G, 'x').age); out.mixed = ages.every(a => (a >= 18 && a <= 24) || (a >= 45 && a <= 54)) && ages.some(a => a < 25) && ages.some(a => a > 44); ACTS.app_age(G, 0); out.one = Array.from({ length: 100 }, () => newProspect(G, 'x').age).every(a => a >= 45 && a <= 54); ACTS.app_age(G, -1); out.none = Array.from({ length: 100 }, () => newProspect(G, 'x').age).every(a => a >= 24 && a <= 36);
    // Stats: there, the same every time, and also for people in old saves.
    const q = newProspect(G, 'x'); const a1 = JSON.stringify(q.st); delete q.st; out.same = JSON.stringify(ensureDateStats(q)) === a1; out.stats = DATE_STATS.every(([k]) => q.st[k] >= 20 && q.st[k] <= 98) && q.st.earns > 20000 && !!HOBBIES.find(h => h.id === q.st.likes); seen(dateStats(G, q));
    // What you share and how far apart you are both count.
    const mean = f => { let t = 0; for (let i = 0; i < 400; i++) t += f(); return t / 400; }; p.seekAges = [1]; const near = mean(() => newProspect(G, 'x').match); p.seekAges = [5]; const far = mean(() => newProspect(G, 'x').match); out.gap = Math.round(near - far);
    // Your line matters; the paid one shows more; once a year.
    const o = (line, trait) => { p.appLine = line; return appOdds(G, Object.assign(newProspect(G, 'x'), { trait, spark: 50 })); }; out.line = Math.round(100 * (o('joke', 'funny') - o('honest', 'funny')));
    p = who(30); out.free = ACTS.app_open(G) && p.deck.length; p = who(30); ACTS.app_plus(G); ACTS.app_open(G); out.paid = p.deck.length; out.cost = p.money; out.again = ACTS.app_plus(G) === null; let hit = 0; let all = 0; for (let i = 0; i < 150; i++) { p = who(30); ACTS.app_open(G); while (p.deck.length && p.prospects.length < MAX_PROSPECTS) { all++; ACTS.app_do(G, true); } hit += p.prospects.length; } out.hit = Math.round(hit / all * 100);
    p = who(30); p.prospects = Array.from({ length: 6 }, () => newProspect(G, 'x')); ACTS.app_open(G); const d0 = p.deck.length; ACTS.app_do(G, true); out.kept = p.deck.length === d0;
    // The prenup: three terms, harder the harder they are; the divorce follows them; refusing does not end it.
    const love = () => { who(35, 100000); const n = addPerson(G, 'partner', { age: 34, closeness: 80 }); ensureLove(n); n.trait = 'funny'; n.trust = 60; n.engaged = true; return n; };
    out.odds = Object.keys(PAPERS).map(k => { let y = 0; for (let i = 0; i < 300; i++) { const n = love(); ACTS.prenup_do(G, n.id, k, false); if (n.prenup) y++; if (!n.engaged) out.bad.push('a prenup broke it off'); } return Math.round(y / 3); });
    out.left = Object.keys(PAPERS).concat(null).map(k => { const n = love(); n.role = 'spouse'; if (k) { n.prenup = true; n.paper = k; } G.person.bank.savings = 0; divorce(G, n, 'x'); return G.person.money; }); { const n = love(); n.role = 'spouse'; n.prenup = true; n.paper = 'tenth'; ACTS.part_do(G, n.id, 'talk'); out.part = G.person.money; }
    { const n = love(); out.once = !!ACTS.prenup_do(G, n.id, 'own', true) && ACTS.prenup_do(G, n.id, 'own', false) === null && G.person.money === 92500; n.prenup = true; n.paper = undefined; seen(POPUPS.prenup(G, n.id)); seen(POPUPS.wedding(G, n.id)); out.offer = personActions(G, n).some(a => a.id === 'prenup'); TAB = 'love'; render(); seen(document.querySelector('.content').innerText); }
    const old = newLife({}); old.person.age = 30; delete old.person.seekAges; delete old.person.appLine; old.person.prospects = [{ uid: 'x', first: 'A', last: 'B', job: 'vet', age: 30, look: { skin: 1, hair: 1, style: 1 }, spark: 50, match: 60, good: 0, dates: 0, met: 'x', bio: 'x', trait: 'funny' }]; migrate(old); out.old = !!old.person.prospects[0].st && Array.isArray(old.person.seekAges);
    p = who(30); ACTS.app_open(G); for (const x of ['app_home', 'app', 'app_ages', 'app_line']) { POPUP = { id: x, args: [] }; TAB = 'love'; render(); seen(document.querySelector('#popup-root').innerText); if (document.documentElement.scrollWidth > innerWidth) out.bad.push('wide ' + x); }
    p = who(30); G.person.seek = 'anyone'; POPUP = null; TAB = 'love'; render(); return out;
  });
  console.log('B43:', JSON.stringify(r)); if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  for (const k of ['teen', 'mixed', 'one', 'none', 'same', 'stats', 'again', 'kept', 'once', 'offer', 'old']) if (!r[k]) fail(k);
  if (r.free !== 6 || r.paid !== 10 || r.cost !== 49820) fail(`faces ${r.free} ${r.paid} ${r.cost}`); if (r.gap < 5 || r.line < 20) fail(`gap ${r.gap} line ${r.line}`); if (r.hit < 30 || r.hit > 75) fail('matches ' + r.hit);
  if (!(r.odds[0] > r.odds[1] + 8 && r.odds[1] > r.odds[2] + 5 && r.odds[2] > 20)) fail('terms ' + r.odds); if (r.left.join() !== '67000,90000,100000,50000' || r.part !== 90000) fail('who keeps what ' + r.left + ' ' + r.part);
  await page.click('.opt:has-text("The app")'); await page.click('#popup-root .opt:has-text("Ages")'); await page.click('#popup-root .opt:has-text("25 to 34")'); await page.click('#popup-root .opt:has-text("55 to 64")'); if (await page.evaluate(() => G.person.seekAges.join()) !== '1,4') fail('ages by hand'); await page.click('#popup-root .close'); await page.evaluate(() => { POPUP = null; render(); }); await page.click('.opt:has-text("The app")'); await page.click('#popup-root .opt:has-text("Look:")'); if (!(await page.textContent('#popup-root')).includes('Kindness')) fail('stats by hand');
};
