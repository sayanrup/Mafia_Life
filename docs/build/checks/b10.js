// The shell: bar, pins, sheet, sizes, creation, slots, journal, autoplay, story order.
module.exports = async (page, fail) => {
  const life = age => page.evaluate(a => { G = newLife({ first: 'Ada', last: 'Fox' }); G.person.age = a; G.person.money = 90000; while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); G.banner = null; POPUP = null; G.nextPopup = null; SETTINGS.pins = []; TAB = 'life'; render(); }, age);
  await life(30);
  const v = sel => page.$$eval(sel, e => e.length);
  if (await v('.bar .slot') !== 12) fail('twelve slots');
  await page.click('.slot.empty >> nth=0');
  await page.click('#popup-root .opt:has-text("Property")');
  if (await v('.slot.pinned') !== 1) fail('pin from an empty slot');
  await page.click('.slot.pinned');
  if (await page.evaluate(() => TAB) !== 'property') fail('pinned key opens its screen');
  await page.click('.sheet-head button:has-text("Back")');
  if (await page.evaluate(() => TAB) !== 'life') fail('Back');
  await page.click('.nav .more');
  const hold = async sel => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(950); await page.mouse.up(); };
  await hold('.everything .tile:has-text("Hustles")');
  if (await v('.slot.pinned') !== 2 || await page.evaluate(() => TAB) !== 'more') fail('hold a tile to pin it, without opening it');
  await hold('.slot.pinned');
  if (await v('.slot.pinned') !== 1) fail('hold a key to unpin it');
  await page.click('.sheet-head .round');
  if (await page.evaluate(() => TAB) !== 'life') fail('Close goes home');
  for (const t of ['Small', 'Bars', 'Full']) { await page.click('.det-row .wide'); if (!(await page.textContent('.det-row .wide')).includes(t)) fail('stat size ' + t); }
  await page.click('button[aria-label="Keep stats in view"]'); if (!await page.$('.pinned-bar')) fail('pinned stats'); await page.click('button[aria-label="Keep stats in view"]');
  await page.click('button[aria-label="Bigger text"]'); if (await page.evaluate(() => document.documentElement.dataset.text) !== 'large') fail('A+'); await page.click('button[aria-label="Smaller text"]');
  await page.click('.fold', { force: true }); const h = await page.evaluate(() => document.querySelector('.nav').offsetHeight); if (h > 80) fail('one-row bar is ' + h); await page.click('.fold', { force: true });
  // The story reads downwards and shows the newest line.
  const st = await page.evaluate(() => { for (let i = 0; i < 40; i++) log(G, 'Line ' + i, 'info'); TAB = 'life'; document.querySelector('.story').remove(); render(); const s = document.querySelector('.story'); return [s.innerText.trim().endsWith('Line 39'), s.scrollTop > 0]; });
  if (!st[0] || !st[1]) fail('story order ' + st);
  // Slots and the journal. Typed text is escaped.
  await page.click('.tile:has-text("Journal")'); await page.fill('#journal-text', '</textarea><b id="bad">x</b>'); await page.click('#popup-root .opt');
  await page.click('.tile:has-text("Journal")'); if (await page.$('#bad') || !(await page.inputValue('#journal-text')).includes('bad')) fail('journal'); await page.keyboard.press('Escape');
  await page.click('.tile:has-text("Save / Load")'); await page.click('#popup-root .opt >> nth=0'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.evaluate(() => { POPUP = null; G.person.age = 77; render(); }); await page.click('.tile:has-text("Save / Load")'); await page.click('#popup-root .opt:has-text("Load Ada")');
  if (await page.evaluate(() => G.person.age) !== 30) fail('load a slot');
  // Autoplay stops by itself.
  await life(20); await page.click('.auto'); const until = Date.now() + 15000; while (Date.now() < until && await page.evaluate(() => !!AUTO)) await page.waitForTimeout(200);
  const auto = await page.evaluate(() => [!!AUTO, G.person.age, !!(G.pendingEvent || G.banner || POPUP || !G.person.alive)]); if (auto[0] || auto[1] < 21 || !auto[2]) fail('autoplay ' + auto);
  // Creation.
  await page.evaluate(() => { stopAuto(); G = null; START_MODE = 'menu'; render(); });
  await page.click('text=Create a new life'); await page.fill('#cl-first', 'Bo'); await page.click('.seg:has-text("Female")'); await page.click('.seg:has-text("Curly")'); await page.click('.seg:text-is("Blonde")'); await page.click('text=Be born');
  const p = await page.evaluate(() => [G.person.first, G.person.gender, G.person.look.style, G.person.look.hair]); if (p.join() !== 'Bo,female,3,4') fail('creation ' + p);
  // Light unless asked otherwise, own fonts, big enough keys.
  const look = await page.evaluate(async () => { localStorage.removeItem('secondchance_settings'); await document.fonts.ready; return [loadSettings().theme, [...document.fonts].some(f => f.family.includes('Inter') && f.status === 'loaded'), Math.min(...[...document.querySelectorAll('.nav-btn')].map(b => b.getBoundingClientRect().height))]; });
  if (look[0] !== 'light' || !look[1] || look[2] < 44) fail('look ' + look);
};
