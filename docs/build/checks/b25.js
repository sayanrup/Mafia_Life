// Owner's list, group 1: free exercise early, hobbies from 6, club activities, locked screens, no hustle cap, buskers are paid.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const seen = v => { const t = typeof v === 'string' ? v : JSON.stringify(v); const m = t && t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/); if (m) out.bad.push('text ' + m[0]); return v; };
    const kid = a => { G = newLife({ background: 'middle' }); const p = G.person; p.age = a; p.money = 0; for (const k of ['smarts', 'looks', 'karma', 'creative', 'fitness', 'happiness']) p.stats[k] = 55; p.education.enrolled = a < 5 ? null : a < 14 ? 'primary' : 'high'; p.school.stage = 'x'; p.school.place = 'public'; G.pendingEvent = null; G.used = {}; G.groupUsed = {}; };
    out.free = [3, 5, 7, 10].map(a => { kid(a); return availableActivities(G).filter(x => x.group === 'Exercise' && !(x.cost && x.cost(G) > 0)).length; });
    kid(6); out.hobby = HOBBIES.filter(h => h.minAge <= 6 && !h.cost).map(h => h.id); out.start = startHobby(G, 'gaming').ok && startHobby(G, 'singing').ok; TAB = 'lifestyle'; render(); out.tab = TAB === 'lifestyle';
    // Every club: something to do at the age you join, every act, once a year.
    for (const c of SCHOOL_CLUBS) { kid(c.minAge); if (!CLUB_ACTS[c.id] || CLUB_ACTS[c.id].filter(a => a[4] <= c.minAge).length < 1) out.bad.push('nothing to do in ' + c.id); if (ACTS.club_do(G, c.id, CLUB_ACTS[c.id][0][0])) out.bad.push('not a member'); for (const a of CLUB_ACTS[c.id]) for (let i = 0; i < 8; i++) { kid(15); toggleClub(G, c.id); seen(POPUPS.club(G, c.id)); const x = seen(ACTS.club_do(G, c.id, a[0])); if (!x || !x.text) out.bad.push(c.id + a[0]); if (ACTS.club_do(G, c.id, a[0])) out.bad.push('twice'); } }
    let got = 0; for (let i = 0; i < 300; i++) { kid(12); toggleClub(G, 'drama'); const x = seen(ACTS.club_audition(G, SCHOOL_PARTS[i % 5][0])); if (x.ok) got++; if (ACTS.club_audition(G, 'tree')) out.bad.push('two auditions'); seen(POPUPS.club_play(G)); } out.parts = Math.round(got / 3);
    kid(18); G.person.clubXp = { drama: 12 }; G.person.hobbies.levels.acting = 4; startHustle(G, 'actor', { path: 'stage' }); const a = hustleOf(G, 'actor').skills.craft; kid(18); startHustle(G, 'actor', { path: 'stage' }); out.head = [hustleOf(G, 'actor').skills.craft, a];
    // More than four, and more than six things a year.
    kid(30); G.person.education.enrolled = null; G.person.money = 1e6; Object.assign(G.person.stats, { smarts: 80, creative: 80, looks: 80, karma: 80 }); let n = 0; for (const d of HUSTLES) if (startHustle(G, d.id, {}).ok) n++; out.many = n; const d = HUSTLES_BY_ID.music; hustleOf(G, 'music').paused = false; let m = 0; for (const k of ['start', 'push', 'polish', 'rest']) if (ACTS.hustle_work(G, 'music', k)) m++; for (const x of d.moves) if (ACTS.hustle_do(G, 'music', x[0])) m++; out.moves = m;
    const pay = []; for (let i = 0; i < 60; i++) { kid(18); startHustle(G, 'music', {}); G.person.money = 0; ACTS.hustle_do(G, 'music', 'busk'); yearHustle(G, hustleOf(G, 'music')); pay.push(G.person.money); } out.busk = [Math.min(...pay), Math.max(...pay)];
    // Everything is on the menu from birth, and every locked tile says why.
    out.menu = [0, 10, 30].map(age => { kid(Math.max(5, age)); G.person.age = age; G.person.education.enrolled = null; POPUP = null; TAB = 'more'; render(); return [document.querySelectorAll('.found .opt').length, document.querySelectorAll('.found .dim').length]; });
    for (const id of Object.keys(TAB_NEEDS)) seen(POPUPS.tab_locked(G, id)); const listed = HUBS.filter(h => !h.extra && h.id !== 'more').flatMap(h => h.tabs); out.miss = listed.filter(id => !TAB_NEEDS[id] && !['life', 'people', 'settings', 'inside'].includes(id));
    kid(0); G.person.education.enrolled = null; G.person.age = 0; TAB = 'more'; POPUP = null; render(); return out;
  });
  console.log('B25:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(' | '));
  if (r.free.some((n, i) => n < [2, 3, 4, 5][i])) fail('free exercise ' + r.free); if (r.hobby.length < 6 || !r.start || !r.tab) fail('hobbies at six ' + r.hobby);
  if (r.parts < 45 || r.parts > 90) fail('school parts won ' + r.parts); if (r.head[1] < r.head[0] + 12) fail('head start ' + r.head); if (r.many < 12 || r.moves < 8) fail(`caps ${r.many} ${r.moves}`);
  if (r.busk[0] < 3000 || r.busk[1] > 9000) fail('buskers earn ' + r.busk); if (r.miss.length) fail('no reason for ' + r.miss); if (r.menu.some(m => m[0] < 24) || r.menu[0][1] <= r.menu[2][1]) fail('menu ' + JSON.stringify(r.menu));
  await page.click('.nav-btn:has-text("Money")'); await page.click('.hub .opt:has-text("Vehicles")'); if (!(await page.textContent('#popup-root')).includes('Opens at 14')) fail('locked tile'); await page.keyboard.press('Escape');
};
