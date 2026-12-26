// Feedback: a readable report without names, errors are kept, copying works, and nothing is sent.
module.exports = async (page, fail) => {
  const sent = []; const seen = q => { if (!/^(data|blob):/.test(q.url()) && new URL(q.url()).hostname !== 'localhost') sent.push(q.url()); }; page.on('request', seen);
  await page.evaluate(() => {
    localStorage.removeItem(ERR_KEY); window.__copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } });
    G = newLife({ first: 'Zebedee', last: 'Quartz' }); const p = G.person; p.age = 35; p.money = 90000; p.stats.creative = 70; p.education.enrolled = null; SETTINGS.guide = 'off'; G.pendingEvent = null; G.eventQueue = []; foundBusiness(G, 'cafe', 'Blue Fox Secret'); startHustle(G, 'music', {}); G.nextPopup = null; G.banner = null; POPUP = null; TAB = 'life'; render();
    for (let i = 0; i < 8; i++) keepError('Test ' + i, 'at x (http://a/js/sim.js:12:3)'); keepError('Test 7', 'at x (http://a/js/sim.js:12:3)');
  });
  await page.click('.menu-btn'); await page.click('.always .opt:has-text("Send feedback")'); await page.fill('#fb-text', 'The bakery <b>vanished</b>');
  await page.click('.popup .opt:has-text("Copy feedback")'); await page.waitForFunction(() => window.__copied);
  const r = await page.evaluate(() => ({ t: window.__copied, n: keptErrors().length, last: keptErrors()[4], names: G.people.map(n => n.first), wide: document.documentElement.scrollWidth > innerWidth, all: ['baby', 'dead'].map(k => { const g = G; G = newLife({ first: 'A', last: 'B' }); if (k === 'dead') killPlayer(G, 'old age'); const t = feedbackReport(G); G = g; return t; }) }));
  if (!r.t.startsWith('The bakery <b>vanished</b>') || !/cafe level 1/.test(r.t) || !/age 35/.test(r.t) || !/music/.test(r.t)) fail('report: ' + r.t);
  if (/Zebedee|Quartz|Blue Fox/.test(r.t)) fail('a typed name is in the report');
  if (r.n !== 5 || !/Test 7 \(sim\.js:12\)/.test(r.last) || !r.t.includes('Test 7')) fail('errors: ' + r.n + ' ' + r.last);
  if (r.all.concat(r.t).some(t => /undefined|NaN|\[object/.test(t)) || !/died \(old age\)/.test(r.all[1])) fail('broken report: ' + r.all.join('\n')); if (r.wide) fail('wide');
  if (sent.length) fail('the game contacted ' + sent[0]); page.off('request', seen);
  const url = await page.evaluate(() => { let u; const o = window.open; window.open = x => { u = x; }; uiIssue(); window.open = o; return u; }); if (!url.startsWith('https://github.com/sayanrup/Mafia_Life/issues/new?title=The%20bakery') || url.length > 7500) fail('issue link ' + url.length);
  await page.evaluate(() => { localStorage.removeItem(ERR_KEY); POPUP = null; TAB = 'life'; render(); }); console.log('B47:', r.t.replace(/\n/g, ' / ').slice(0, 700));
};
