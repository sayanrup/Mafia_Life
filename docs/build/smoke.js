// Smoke test for Second Chance. Usage: node docs/build/smoke.js <baseUrl> <oldSaveFixture.json> [extra-checks.js]
// 1) Real UI walk-through  2) every tab renders  3) 40 random full lives
// 4) an old save loads and plays  5) optional phase-specific checks
const { chromium } = require('playwright');
const fs = require('fs');
const [base, fixturePath, extraPath] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => { window.UNFOLD = true; }); // sections open, so tests can press what is inside
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  const fail = msg => { console.log('FAIL: ' + msg); process.exitCode = 1; };

  await page.goto(base + '/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 1) Real UI
  await page.click('text=Start a random life');
  for (let i = 0; i < 20; i++) {
    if (await page.$('#modal-root')) { await page.click('#modal-root .choices button >> nth=0'); continue; }
    if (await page.$('#banner-root')) { await page.click('#banner-root .close'); continue; }
    if (await page.$('#popup-root')) { await page.keyboard.press('Escape'); continue; }
    await page.click('.age-btn');
  }
  for (let i = 0; i < 12; i++) {
    if (await page.$('#modal-root')) await page.click('#modal-root .choices button >> nth=0');
    else if (await page.$('#banner-root')) await page.click('#banner-root .close');
    else if (await page.$('#popup-root')) await page.keyboard.press('Escape');
    else break;
  }
  // 2) Every tab through the nav bar
  const tabs = await page.$$eval('.bottom-nav .nav-btn', bs => bs.map(b => b.querySelector('.nav-label').textContent.trim()));
  for (const t of tabs) {
    if (t === 'Crime') continue;
    await page.click(`.bottom-nav .nav-btn:has(.nav-label:text-is("${t}"))`);
    const html = await page.innerHTML('.content');
    if (html.trim().length < 20) fail(`tab ${t} rendered empty`);
  }
  console.log('Tabs:', tabs.join(', '));

  // 3) Random lives
  // In batches of four, so that the browser can clear old screens away between them.
  const stats = { deaths: [], events: {}, jailed: 0, actions: 0, acts: 0 };
  for (let batch = 0; batch < 10; batch++) {
  const part = await page.evaluate(() => {
    const out = { deaths: [], events: {}, jailed: 0, actions: 0 };
    for (let life = 0; life < 4; life++) {
      G = newLife({});
      let guard = 0;
      while (G.person.alive && guard++ < 400) {
        for (const a of availableActivities(G)) if (Math.random() < 0.4) { if (doActivity(G, a.id).ok) out.actions++; }
        for (const n of G.people.filter(x => x.alive)) {
          const acts = personActions(G, n);
          if (acts.length && Math.random() < 0.3) doPersonAction(G, n.id, acts[Math.floor(Math.random() * acts.length)].id);
        }
        if (!G.person.job && G.jobBoard.length && Math.random() < 0.6) applyForJob(G, Math.floor(Math.random() * G.jobBoard.length));
        if (G.person.age >= 18 && G.person.education.level === 'highschool' && !G.person.education.enrolled && Math.random() < 0.1) careerAction(G, 'college');
        // Later-phase systems (each call is skipped if that phase is not built yet).
        const r = Math.random;
        if (typeof lieLow === 'function' && r() < 0.1) lieLow(G);
        if (typeof startHobby === 'function' && r() < 0.3) startHobby(G, HOBBIES[Math.floor(r() * HOBBIES.length)].id);
        if (typeof dropHobby === 'function' && r() < 0.05 && G.person.hobbies.active.length) dropHobby(G, G.person.hobbies.active[0]);
        if (typeof fullCheckup === 'function' && r() < 0.2) fullCheckup(G);
        if (typeof treatCondition === 'function' && G.person.medical) for (const c of G.person.medical.conditions) if (r() < 0.5) treatCondition(G, c.id);
        if (typeof setInsurance === 'function' && G.person.age >= 18 && r() < 0.05) setInsurance(G, ['none', 'basic', 'standard', 'premium'][Math.floor(r() * 4)]);
        if (typeof timeWithEveryone === 'function' && r() < 0.2) timeWithEveryone(G, r() < 0.5 ? 'family' : 'friends');
        if (typeof deposit === 'function' && r() < 0.2) deposit(G, 0.5);
        if (typeof withdrawAll === 'function' && r() < 0.05) withdrawAll(G);
        if (typeof takeLoan === 'function' && G.person.age >= 18 && r() < 0.05) takeLoan(G, 5000);
        if (typeof buyHome === 'function' && G.person.age >= 18 && G.homeMarket && G.homeMarket.length && r() < 0.1) buyHome(G, G.homeMarket[0].id);
        if (typeof sellHome === 'function' && G.person.homes && G.person.homes.length && r() < 0.03) sellHome(G, G.person.homes[0].id);
        if (typeof toggleRent === 'function' && G.person.homes && G.person.homes.length > 1 && r() < 0.1) toggleRent(G, G.person.homes[1].id);
        if (typeof setWill === 'function' && r() < 0.05) { const kids = heirsOf(G); if (kids.length) setWill(G, kids[0].id); }
        if (typeof doSchoolAction === 'function') {
          for (const a of availableSchoolActions(G)) if (r() < 0.4 && doSchoolAction(G, a.id).ok) out.actions++;
          if (r() < 0.3) toggleClub(G, SCHOOL_CLUBS[Math.floor(r() * SCHOOL_CLUBS.length)].id);
          if (r() < 0.3) setFocus(G, SCHOOL_SUBJECTS[Math.floor(r() * SCHOOL_SUBJECTS.length)].id);
        }
        // Every popup reachable from this life: open it, then press a random open option.
        if (typeof POPUPS !== 'undefined' && !G.pendingEvent && G.person.alive) {
          const starts = [];
          if (typeof renderCareer === 'function' && G.person.age >= 15) starts.push(['promotion'], ['raise'], ['internships'], ['hours'], ['pension'], ['spec_choose'], ['colleague', Math.floor(r() * 3)]);
          if (typeof renderProperty === 'function' && G.person.age >= 18) { starts.push(['rentals'], ['agents']); for (const l of G.homeMarket.slice(0, 4)) starts.push(['listing', l.id]); for (const h of G.person.homes) starts.push(['home', h.id], ['home_reno', h.id]); }
          if (typeof renderBusiness === 'function' && G.person.age >= 18) { starts.push(['biz_new', BIZ_TYPES[Math.floor(r() * 9)].id]); for (const b of G.person.biz) starts.push(['biz_run', b.id], ['biz_money', b.id]); }
          if (typeof renderCorporate === 'function' && G.person.age >= 30 && G.person.money > 300000) { const c = corpOf(G).companies; starts.push(['company', c[Math.floor(r() * c.length)].id], ['corp_float']); }
          if (typeof renderHustles === 'function' && G.person.age >= 14) starts.push(['hustle_new', HUSTLES[Math.floor(r() * HUSTLES.length)].id, 0, {}]);
          if (typeof confirmCourse === 'function' && G.person.age >= 18) starts.push(['certificates'], ...(G.person.education.level === 'highschool' && !G.person.education.enrolled ? [['college_place']] : []), ['postgrad']);
          if (typeof renderEstate === 'function' && G.person.age >= 20) { if (r() < 0.02) G.person.money += 4000000; if (G.person.estate) { starts.push(['co_money'], ['co_homes'], ['co_staff'], ['dev_land']); for (const d of G.person.estate.devs) starts.push(['dev', d.id], ['dev', d.id], ['dev', d.id], ['dev', d.id]); } else starts.push(['co_new']); starts.push(['landlord'], ['rent_roll'], ['my_landlord']); }
          if (typeof renderHouse === 'function' && G.person.age >= 20) { if (G.house) { for (const q of ['house_season', 'house_dark', 'house_perks', 'house_office', 'house_look']) starts.push([q]); starts.push(['house_give', pick(Object.keys(GIVING))], ['house_board', pick(Object.keys(BOARDS))]); } else if (!houseBlocker(G)) starts.push(['house_new']); starts.push(['will'], ['trust']); }
          if (typeof RAISING === 'object' && G.person.age >= 18) { for (const n of G.people.filter(x => x.alive && x.role === 'child')) { ensureKid(G, n); starts.push(n.age < 18 ? ['kid_year', n.id] : ['kid_grown', n.id]); } for (const n of parents(G)) if (n.age >= 72) starts.push(['old_parent', n.id]); if (r() < 0.15) starts.push(['kid_paths']); G.nextPopup = null; }
          if (typeof renderInvest === 'function' && G.person.age >= 18) starts.push(['asset', pick(Object.keys(ASSETS))], ['asset', pick(Object.keys(ASSETS))], ['accountant'], ['abroad']);
          if (typeof CHIEFS === 'object' && G.person.job) starts.push(['chief'], ['leave']); if (typeof AFTER_WORK === 'object' && G.person.retired) starts.push(['after_work']);
          if (typeof renderMall === 'function' && G.person.age >= 5) { starts.push(['shop', pick(Object.keys(SHOPS))], ['pet_shop'], ['licences']); if (G.person.age >= 16) starts.push(['dealer', pick(Object.values(CARS)).kind]); for (const g of G.person.garage) starts.push(['car', g.uid]); for (const x of G.person.pets) starts.push(['pet', x.uid]); for (const b of G.person.bag.slice(0, 2)) starts.push(['thing', b.uid]); }
          if (typeof renderLove === 'function' && G.person.age >= 18) { starts.push(['meet'], ['meet'], ['app']); for (const q of G.person.prospects) starts.push(['prospect', q.uid], ['prospect', q.uid]); for (const n of G.people.filter(x => x.alive)) { if (n.role === 'partner') starts.push(n.engaged ? ['wedding', n.id] : ['ring', n.id]); if (n.role === 'spouse' && r() < 0.05) starts.push(['part', n.id]); } }
          if (typeof renderTravel === 'function' && G.person.age >= 13) { starts.push(['account_new', pick(Object.keys(PLATFORMS))]); for (const id of Object.keys(G.person.social.accounts)) starts.push(['account', id], ['account', id]); if (G.person.age >= 18) { starts.push(['trips', pick(['home'].concat(Object.keys(COUNTRIES)))], ['tongues'], ['move']); if (r() < 0.2 && !(G.person.travel.passport >= G.year)) ACTS.passport(G); } G.nextPopup = null; }
          if (typeof renderStreets === 'function' && G.person.age >= 14 && !G.person.law.case) { if (r() < 0.1) starts.push(['targets'], ['targets']); if (G.person.age >= 18) starts.push(['crew_add']); for (const c of G.person.under.crew) starts.push(['crew', c.id]); if (G.person.prison) for (const k of Object.keys(INSIDE_ACTS)) if (r() < 0.2 && G.person.prison) { const x = ACTS.inside(G, k); if (x && x.popup) starts.push([x.popup]); } }
          if (typeof renderSport === 'function' && !G.person.prison) { if (r() < 0.1) starts.push(['sport_new']); const x = G.person.sport; if (x) { if (x.offer) starts.push(['sport_offer']); if (r() < 0.05) starts.push(['sport_end']); for (const k of Object.keys(TRAIN_ACTS)) if (r() < 0.3) ACTS.sport_train(G, k); if (r() < 0.6 && ACTS.sport_season(G)) starts.push(['season']); if (x.role === 'coach') ACTS.coach_year(G, 'kind'); if (!cupBlock(G)) starts.push(['cup']); } }
          if (typeof renderCrown === 'function' && isRoyal(G) && !G.person.prison) { for (const k of Object.keys(DUTIES)) if (r() < 0.3) ACTS.duty(G, k); for (const k of Object.keys(SECRETS)) if (r() < 0.2) ACTS.royal_secret(G, k); if (r() < 0.02) starts.push(['royal_leave']); }
          if (typeof CLUB_ACTS !== 'undefined') for (const c of G.person.school.clubs) if (inClub(G, c)) { starts.push(['club', c]); if (c === 'drama') starts.push(['club_play']); }
          if (typeof HUNTS !== 'undefined' && !G.person.prison) { for (const k of Object.keys(HUNTS)) if (r() < 0.15) ACTS.hunt(G, k); G.person.offers.forEach((o, i) => starts.push(['offer', i])); if (r() < 0.05) ACTS.gig_start(G, pick(Object.keys(GIGS))); }
          if (typeof HIRED !== 'undefined' && !G.person.prison) { for (const h of G.person.hustles.list) { starts.push(['openings', h.id]); if (h.yes.length) starts.push(['hired_yes', h.id]); for (const j of h.jobs) starts.push(['hired_year', h.id, j.id]); } const q = G.person.prod; if (q) { for (const x of q.scripts) if (r() < 0.2) starts.push(['prod_make', x.id]); for (const f of q.films) starts.push(['prod_film', f.id]); } }
          if (typeof BIZ_DECISIONS !== 'undefined') for (const b of G.person.biz) { if (b.ask) starts.push(['biz_ask', b.id]); starts.push(['team_hire', b.id], ['biz_stock', b.id]); for (const w of b.team) if (r() < 0.3) starts.push(['team_one', b.id, w.id]); }
          if (typeof SOCIAL_ACTS !== 'undefined' && !G.person.prison) { for (const k of Object.keys(SOCIAL_ACTS)) if (r() < 0.15) ACTS.social(G, k); if (Object.keys(G.person.social.accounts).length) starts.push(['collab']); if (G.person.age >= 18) starts.push(['accountant'], ['tax_style'], ['bank_card'], ['bank_term'], ['bank_loan'], ['broker'], ['news']); starts.push(['bank_move', 'savings']); }
          if (typeof SPORT_SHARED !== 'undefined' && G.person.sport && !G.person.prison) { if (r() < 0.3) starts.push(['sport_raise']); if (r() < 0.1) ACTS.sport_move(G); if (r() < 0.1) ACTS.sport_longer(G); if (r() < 0.1) ACTS.sport_agent(G); starts.push(['sport_market'], ['sport_table']); }
          if (typeof salesOf !== 'undefined' && G.person.age >= 18 && !G.person.prison) { for (const x of salesOf(G)) if (r() < 0.15) starts.push(['sale', x.id]); for (const b of G.person.biz) { starts.push(['rounds', b.id]); for (const k of Object.keys(PREP)) if (r() < 0.2) ACTS.ipo_prep(G, b.id, k); if (!floatBlocker(b)) starts.push(['ipo_price', b.id, 20]); if (b.pub) { for (const k of Object.keys(PUB_ACTS)) if (r() < 0.2) ACTS.pub_do(G, b.id, k); if (b.pub.bid) starts.push(['pub_bid', b.id]); } } if (r() < 0.3) { for (const c of controlled(G)) starts.push(['corp_moves', c.id]); starts.push(['company', pick(corpOf(G).companies).id]); } }
          if (typeof MOTIONS !== 'undefined') for (const b of G.person.biz) { if (b.listed) { boardOf(b); starts.push(['board_dir', b.id], ['board_motion', b.id], ['board_shares', b.id]); if (b.board.others[0]) starts.push(['director', b.id, b.board.others[0].id]); } else if (!floatBlocker(b)) starts.push(['ipo_size', b.id]); }
          if (typeof VISIONS !== 'undefined') for (const b of G.person.biz) if (managerOf(b)) starts.push(['vision', b.id]);
          if (typeof DEALS !== 'undefined' && !G.person.prison && G.person.social) { for (const d of offersOf(G)) starts.push(['brand', d.id]); if (Object.keys(G.person.social.accounts).length > 1) starts.push(['cross_from']); if (G.house && G.house.office) { if (r() < 0.2) ACTS.staff_doctor(G); if (r() < 0.2) ACTS.staff_books(G); starts.push([staffOf(G).ceo ? 'ceo' : 'ceo_hire']); } }
          if (typeof ROUTINE !== 'undefined' && !G.person.prison && r() < 0.25) { starts.push(['routine', pick(['diet', 'move', 'sleep'])]); if (G.person.age >= 6) { const h = pick(HOBBIES); ACTS.hobby_start(G, h.id); if (G.person.hobbies.active[0]) starts.push(['hobby', G.person.hobbies.active[0]]); } if (G.person.age >= 18) starts.push(['trust'], ['heir_pick'], ['gifts'], ['life_cover'], ['push']); }
          if (typeof LIVING !== 'undefined' && G.person.age >= 18 && r() < 0.1) starts.push(['living']);
          if (typeof STAR_MOMENTS !== 'undefined' && !G.person.prison) for (const id of ['music', 'actor']) if (hustleOf(G, id)) { starts.push(['star_moment', id]); if (id === 'music') { starts.push(['mus_new', 'single'], ['mus_new', 'ep'], ['mus_live'], ['mus_live'], ['mus_video'], ['mus_label'], ['mus_sound']); if (r() < 0.2) ACTS.mus_push(G); } else { starts.push(['act_genre'], ['openings', 'actor', pick(Object.keys(CASTING))]); if (r() < 0.3) ACTS.act_press(G); } }
          if (typeof AGE_RANGES !== 'undefined' && G.person.age >= 18 && !G.person.prison) { if (r() < 0.2) starts.push(['app_home'], ['app_ages']); const eng = partnerOf(G); if (eng && eng.engaged) starts.push(['prenup', eng.id]); }
          if (typeof renderOutfit === 'function' && G.person.age >= 14 && !G.person.prison && !G.person.law.case) {
            const m = G.person.mob; for (const g of m.gigs) starts.push(['gig', g]);
            if (G.person.age >= 16 && !m.out && r() < 0.2) starts.push(['mob_join'], ['mob_join'], ['mob_join']);
            if (m.out || m.rackets.length) { starts.push(['mob_orders'], ['mob_hire'], ['rackets_new'], ['rackets_new']); ACTS.mob_up(G); ACTS.mob_lunch(G); if (r() < 0.03) starts.push(['mob_coup'], ['mob_out']); for (const x of m.men) starts.push(['mob_man', x.id]); for (const x of m.rackets) starts.push(['racket', x.id], ['racket', x.id]); if (m.turf) { starts.push(['turf', Math.floor(r() * 8)], ['turf', Math.floor(r() * 8)]); for (const g of m.gangs) starts.push(['gang', g.id]); } for (const k of Object.keys(WASHES)) if (r() < 0.3) ACTS.wash(G, k, 'all'); if (r() < 0.3) ACTS.eyes(G, pick(Object.keys(EYES))); }
          }
          for (const st of starts) {
            if (r() > 0.18 || !POPUPS[st[0]]) continue; // skips popups from later phases
            let v = st;
            for (let step = 0; step < 8 && v && G.person.alive && !G.pendingEvent; step++) {
              const pop = POPUPS[v[0]](G, ...v.slice(1));
              if (!pop) break;
              if (/undefined|NaN/.test(JSON.stringify(pop))) throw new Error('popup ' + JSON.stringify(v));
              const open = (pop.options || []).filter(o => !o.locked);
              if (!open.length || r() < 0.1) break;
              const o = open[Math.floor(r() * open.length)];
              const res = ACTS[o.act](G, ...(o.args || []));
              if (res && res.text && /undefined|NaN/.test(res.text)) throw new Error(`act ${o.act}: ${res.text}`);
              out.acts = (out.acts || 0) + 1;
              v = res && res.popup ? [res.popup].concat(res.args || []) : null;
            }
          }
          if (typeof renderBusiness === 'function') for (const b of G.person.biz.slice()) for (const a of BIZ_BY_ID[b.type].actions) if (r() < 0.4) ACTS.biz_do(G, b.id, a[0]);
          if (typeof renderHustles === 'function') for (const h of G.person.hustles.list.slice()) for (let k = 0; k < 6; k++) { const x = ['start', 'push', 'push', 'polish', 'release', 'rest'][Math.floor(r() * 6)]; ACTS.hustle_work(G, h.id, x); if (r() < 0.3) ACTS.hustle_do(G, h.id, HUSTLES_BY_ID[h.id].moves[Math.floor(r() * 4)][0]); }
          if (typeof specOf === 'function' && G.person.job) { const d = specOf(G.person.job); if (d) for (const a of d.actions) if (r() < 0.4) ACTS.spec(G, a[0]); }
          if (!isFinite(netWorth(G)) || !isFinite(G.person.debt)) throw new Error('money is not a number');
        }
        if (typeof window.PHASE_RANDOM_ACTIONS === 'function') window.PHASE_RANDOM_ACTIONS(G);
        let g2 = 0;
        while (G.pendingEvent && g2++ < 10) {
          out.events[G.pendingEvent.id] = (out.events[G.pendingEvent.id] || 0) + 1;
          const c = G.pendingEvent.choices; resolvePendingEvent(G, c[Math.floor(Math.random() * c.length)].idx);
        }
        if (G.person.prison) out.jailed++;
        ageUp(G);
        if (guard % 7 === 0) { for (const t of navTabs()) { if (t.id !== 'crime') { TAB = t.id; render(); } } TAB = 'life'; }
      }
      render();
      out.deaths.push(G.person.age);
      const heirs = heirsOf(G);
      if (heirs.length) { G = continueAsHeir(G, heirs[0].id); for (let k = 0; k < 5 && G.person.alive; k++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); ageUp(G); } render(); }
    }
    return out;
  });
  stats.deaths.push(...part.deaths); Object.assign(stats.events, part.events); for (const k of ['jailed', 'actions', 'acts']) stats[k] += part[k] || 0;
  }
  stats.deaths.sort((a, b) => a - b);
  const d = stats.deaths;
  console.log(`Random lives: median death ${d[Math.floor(d.length / 2)]}, min ${d[0]}, max ${d[d.length - 1]}, events seen ${Object.keys(stats.events).length}, actions done ${stats.actions}, prison-years ${stats.jailed}, popup choices ${stats.acts || 0}`);

  // 4) Old save loads and plays
  if (fixturePath) {
    const save = fs.readFileSync(fixturePath, 'utf8');
    await page.evaluate(sv => { localStorage.clear(); localStorage.setItem(SAVE_KEY, sv); G = null; render(); }, save);
    await page.click('text=Continue');
    const ok = await page.evaluate(() => {
      for (let i = 0; i < 5 && G.person.alive; i++) { while (G.pendingEvent) resolvePendingEvent(G, G.pendingEvent.choices[0].idx); ageUp(G); }
      for (const t of navTabs()) { if (t.id !== 'crime') { TAB = t.id; render(); } }
      TAB = 'life'; render();
      return G.person.first;
    });
    console.log('Old save loaded and played:', ok);
  }

  // 5) Phase-specific checks
  if (extraPath) {
    const extra = require(require('path').resolve(extraPath));
    await extra(page, fail);
  }

  console.log('Console errors:', errors.length, errors.slice(0, 8));
  if (errors.length) process.exitCode = 1;
  await browser.close();
})();
