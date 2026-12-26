// Phase 2: growing up, conversations, finals and college.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const quiet = () => { let n = 0; while (G.pendingEvent && n++ < 20) resolvePendingEvent(G, pick(G.pendingEvent.choices).idx); };
    // Every new event, every choice, 15 times.
    for (const id of EVENTS.filter(e => e.young).map(e => e.id)) {
      const def = EVENTS_BY_ID[id];
      def.choices.forEach((c, i) => { for (let k = 0; k < 15; k++) {
        G = newLife({}); G.person.age = clamp(10, def.minAge, def.maxAge); G.person.money = 500; G.person.education.enrolled = G.person.age >= 14 ? 'high' : 'primary'; ensureSchool(G);
        if (!livingPeople(G, 'sibling').length) addPerson(G, 'sibling', { age: 9 });
        G.person.school.clubs = ['sports'];
        setPendingEvent(G, id);
        if (!G.pendingEvent.choices.some(x => x.idx === i)) continue;
        const res = resolvePendingEvent(G, i);
        if (!res || !res.text || /undefined|NaN|null/.test(res.text) || JSON.stringify(G).includes('null,"smarts"')) out.bad.push(id + ':' + i);
      } });
    }
    // Growing up normally: electives, finals and the results.
    G = newLife({}); G.familyWealth = 200000;
    while (G.person.age < 18) { G.person.stats.health = 100; G.person.alive = true; quiet(); for (const id of ['study', 'library', 'read']) doActivity(G, id); ageUp(G); if (G.person.age === 14) { quiet(); out.electives = G.person.school.electives.length; } }
    out.finals = Object.keys(G.person.school.finals || {}).length;
    out.queue = [G.pendingEvent && G.pendingEvent.id].concat(G.eventQueue);
    quiet(); out.level = G.person.education.level;
    // Walk the college chain and back out: nothing may change.
    G.person.education.level = 'highschool'; G.person.education.enrolled = null; G.nextPopup = null; G.banner = null;
    const before = JSON.stringify(G);
    openPopup('college_place'); openPopup('college_funding', 'state'); openPopup('college_field', 'state', null); openPopup('college_degree', 'state', null, 'business'); openPopup('college_confirm', 'state', null, 'business'); closePopup();
    out.untouched = JSON.stringify(G) === before;
    const f = fundingFor(G, 14000, 'merit'); out.adds = f.grant + f.family + f.loan === 14000;
    // Poor, average student can still start two places.
    const poor = newLife({ background: 'poor' }); poor.person.age = 18; poor.person.education.level = 'highschool'; poor.person.education.grades = 40; poor.person.money = 0;
    out.open = COLLEGE_PLACES.filter(x => !placeBlocker(poor, x)).length;
    // Degree, then law school.
    out.enrol = confirmCourse(G, 'community', null, 'business').ok;
    const debt = G.person.debt; for (let i = 0; i < 2; i++) { quiet(); G.person.stats.health = 100; G.person.alive = true; G.person.education.grades = 95; ageUp(G); }
    out.degree = G.person.education.level; out.borrowed = G.person.debt >= debt; G.person.education.degreeGrade = 90; quiet();
    G.nextPopup = null; G.banner = null; ACTS.postgrad_enrol(G, 'law_school');
    for (let i = 0; i < 3; i++) { quiet(); G.person.stats.health = 100; G.person.alive = true; G.person.education.grades = 95; ageUp(G); }
    out.lawyer = G.person.education.postgrad.includes('law_school');
    // Old saves: a finished law degree still counts, a 60 year old can enrol.
    const old = newLife({}); old.person.age = 30; old.person.education = { level: 'college', enrolled: null, grades: 70, major: 'law', collegeYears: 0 }; migrate(old);
    out.oldLaw = old.person.education.postgrad.includes('law_school');
    const senior = newLife({}); senior.person.age = 60; senior.person.education.level = 'highschool'; senior.person.education.grades = 60; out.senior = confirmCourse(senior, 'state', null, 'arts').ok;
    // Conversations.
    let joke = 0, listen = 0;
    for (let i = 0; i < 400; i++) { const n = { mood: 'upset', nature: pick(Object.keys(NATURES)) }; joke += talkScore(n, 'joke'); listen += talkScore(n, 'listen'); }
    out.talk = listen > joke + 800;
    for (let i = 0; i < 300; i++) {
      G = newLife({}); G.person.age = rand(4, 90); const role = pick(['mother', 'sibling', 'friend', 'spouse', 'child', 'ex']); if (['spouse', 'ex'].includes(role) && G.person.age < 18) continue; if (role === 'child' && G.person.age < 19) continue;
      const n = addPerson(G, role, { age: 30 }); const a = ACTS.talk_open(G, n.id);
      if (!a || !a.popup) { out.bad.push('talk ' + role + ' ' + G.person.age); continue; }
      const v = POPUPS.talk(G, ...a.args); if (/undefined/.test(v.text) || v.options.length !== 4) out.bad.push('talk text');
      const t = ACTS.talk_reply(G, ...v.options[0].args); if (!t.text || /undefined/.test(t.text) || n.closeness < 0 || n.closeness > 100) out.bad.push('talk reply');
    }
    // How many lives graduate?
    let grad = 0; for (let i = 0; i < 120; i++) { G = newLife({}); while (G.person.age < 18) { G.person.stats.health = 100; G.person.alive = true; G.person.prison = null; quiet(); if (Math.random() < 0.15) doActivity(G, 'study'); ageUp(G); } if (G.person.education.level === 'highschool') grad++; }
    out.grad = Math.round(grad / 1.2);
    G = newLife({}); G.person.age = 18; G.person.education.level = 'highschool'; G.person.education.grades = 70; G.nextPopup = null; G.banner = null; quiet(); G.nextPopup = null; TAB = 'school'; render();
    return out;
  });
  console.log('B2:', JSON.stringify(r));
  if (r.bad.length) fail('events or talk: ' + r.bad.slice(0, 8).join(' '));
  if (r.electives !== 4) fail('four electives at 14');
  if (r.finals !== 6) fail('six finals');
  if (!r.queue.includes('finals_results')) fail('results day');
  for (const k of ['untouched', 'adds', 'enrol', 'borrowed', 'lawyer', 'oldLaw', 'senior', 'talk']) if (!r[k]) fail(k);
  if (r.open < 2) fail('a poor average student needs options');
  if (r.degree !== 'college') fail('two year degree');
  if (r.grad < 60 || r.grad > 97) fail('graduation rate ' + r.grad + '%');
  // The chain through real clicks.
  await page.click('text=Apply to college');
  await page.click('#popup-root .opt:has-text("University of Michigan")');
  await page.click('#popup-root .opt:has-text("Family help")');
  await page.click('#popup-root .opt:has-text("Business")');
  await page.click('#popup-root .opt:not(:disabled) >> nth=0');
  await page.click('#popup-root .opt:has-text("Enrol")');
  if (!(await page.textContent('#popup-root')).includes('You enrolled')) fail('enrolment through clicks');
};
