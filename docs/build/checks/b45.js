// How to play: every screen has help, every bar is explained, the wiki is whole, and crime speaks plainly.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], bars: [], noHelp: [] };
    G = newLife({ first: 'Tara', last: 'Reed' }); const p = G.person; p.age = 40; p.money = 9e6; p.education.enrolled = null; p.education.level = 'college'; p.stats.crime = 85; SETTINGS.guide = 'off'; G.pendingEvent = null; G.eventQueue = [];
    p.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); foundBusiness(G, 'cafe', 'Blue Fox'); startHustle(G, 'music', {}); ensureTown(G); joinOutfit(G, 'g0'); p.mob.out.rank = 3; p.mob.men.push(newSoldier(50, 70)); p.mob.rackets.push(newRacket('shops')); p.mob.dirty = 50000; p.mob.probe = 40; ACTS.house_found(G, 0); G.nextPopup = null; G.pendingEvent = null; G.banner = null;
    const calm = () => { G.pendingEvent = null; G.nextPopup = null; G.banner = null; POPUP = null; };
    const bars = w => { for (const e of document.querySelectorAll('.statline-label span:first-child')) if (!e.querySelector('.q')) out.bars.push(`${w}: ${e.textContent}`); };
    for (const t of navTabs()) { calm(); TAB = t.id; render(); if (!['life', 'more', 'wiki'].includes(t.id) && !document.querySelector('.sheet-head .help-btn')) out.noHelp.push(t.id); if (!['life'].includes(t.id)) bars(t.id); }
    for (const h of HUBS.filter(x => !['life', 'more'].includes(x.id))) { calm(); TAB = 'hub_' + h.id; if (!helpArticle()) out.noHelp.push('hub ' + h.id); }
    for (const [id, ...a] of [['turf', 0], ['turf', 5], ['gang', p.mob.gangs[0].id], ['racket', p.mob.rackets[0].id], ['mob_man', p.mob.men[0].id]]) { calm(); TAB = 'turf'; POPUP = { id, args: a }; render(); bars(id); if (!document.querySelector('.pop-head .help-btn')) out.noHelp.push('popup ' + id); }
    // The wiki: every page draws, with its tables, and nothing is missing or doubled.
    calm(); const seen = {}; for (const x of WIKI) { if (seen[x.id]) out.bad.push('twice ' + x.id); seen[x.id] = 1; uiWiki(x.id); document.querySelectorAll('.wiki-more').forEach(d => { d.open = true; }); const t = document.querySelector('.content').innerText; if (/undefined|NaN|\[object|null/.test(t)) out.bad.push(`page ${x.id}: ${t.match(/.{0,40}(undefined|NaN|\[object|null).{0,20}/)[0]}`); if (/[\u{1f000}-\u{1faff}]/u.test(t)) out.bad.push('emoji ' + x.id); if (t.length < 120) out.bad.push('thin ' + x.id); if (!ICON_NAME[plainMark(x.icon)]) out.bad.push('icon ' + x.id); if (!WIKI_GROUPS.includes(x.group)) out.bad.push('group ' + x.id); if (document.documentElement.scrollWidth > innerWidth) out.bad.push('wide ' + x.id); }
    // Nothing in any list runs past its card.
    WIKI_AT = null; for (const t of ['wiki', 'more', 'hub_crime', 'hub_work', 'hub_money']) { calm(); TAB = t; render(); const w = document.querySelector('.content').getBoundingClientRect().right; for (const e of document.querySelectorAll('.hub:not([hidden]) .opt')) if (e.getBoundingClientRect().right > w + 1) { out.bad.push('past the edge ' + t); break; } }
    const all = HUBS.flatMap(h => h.tabs).filter(t => !['life', 'more'].includes(t)); out.miss = all.filter(t => !wikiFor(t)); const dup = WIKI.flatMap(x => x.tabs); out.dup = dup.filter((t, i) => dup.indexOf(t) !== i); out.pages = WIKI.length; out.words = Object.keys(WORDS).length;
    // Some facts, against the game itself.
    const facts = WIKI.map(wikiText).join(' '); out.facts = [facts.includes('60 kinds of business') === (BIZ_TYPES.length === 60), RENOVATIONS.length === 21, TURF_NAMES.length === 8, MOB_RANKS.length === 5, MILESTONE_LIST.length === 100, GIGS_A_YEAR === 3, MAX_PROSPECTS === 6, LEASE_STEP === 0.08, MAX_JOBS === 3, Object.keys(SPORTS).length === 6].every(Boolean);
    calm(); TAB = 'life'; render(); return out;
  });
  console.log('B45:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(' | ')); if (r.noHelp.length) fail('no help on ' + r.noHelp); if (r.bars.length) fail('bars without a word: ' + [...new Set(r.bars)].join(', ')); if (r.miss.length || r.dup.length) fail(`screens ${r.miss} / ${r.dup}`); if (!r.facts) fail('a fact in the wiki is out of date'); if (r.pages < 30) fail('pages ' + r.pages);
  // By hand: Territory, as on the owner's screenshot.
  await page.evaluate(() => { TAB = 'turf'; G.person.mob.out.rank = 1; render(); });
  await page.click('.sheet-head .help-btn'); let t = await page.textContent('#tip'); if (!t.includes('8 areas') || !t.includes('Read more')) fail('screen help: ' + t.slice(0, 120)); await page.click('#tip .round');
  await page.click('.asset >> nth=0'); await page.click('.popup .q >> nth=0'); t = await page.textContent('#tip'); if (!/area/.test(t)) fail('word help ' + t); await page.keyboard.press('Escape'); if (await page.$('#tip') || !await page.$('#popup-root')) fail('Escape closes the help first');
  if (!(await page.textContent('#popup-root')).includes('Captain or higher')) fail('says who may do it'); await page.click('.popup .help-btn'); await page.click('#tip .tip-more'); if (await page.evaluate(() => TAB + WIKI_AT) !== 'wikiterritory') fail('read more');
  await page.click('.sheet-head .round >> nth=0'); if (!await page.$('#wiki-find')) fail('back to the list'); await page.fill('#wiki-find', 'prenup'); if (!(await page.textContent('#wiki-list')).includes('Dating and marriage')) fail('search'); await page.click('#wiki-list .opt >> nth=0');
  await page.evaluate(() => { TAB = 'life'; render(); }); await page.click('.menu-btn'); const l = await page.$$eval('.always .opt b', e => e.map(x => x.textContent.trim())); if (l[l.indexOf('Settings') + 1] !== 'How to play' || l[l.length - 1] !== 'Send feedback') fail('menu ' + l); await page.click('.always .opt:has-text("How to play")'); if (!(await page.textContent('.content')).includes('The first ten minutes')) fail('opens the list');
};
