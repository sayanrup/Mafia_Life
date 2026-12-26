module.exports = async (page, fail) => {
  await page.evaluate(() => { localStorage.clear(); G = null; render(); });
  await page.click('text=Start a random life');
  // Space ages up
  const before = await page.evaluate(() => G.person.age);
  await page.keyboard.press('Space');
  const after = await page.evaluate(() => { while (G.pendingEvent) uiChoose(G.pendingEvent.choices[0].idx); return G.person.age; });
  if (after !== before + 1) fail('Space did not age up');
  const r = await page.evaluate(() => {
    for (let i = 0; i < 9; i++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); ageUp(G); }
    while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx);
    G.person.money = 5000; uiTab('life');
    const tiles = document.querySelectorAll('.tile').length;
    openPopup('group', 'Study');
    const opts = document.querySelectorAll('#popup-root .opt').length;
    closePopup();
    // cap: Study cap 3 -> 4th fails
    const ids = availableActivities(G).filter(a => a.group === 'Study').map(a => a.id);
    const res = ids.map(id => doActivity(G, id).ok);
    return { tiles, opts, res, creative: G.person.stats.creative, iqLine: statusLines().some(l => l[0] === 'IQ'), labels: navTabs().map(t => t.label).join(',') };
  });
  console.log('P1:', JSON.stringify(r));
  if (r.tiles < 4) fail('too few tiles');
  if (r.creative === undefined) fail('no creative stat');
  if (!r.iqLine) fail('IQ not shown at 10');
  if (!r.labels.includes('Menu') || !r.labels.includes('Jobs and hustles')) fail('tab labels');
  await page.evaluate(() => { uiTab('life'); openPopup('story'); uiLogFilter('work'); });
  const chips = await page.$$eval('.log-filters .chip', bs => bs.length);
  if (chips !== 6) fail('log filter chips');
  await page.evaluate(() => { closePopup(); uiLogFilter('all'); uiTab('life'); });
};
