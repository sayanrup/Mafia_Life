// Phase 7: hustles.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [], rate: {} };
    const able = () => { G = newLife({}); const p = G.person; p.age = 26; p.money = 300000; Object.assign(p.stats, { smarts: 70, creative: 70, looks: 60, karma: 60, happiness: 70, stress: 10, health: 95 }); p.experience = { law: 5, health: 5 }; p.homes = [normalHome({ id: 'l', name: 'Farmland', kind: 'land', value: 100000, mortgage: 0, years: 0 })]; G.used = {}; G.groupUsed = {}; G.pendingEvent = null; };
    out.count = HUSTLES.length;
    // Play a year well: finish work, polish, release, special moves when free.
    const year = (id, eager) => { G.used = {}; G.groupUsed = {}; const d = HUSTLES_BY_ID[id];
      for (let k = 0; k < 9; k++) { const h = hustleOf(G, id); if (!h) return; const w = h.work; const free = d.moves.filter(m => !usedThisYear(G, `hu_${id}_${m[0]}`) && !(m[4].karma < -4) && !(m[4].money < 0 && G.person.money < 20000));
        const did = q => usedThisYear(G, `hu_${id}_${q}`);
        let x; if (h.burnout > 55 && !did('rest')) x = ACTS.hustle_work(G, id, 'rest'); else if (!w) { if (did('start')) break; x = ACTS.hustle_work(G, id, 'start'); } else if (w.progress < 100 && !did('push')) x = ACTS.hustle_work(G, id, 'push'); else if (w.progress >= 100 && w.quality > (eager ? 55 : 72)) x = ACTS.hustle_work(G, id, 'release'); else if (!did('polish')) x = ACTS.hustle_work(G, id, 'polish'); else if (free.length) x = ACTS.hustle_do(G, id, pick(free)[0]); else break;
        if (x && /undefined|NaN|\{n\}/.test(x.text)) out.bad.push(`${id}: ${x.text}`); }
      const h = hustleOf(G, id); if (h) yearHustle(G, h); G.person.age++; };
    for (const d of HUSTLES) {
      // Every setup choice, move, and result line.
      able(); const picks = Object.fromEntries(d.setup.map(x => [x[0], x[2][x[2].length - 1][0]])); const st = startHustle(G, d.id, picks); if (!st.ok) { out.bad.push(`${d.id}: ${st.text}`); continue; }
      for (const m of d.moves) for (let k = 0; k < 8; k++) { G.used = {}; G.groupUsed = {}; G.person.money = 200000; const x = ACTS.hustle_do(G, d.id, m[0]); if (!x || !x.text || /undefined|NaN/.test(x.text)) out.bad.push(`${d.id}/${m[0]}`); }
      HUSTLE_OPEN = d.id; TAB = 'hustles'; render(); if (/undefined|NaN/.test(document.querySelector('.content').textContent)) out.bad.push('screen ' + d.id);
      for (const x of ['flop', 'fine', 'hit', 'smash']) if (!d.results[x].includes('{n}') && d.id !== 'politics') out.bad.push(`${d.id} result ${x}`);
      for (let i = 0; i < d.setup.length + 1; i++) if (!POPUPS.hustle_new(G, d.id, i, picks)) out.bad.push('setup');
      // Ten years, many lives.
      const N = 160; const earned = []; let tier2 = 0, top = 0;
      for (let i = 0; i < N; i++) { able(); startHustle(G, d.id, picks); let e = 0; for (let y = 0; y < 10; y++) year(d.id, i % 2); const h = hustleOf(G, d.id); e = h.earned; if (h.office >= 1 || hustleTier(d, h) >= 2) tier2++; if (h.office >= 4 || hustleTier(d, h) >= 4) top++; earned.push(e / 10); if (!isFinite(e) || !isFinite(G.person.money)) out.bad.push('numbers ' + d.id); }
      earned.sort((a, b) => a - b); out.rate[d.id] = [Math.round(tier2 / N * 100), Math.round(top / N * 100), Math.round(earned[N >> 1] / 1000), Math.round(earned[Math.floor(N * 0.95)] / 1000)];
    }
    // Limits.
    able(); for (const id of ['author', 'music', 'creator', 'gems']) startHustle(G, id, {}); out.fifth = startHustle(G, 'actor', {}).ok === true; out.one = G.person.hustles.list.filter(h => !h.paused).length === 1; G.person.hustles.list.pop(); G.person.hustles.list.forEach(h => { h.paused = false; }); out.hours = weekHours(G) === 67;
    const s0 = G.person.stats.stress; SYSTEMS.find(x => x.id === 'hustles').year(G); out.tired = G.person.stats.stress >= s0;
    G.person.prison = { yearsLeft: 2, total: 2, reason: 'x' }; SYSTEMS.find(x => x.id === 'hustles').year(G); out.prison = hustleOf(G, 'music').paused && !hustleOf(G, 'author').paused;
    able(); startHustle(G, 'startup', { field: 'ai', money: 'angel' }); const h = hustleOf(G, 'startup'); out.angel = h.stake === 88; h.crowd = 5000; const m = G.person.money; ACTS.hustle_exit(G, 'startup'); out.exit = G.person.money > m && !hustleOf(G, 'startup');
    const old = newLife({}); delete old.person.hustles; migrate(old); out.old = !!old.person.hustles;
    able(); TAB = 'hustles'; HUSTLE_OPEN = null; render(); return out;
  });
  console.log('B7:', JSON.stringify(r));
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 8).join(', '));
  if (r.count !== 14) fail('14 hustles');
  for (const k of ['one', 'fifth', 'hours', 'tired', 'prison', 'angel', 'exit', 'old']) if (!r[k]) fail(k);
  for (const [k, v] of Object.entries(r.rate)) { if (v[1] > 12) fail(`${k}: ${v[1]}% reach the top in ten years`); if (v[2] > 140) fail(`${k}: median ${v[2]}k a year is too easy`); if (v[0] < 5) fail(`${k}: only ${v[0]}% get anywhere`); }
  await page.click('.opt:has-text("Author")');
  await page.click('#popup-root .opt:has-text("Crime")');
  await page.click('#popup-root .opt:has-text("Begin")');
  await page.click('#popup-root .close');
  await page.click('.career-tabs .chip:has-text("Your own")'); await page.click('.opt:has-text("Start a new book")');
  if (!(await page.evaluate(() => hustleOf(G, 'author').work))) fail('starting a book through clicks');
};
