// Beginnings: traits, birth story, parents, difficulty, guide, sound.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    for (const [id, t] of Object.entries(TRAITS)) if (!t.label || !t.icon || !t.desc || (!t.born && !t.need)) out.bad.push('trait ' + id);
    // Two at birth, up to three more, at the right ages, that fit how you lived.
    let two = 0; let five = 0; const names = new Set(); for (let i = 0; i < 120; i++) { G = newLife({}); if (G.person.traits.length === 2 && G.person.traits.every(t => TRAITS[t].born)) two++; G.person.traits.forEach(t => names.add(t)); if (!/undefined|NaN/.test(G.log.map(e => e.text).join(' ')) === false) out.bad.push('birth text'); const s = SYSTEMS.find(z => z.id === 'traits'); G.person.stats.smarts = 90; G.person.stats.fitness = 80; for (let a = 1; a <= 46; a++) { G.person.age = a; s.year(G); if (a === 12 && G.person.traits.length !== 2) out.bad.push('too early'); } if (G.person.traits.length === 5) five++; if (new Set(G.person.traits).size !== G.person.traits.length) out.bad.push('twins'); G.person.traits.forEach(t => names.add(t)); } out.two = two; out.five = five; out.names = names.size; out.all = Object.keys(TRAITS).filter(k => TRAITS[k].born).length;
    // Traits change what happens.
    const rate = (tr, stat) => { G = newLife({}); G.level = 'normal'; G.person.traits = tr; let n = 0; for (let i = 0; i < 6000; i++) if (statCheck(50, 50, stat)) n++; return n / 60; }; out.charm = [rate(['charming'], 'looks'), rate([], 'looks'), rate(['shy'], 'looks')].map(Math.round);
    // Difficulty: costs, checks and knocks.
    const cost = lv => { G = newLife({}); G.level = lv; G.person.traits = []; G.person.age = 30; G.person.housing = 'renting'; G.person.job = freshJob(CAREERS_BY_ID.teacher); return livingCost(G); }; out.cost = [cost('gentle'), cost('normal'), cost('hard')]; const hurt = lv => { G = newLife({}); G.level = lv; G.person.stats.health = 90; adjust(G, { health: -10 }); return 90 - G.person.stats.health; }; out.hurt = [hurt('gentle'), hurt('normal'), hurt('hard')];
    // A loving home makes a happier child.
    const child = c => { let h = 0; for (let i = 0; i < 80; i++) { G = newLife({}); G.level = 'normal'; G.person.traits = []; parents(G).forEach(n => { n.care = c; }); G.person.stats.happiness = 60; for (let a = 1; a < 18; a++) { G.person.age = a; SYSTEMS.find(z => z.id === 'traits').year(G); G.person.traits = []; } h += G.person.stats.happiness; } return Math.round(h / 80); }; out.home = [child(10), child(90)];
    // Heirs may share a trait; old saves get one; nobody is left without.
    let shared = 0; for (let i = 0; i < 100; i++) { G = newLife({}); G.level = 'hard'; G.person.age = 60; G.person.traits = ['lucky', 'sly']; const k = addPerson(G, 'child', { age: 30, last: 'X' }); const n = continueAsHeir(G, k.id); if (n.person.traits.some(t => ['lucky', 'sly'].includes(t))) shared++; if (n.level !== 'hard' || n.person.traits.length < 3) out.bad.push('heir'); } out.shared = shared; const o = newLife({}); delete o.person.traits; delete o.level; migrate(o); out.old = o.person.traits.length === 1 && o.level === 'normal'; G = newLife({}); const pop = JSON.stringify(POPUPS.traits(G)); if (/undefined|NaN/.test(pop)) out.bad.push('popup');
    SETTINGS.hints = []; SETTINGS.guide = 'on'; SETTINGS.sound = 'on'; for (const t of Object.keys(TUNES)) sound(t); G = newLife({}); G.pendingEvent = null; TAB = 'life'; POPUP = null; render(); return out;
  });
  console.log('B22:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 6).join(' | '));
  if (r.two !== 120 || r.five < 100 || r.names < 14) fail(`traits ${r.two} ${r.five} ${r.names}`); if (!(r.charm[0] > r.charm[1] + 4 && r.charm[1] > r.charm[2] + 3)) fail('traits should matter ' + r.charm);
  if (!(r.cost[0] < r.cost[1] && r.cost[1] < r.cost[2]) || r.hurt.join() !== '6,10,14' && r.hurt.join() !== '6,10,13') fail('difficulty ' + JSON.stringify([r.cost, r.hurt])); if (r.home[1] < r.home[0] + 20) fail('parents should matter ' + r.home); if (r.shared < 45 || r.shared > 90) fail('shared traits ' + r.shared); if (!r.old) fail('old saves');
  if (!await page.$('.guide')) fail('first hint'); await page.click('.guide .mini'); if (await page.$('.guide')) fail('hint should go'); await page.click('.who'); await page.click('#popup-root .opt:has-text("What you are like")'); if (!(await page.textContent('#popup-root')).includes('Born')) fail('traits popup'); await page.keyboard.press('Escape');
  await page.evaluate(() => { G = null; START_MODE = 'menu'; render(); }); await page.click('text=Create a new life'); await page.click('.seg:has-text("Hard")'); await page.click('text=Be born'); if (await page.evaluate(() => G.level) !== 'hard') fail('difficulty through clicks');
  // Home fits: nothing past the right edge, Age Up above the bar, on small phones too.
  const was = page.viewportSize();
  for (const [w, h] of [[390, 844], [375, 667], [360, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    const m = await page.evaluate(() => { startLife(newLife({})); const p = G.person; p.age = 44; p.debt = 3800; G.pendingEvent = null; render(); document.querySelector('.col-main .panel .small, .col-main .panel p') ; const long = [...document.querySelectorAll('.col-main *')].find(e => !e.children.length && /Growing up|work|school/i.test(e.textContent)); if (long) long.textContent = 'Medium dark skin \u00b7 Dark brown hair, going grey'; window.scrollTo(0, 0); const right = Math.max(...[...document.querySelectorAll('.col-main > *')].map(e => e.getBoundingClientRect().right)); return { found: !!long, right, w: innerWidth, age: document.querySelector('.age-btn').getBoundingClientRect().bottom, nav: document.querySelector('.nav').getBoundingClientRect().top }; });
    if (!m.found || m.right > m.w || m.age > m.nav + 73) fail(`home at ${w}x${h}: ${JSON.stringify(m)}`);
  }
  await page.setViewportSize(was);
  await page.evaluate(() => { uiSetting('sound', 'off'); });
};
