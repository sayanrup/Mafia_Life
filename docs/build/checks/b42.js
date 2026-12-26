// Acting and music in depth: records, labels, rooms, videos; casting boards, kinds of story, credits; one press a year; a fair living.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], grades: {}, live: {}, music: {}, actor: {} };
    const who = (id, age, skill, crowd) => { G = newLife({ first: 'Tara', last: 'Reed' }); const p = G.person; p.age = age; p.education.enrolled = null; p.education.level = 'highschool'; p.money = 2e6; p.stats.creative = 60; p.stats.smarts = 60; G.pendingEvent = null; G.nextPopup = null; SETTINGS.guide = 'off'; startHustle(G, id, {}); const h = hustleOf(G, id); for (const k of HUSTLES_BY_ID[id].skills) h.skills[k[0]] = skill; h.crowd = crowd; h.rep = 50; G.used = {}; return h; };
    const calm = () => { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); };
    for (const [k, l] of Object.entries(STAR_MOMENTS)) l.forEach((m, i) => { if (m.length !== 4) out.bad.push(`moment ${k} ${i}`); for (const x of m.slice(1)) if (x.length !== 5 || (x[1] && !x[4]) || (x[1] && !HUSTLES_BY_ID[k].skills.some(q => q[0] === x[1]) && !STAT_IDS.includes(x[1]))) out.bad.push(`reply ${k} ${i} ${x[0]}`); });
    // Records: better and better known means a better colour. Once a year.
    for (const [n, sk, cr] of [['new', 20, 100], ['fair', 50, 30000], ['great', 90, 5e6]]) { let g = 0; for (let i = 0; i < 80; i++) { const h = who('music', 25, sk, cr); ACTS.mus_out(G, 'single', 'Salt', -1); g += h.mus.out[0].grade; } out.grades[n] = Math.round(g / 8) / 10; }
    let h = who('music', 25, 50, 30000); const a = ACTS.mus_out(G, 'single', 'Salt', 0); out.once = !!a && ACTS.mus_out(G, 'single', 'Salt', 0) === null && !!ACTS.mus_out(G, 'ep', 'Nine Lives', -1);
    out.video = !!ACTS.mus_video(G, h.mus.out[0].id, 'proper') && ACTS.mus_video(G, h.mus.out[1].id, 'cheap') === null && h.mus.out[0].video === 'proper';
    out.live = ['sofa', 'club', 'hall', 'festival'].map(k => !!ACTS.mus_live(G, k)).join(); out.pay = Object.values(ROOMS).map(x => roomPay(h, x, 0.9));
    // Labels: a cut, a reach, an end.
    labelOffers(G, h); out.offers = h.mus.offers.length; const o = h.mus.offers[2]; const m0 = G.person.money; ACTS.mus_sign(G, 2); out.signed = h.mus.label.name === o.name && G.person.money === m0 + o.pay; for (let i = 0; i < 5; i++) { ageUp(G); calm(); } out.free = h.mus.label === null || !G.person.hustles.list.includes(h);
    h = who('music', 25, 30, 100); labelOffers(G, h); out.none = h.mus.offers.length === 0 || h.rep >= 50; const g0 = h.choices.genre; const c0 = 1000; h.crowd = c0; ACTS.mus_sound(G, SOUNDS[Object.keys(SOUNDS).find(k => k !== g0)][0]); out.sound = h.crowd === 900 && h.choices.genre !== g0;
    // An album of your own charts too.
    h = who('music', 25, 60, 50000); h.work = { name: 'Tin Hearts', progress: 100, quality: 70 }; ACTS.hustle_work(G, 'music', 'release'); out.album = h.mus.out.length === 1 && h.mus.out[0].type === 'album';
    // Casting: two on each board, all different; a kind of story helps; credits are kept.
    h = who('actor', 25, 50, 30000); actorBoard(G, h); out.boards = Object.keys(CASTING).map(b => h.open.filter(x => x.board === b).length).join(); const x0 = h.open.slice().sort((a1, b1) => openOdds(G, h, a1) - openOdds(G, h, b1))[0]; const v0 = openOdds(G, h, x0); h.act.xp[x0.genre] = 60; out.known = openOdds(G, h, x0) - v0; out.need = h.open.every(x => PARTS[x.part] && GENRES[x.genre] && x.pay > 0 && x.star);
    let years = 0; while (!h.act.credits.length && years++ < 14) { G.used = {}; for (const x of h.open.slice(0, 3)) ACTS.open_try(G, 'actor', x.id); while (h.yes.length && h.jobs.length < 3) ACTS.hired_take(G, 'actor', 0); settleJobs(G, h); } const c = h.act.credits[0]; out.credit = !!c && !!c.genre && !!c.part && c.seen > 0 && h.act.xp[c.genre] > 0;
    out.genre = !!ACTS.act_genre(G, 'comedy') && ACTS.act_genre(G, 'drama') === null;
    // An old save has none of this.
    delete h.act; h.open.forEach(x => { delete x.board; delete x.genre; delete x.part; }); TAB = 'career'; POPUP = { id: 'openings', args: ['actor'] }; render(); out.old = !!document.querySelector('#popup-root .opt'); POPUP = null;
    // Twenty-five years of each, doing everything.
    for (const id of ['music', 'actor']) { const res = []; const top = []; const reps = []; for (let n = 0; n < 24; n++) { h = who(id, 18, 18, 0); G.person.money = 5000; let y = 0; for (; y < 25 && G.person.alive; y++) { calm(); G.banner = null; if (h.paused) ACTS.hustle_pause(G, id);
      ACTS.star_moment(G, id, y % 3); const w = h.work; ACTS.hustle_work(G, id, w ? (w.progress >= 100 ? 'release' : 'push') : 'start'); ACTS.hustle_work(G, id, 'polish'); if (h.burnout > 55) ACTS.hustle_work(G, id, 'rest');
      if (id === 'music') { if (!h.mus || !h.mus.label && h.mus.offers.length) ACTS.mus_sign(G, 1); ACTS.mus_out(G, 'single', 'A' + y, h.crowd > 1e5 ? 1 : -1); ACTS.mus_out(G, 'ep', 'B' + y, -1); if (h.mus && h.mus.out.length) ACTS.mus_video(G, h.mus.out[h.mus.out.length - 1].id, G.person.money > 2e5 ? 'proper' : 'cheap'); for (const k of Object.keys(ROOMS).reverse()) ACTS.mus_live(G, k); }
      else { ACTS.act_genre(G, 'drama'); ACTS.act_press(G); }
      for (const q of (h.open || []).slice().sort((p1, p2) => openOdds(G, h, p2) - openOdds(G, h, p1)).slice(0, 3)) ACTS.open_try(G, id, q.id); while ((h.yes || []).length && h.jobs.length < 3) if (!ACTS.hired_take(G, id, 0)) break; for (const j of h.jobs) ACTS.hired_do(G, id, j.id, y % 2); ageUp(G); }
      res.push(Math.round(h.earned / y)); reps.push(h.rep, Math.round(skillAvg(HUSTLES_BY_ID[id], h)), h.crowd); top.push(hustleTier(HUSTLES_BY_ID[id], h)); }
      res.sort((x, y) => x - y); top.sort(); out[id] = { low: res[2], mid: res[12], high: res[22], tier: top.join(''), reps: reps.slice(0, 6) }; }
    // Every page and popup draws, without an emoji in the words.
    const pic = /[\u2600-\u26ff\u2700-\u2712\u2716-\u27bf\u{1f000}-\u{1faff}]/u; const see = w => { const t = document.getElementById('app').innerText + (document.querySelector('#popup-root') || { innerText: '' }).innerText; if (/undefined|NaN|\[object/.test(t)) out.bad.push('text ' + w); if (pic.test(t)) out.bad.push('emoji ' + w); };
    for (const id of ['music', 'actor', 'author']) { h = who(id, 30, 60, 60000); if (id === 'music') { ACTS.mus_out(G, 'single', 'Salt', 1); labelOffers(G, h); } else if (id === 'actor') { h.act = null; ensureStage(h).credits.push({ title: 'X', part: 'lead', genre: 'drama', place: 'Italy', kind: 'film', season: 1, age: 29, result: 'hit', seen: 5000 }); } HUSTLE_OPEN = id; for (const t of ['projects', 'page', 'own', 'you']) { TAB = 'career'; CAREER_TAB = 'hustle'; HUSTLE_TAB = t; POPUP = null; render(); see(id + ' ' + t); } 
      for (const p of { music: [['mus_new', 'single'], ['mus_guest', 'single', 'Salt'], ['mus_video'], ['mus_video2', h.mus && h.mus.out[0].id], ['mus_live'], ['mus_label'], ['mus_sound'], ['mus_all'], ['star_moment', 'music'], ['openings', 'music']], actor: [['openings', 'actor'], ['openings', 'actor', 'tv'], ['openings', 'actor', 'stage'], ['openings', 'actor', 'small'], ['act_credits'], ['act_genre'], ['star_moment', 'actor']], author: [['openings', 'author']] }[id]) { POPUP = { id: p[0], args: p.slice(1) }; render(); if (!document.querySelector('#popup-root')) out.bad.push('popup ' + p[0]); see(p[0]); } }
    POPUP = null; HUSTLE_TAB = 'projects'; JSON.parse(JSON.stringify(G)); return out;
  });
  console.log('B42:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(' | ')); for (const k of ['once', 'video', 'signed', 'free', 'none', 'sound', 'album', 'need', 'credit', 'genre', 'old']) if (!r[k]) fail(k);
  if (!(r.grades.new < r.grades.fair && r.grades.fair < r.grades.great && r.grades.new < 2 && r.grades.great > 3.4)) fail('grades ' + JSON.stringify(r.grades)); if (r.live !== 'true,true,true,false') fail('rooms ' + r.live); if (r.offers !== 3 || r.boards !== '2,2,2,2' || r.known < 5) fail(`offers ${r.offers} boards ${r.boards} known ${r.known}`);
  for (const [id, top] of [['music', 6e6], ['actor', 3e6]]) if (r[id].mid < 60000 || r[id].mid > top) fail(`${id} a year ${JSON.stringify(r[id])}`);
  // By hand.
  await page.evaluate(() => { G = newLife({ first: 'Tara', last: 'Reed' }); G.person.age = 24; G.person.money = 50000; G.person.stats.creative = 60; G.person.education.enrolled = null; G.pendingEvent = null; startHustle(G, 'music', {}); G.nextPopup = null; TAB = 'career'; CAREER_TAB = 'hustle'; HUSTLE_TAB = 'projects'; render(); });
  await page.click('.career-tabs .chip:has-text("Records")'); await page.click('.opt:has-text("Put out a single")'); await page.click('#popup-root .opt >> nth=1'); await page.click('#popup-root .opt:has-text("Only you")'); if (!(await page.textContent('#popup-root')).includes('plays')) fail('a single by hand'); await page.click('#popup-root .close');
};
