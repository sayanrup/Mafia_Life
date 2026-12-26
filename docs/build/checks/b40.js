// The new shell: umbrellas that nest, a home that never scrolls, folding pages, drawn icons.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { emoji: [], lost: [], scroll: [], over: [] };
    startLife(newLife({ first: 'Tara', last: 'Reed' })); SETTINGS.guide = 'off'; const p = G.person;
    const calm = () => { G.pendingEvent = null; G.nextPopup = null; G.banner = null; POPUP = null; };
    p.age = 34; p.money = 5e6; p.stats.crime = 70; p.education.enrolled = null; p.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); foundBusiness(G, 'cafe', 'Blue Fox'); calm();
    const pic = /[\u2600-\u26ff\u2700-\u2712\u2716-\u27bf\u{1f000}-\u{1faff}]/u;
    const read = w => { const walk = document.createTreeWalker(document.getElementById('app'), 4); while (walk.nextNode()) if (pic.test(walk.currentNode.data)) out.emoji.push(w + ': ' + walk.currentNode.data.trim().slice(0, 30)); for (const u of document.querySelectorAll('#app .px')) { const n = [...u.classList].find(c => c.startsWith('i-')); if (!n || !ICON_ART[n.slice(2)]) out.lost.push(w + ' ' + u.className); } };
    // Every screen is under exactly one umbrella, and is reached through it.
    const all = HUBS.flatMap(h => h.tabs); out.twice = all.filter((t, i) => all.indexOf(t) !== i); out.nowhere = navTabs().map(t => t.id).filter(t => !all.includes(t));
    for (const t of navTabs()) { if (t.id === 'crime') continue; TAB = t.id; calm(); render(); read(t.id); if (document.documentElement.scrollWidth > innerWidth) out.over.push(t.id); }
    for (const id of Object.keys(POPUPS)) { let v = null; try { v = POPUPS[id](G); } catch (e) { continue; } if (!v) continue; calm(); TAB = 'life'; POPUP = { id, args: [] }; render(); read('popup ' + id); }
    calm(); for (const h of HUBS) if (!['life', 'more'].includes(h.id)) { uiHub(h.id); read('hub ' + h.id); }
    // Home fits its screen, with every stat and with the longest list of worries.
    for (const age of [0, 8, 16, 34, 70]) { p.age = age; TAB = 'life'; calm(); render(); if (document.documentElement.scrollHeight > innerHeight + 1) out.scroll.push(age + ' ' + document.documentElement.scrollHeight); const b = document.querySelector('.tale').getBoundingClientRect(); if (b.height < 200) out.scroll.push(`${age} story ${b.height}`); }
    p.age = 34; out.home = document.querySelectorAll('.col-main button:not(.stat)').length;
    out.sets = ACT_SETS.flatMap(x => inSet(x)).sort().join() === openGroups().sort().join();
    // Royal joins the bar only when it is yours.
    const bar = () => visibleHubs().map(h => h.id); out.bar = bar(); p.stats.crime = 0; p.crime.career = false; out.quiet = bar(); 
    calm(); render(); return out;
  });
  const g = await page.evaluate(() => { while (G.pendingEvent) G.pendingEvent = null; const s = document.body.innerText; return s.includes('A+') || s.includes('Full'); });
  await page.setViewportSize({ width: 360, height: 640 }); const small = await page.evaluate(() => { TAB = 'life'; render(); const cut = [...document.querySelectorAll('.nav-label, .doing .tile span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent); const last = [...document.querySelectorAll('.nav-btn')].pop().getBoundingClientRect(); return [cut.join(), document.documentElement.scrollHeight <= 641, document.querySelector('.tale').offsetHeight, last.right <= document.querySelector('.age-btn').getBoundingClientRect().left + 1]; }); await page.setViewportSize({ width: 390, height: 844 });
  console.log('B40:', JSON.stringify(r), JSON.stringify(small));
  for (const k of ['emoji', 'lost', 'scroll', 'over', 'twice', 'nowhere']) if (r[k].length) fail(k + ': ' + [...new Set(r[k])].slice(0, 12).join(' | '));
  if (r.home > 10) fail('too many buttons at home: ' + r.home); if (!r.sets) fail('an activity group is missing'); if (g) fail('size buttons are back');
  if (r.quiet.includes('royal') || r.quiet.includes('crime') || !r.bar.includes('crime') || r.quiet.length !== 7) fail('umbrellas ' + r.quiet + ' / ' + r.bar);
  if (small[0] || !small[1] || small[2] < 110 || !small[3]) fail('small phone ' + small);
  // By hand: down through the levels, and up again.
  await page.evaluate(() => { SETTINGS.guide = 'off'; TAB = 'life'; render(); window.UNFOLD = false; });
  await page.click('.nav-btn:has-text("Money")'); await page.click('.hub .opt:has-text("Bank")'); if (await page.evaluate(() => TAB) !== 'bank') fail('down to the bank');
  const shut = await page.evaluate(() => document.querySelectorAll('.card.shut').length); if (shut < 2) fail('sections should fold ' + shut);
  await page.click('.card.shut > h2 >> nth=0'); if (await page.evaluate(() => document.querySelectorAll('.card.shut').length) !== shut - 1) fail('unfold');
  await page.evaluate(() => render()); if (await page.evaluate(() => document.querySelectorAll('.card.shut').length) !== shut - 1) fail('an open section stays open');
  const all = await page.evaluate(() => { for (let i = 0; i < 9; i++) addPerson(G, 'friend', { age: 30, closeness: 40 }); addPerson(G, 'child', { age: 5, closeness: 60 }); TAB = 'people'; render(); const n = [document.querySelectorAll('.card.folds').length, document.querySelectorAll('.card.shut').length]; TAB = 'bank'; render(); return n; }); if (all[0] < 2 || all[1]) fail('people should all be in view ' + all);
  const bald = await page.evaluate(() => { const out = []; for (let k = 0; k < 6; k++) for (let c = 0; c < 8; c++) { let h = HAIR_COLORS[c]; for (let i = 0; i < 4 && tooClose(h, SKIN_TONES[k]); i++) h = shade(h, 0.72); if (tooClose(h, SKIN_TONES[k])) out.push(k + '/' + c); } return out; }); if (bald.length) fail('hair like skin ' + bald);
  await page.click('.sheet-head .round >> nth=0'); if (await page.evaluate(() => TAB) !== 'hub_money') fail('up to Money'); await page.click('.sheet-head .round >> nth=0'); if (await page.evaluate(() => TAB) !== 'life') fail('up to home');
  await page.click('.tile:has-text("Grow")'); await page.click('#popup-root .chip:has-text("Move")'); if (!(await page.textContent('#popup-root')).includes('left this year')) fail('kinds inside Grow'); await page.keyboard.press('Escape');
  // Every popup has a way out, on a small phone too, and walking out of a scene works.
  const out = await page.evaluate(() => {
    const bad = []; const who = () => { G = newLife({ first: 'Tara', last: 'Reed' }); const p = G.person; p.age = 30; p.money = 1e6; p.stats.crime = 70; p.education.enrolled = null; G.pendingEvent = null; G.nextPopup = null; ensureTown(G); return p; };
    const p = who(); p.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); const kid = addPerson(G, 'child', { age: 1, closeness: 50 }); ensureKid(G, kid); let n = 0;
    p.under.crew.push({ id: 'a', first: 'A', last: 'B', skill: 60, nerve: 60, loyal: 60 }); p.mob.gigs = ['boat'];
    if (!p.prospects.length) p.prospects.push({ uid: 'z', first: 'Lucas', last: 'Lind', age: 31, gender: 'male', job: 'vet', met: 'at a bar', bio: 'x', look: { skin: 1, hair: 1, style: 1 }, trait: Object.keys(LIKES)[0], match: 70, spark: 60, good: 1, dates: 2 });
    const q = p.prospects[0]; const s0 = q.spark;
    for (const [id, ...args] of [['court_scene', q.uid, Object.keys(COURT_DATES)[0], 0], ['gig_scene', 'boat'], ['job_scene', 'shed', 'quiet', [0, 1], 0, 0, 'A'], ['trip_do', Object.keys(TRIPS)[0], Object.keys(TRAVEL_STYLE)[0], null], ['trip_twist', 0], ['parole'], ['raise_offer', 5], ['first_week'], ['kid_name', kid.id], ['interview', 0, 0, 0, [0, 1, 2]]]) {
      G.pendingEvent = null; G.banner = null; G.nextPopup = null; if (id === 'interview' && !G.jobBoard.length) refreshJobBoard(G); POPUP = { id, args }; TAB = 'life'; render(); if (!document.querySelector('#popup-root')) { bad.push('not shown ' + id); continue; } n++;
      const x = document.querySelector('#popup-root .round'); if (!x || !document.querySelector('#popup-root .close') || x.getBoundingClientRect().width < 34) { bad.push('no close ' + id); continue; } x.click(); for (let i = 0; i < 3 && document.querySelector('#popup-root .close'); i++) document.querySelector('#popup-root .close').click(); if (POPUP) bad.push('stuck ' + id); }
    if (q.spark >= s0) bad.push('leaving a date costs nothing'); if ((p.job.raise || 1) <= 1) bad.push('the raise was lost');
    TAB = 'love'; POPUP = null; G.pendingEvent = null; G.nextPopup = null; G.banner = null; render(); const w = document.querySelector('.sheet-scroll').getBoundingClientRect().right; for (const e of document.querySelectorAll('.person *')) if (e.getBoundingClientRect().right > w) bad.push('over the edge ' + e.className); return { bad: [...new Set(bad)], n };
  });
  if (out.bad.length || out.n < 9) fail('closing ' + JSON.stringify(out)); await page.evaluate(() => { G = newLife({}); G.person.age = 30; G.pendingEvent = null; TAB = 'life'; render(); });
  await page.click('.menu-btn'); await page.fill('#menu-find', 'trust'); await page.click('.found .opt:visible'); if (await page.evaluate(() => TAB) !== 'heirs') fail('search');
  await page.click('.age-btn'); if (await page.evaluate(() => TAB) !== 'life') fail('the year is told at home');
  await page.evaluate(() => { window.UNFOLD = true; });
};
