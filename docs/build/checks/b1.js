// Phase 1: the shell. Popups, hubs, layout and focus.
module.exports = async (page, fail) => {
  const quiet = `while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); G.banner = null; POPUP = null;`;
  // The bar changes with age, and every screen renders at every age.
  const bars = await page.evaluate(q => {
    const out = {};
    for (const age of [0, 6, 12, 16, 25, 70]) {
      G = newLife({}); G.person.age = age; eval(q);
      for (const t of navTabs()) { if (t.id === 'crime') continue; TAB = t.id; render(); const c = document.querySelector('.content'); if (!c || c.innerHTML.trim().length < 20) out.bad = `${t.id} at ${age}`; if (document.documentElement.scrollWidth > innerWidth) out.bad = `sideways scroll on ${t.id} at ${age}`; }
      TAB = 'life'; render();
      out[age] = [...document.querySelectorAll('.nav-label')].map(x => x.textContent).join(',');
    }
    return out;
  }, quiet);
  console.log('B1 bars:', JSON.stringify(bars));
  if (bars.bad) fail('screen problem: ' + bars.bad);
  // The first keys never move; School opens from Work and is what a child sees there.
  for (const age of [0, 6, 12, 16, 25, 70]) if (!/^Home,People,Work,Money(,Shop)?(,Fortune)?(,Streets)?,More$/.test(bars[age])) fail('bottom bar at ' + age + ': ' + bars[age]);
  if (await page.evaluate(q => { G = newLife({}); G.person.age = 8; eval(q); TAB = 'life'; uiHub('work'); return TAB; }, quiet) !== 'school') fail('Work should open School for a child');
  // Layout: identity and Age Up visible without scrolling, no sideways scroll.
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    const m = await page.evaluate(q => { G = newLife({}); G.person.age = 25; eval(q); TAB = 'life'; render(); window.scrollTo(0, 0);
      const r = document.querySelector('.age-btn').getBoundingClientRect(); const nav = document.querySelector('.nav').getBoundingClientRect();
      return { over: document.documentElement.scrollWidth - innerWidth, bottom: r.bottom, limit: innerWidth < 1000 ? nav.top : innerHeight }; }, quiet);
    if (m.over > 0) fail(`sideways scroll at ${w}`);
    if (m.bottom > m.limit) fail(`Age Up not visible at ${w}: ${Math.round(m.bottom)} > ${Math.round(m.limit)}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Study through real clicks.
  await page.evaluate(q => { G = newLife({}); G.person.age = 20; G.person.money = 0; eval(q); G.used = {}; G.groupUsed = {}; TAB = 'life'; render(); }, quiet);
  await page.click('.tile:has-text("Study")');
  const locked = await page.$$eval('#popup-root .opt:disabled .lock', els => els.map(e => e.textContent));
  if (!locked.some(t => /^Needs \$/.test(t))) fail('costly options should say what they need');
  await page.click('#popup-root .opt:not(:disabled) >> nth=0');
  const res = await page.textContent('#popup-root');
  if (!/Smarts \+\d|Creative \+\d/.test(res)) fail('result card should show the gain: ' + res);
  await page.click('#popup-root .close');
  if (!(await page.textContent('#popup-root')).includes('2 of 3 left')) fail('Continue should return to the Study popup');
  await page.keyboard.press('Escape');
  if (await page.$('#popup-root')) fail('Escape should close the popup');
  const focus = await page.evaluate(() => document.activeElement.textContent);
  if (!focus.includes('Study')) fail('focus should return to the tile, got ' + focus);
  // An event popup must be answered.
  await page.evaluate(() => { setPendingEvent(G, 'bully'); render(); });
  await page.keyboard.press('Escape');
  if (!await page.$('#modal-root')) fail('Escape must not close an event');
  await page.click('#modal-root .opt >> nth=0');
  if (!await page.$('#banner-root')) fail('event result should show');
  await page.click('#banner-root .close');
  // A person, settings.
  await page.evaluate(() => { uiTab('people'); });
  await page.click('.person:not(.deceased) >> nth=0');
  await page.click('#popup-root .opt:has-text("Chat")');
  await page.click('#popup-root .close');
  await page.evaluate(() => { POPUP = null; uiTab('settings'); uiSetting('theme', 'dark'); });
  await page.reload();
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'dark') fail('dark mode should survive a reload');
  await page.evaluate(() => { uiSetting('theme', 'light'); });
  if (await page.evaluate(() => { const s = newLife({}); delete s.person.look; return !migrate(s).person.look; })) fail('old saves need a look');
};
