/* ============================================================
   SECOND CHANCE - school: school choice, subjects, clubs,
   classmates, teachers, report cards and the School tab.

   Overall grades stay in p.education.grades (0-100); this file adds
   State: p.school = { place, stage, subjects: { id: mark }, focus,
                       clubs: [id], popularity, teacher, reports: [] }
   ============================================================ */

const SCHOOL_SUBJECTS = [
  { id: 'english', label: 'English', stat: 'smarts', minAge: 5 },
  { id: 'math', label: 'Math', stat: 'smarts', minAge: 5 },
  { id: 'science', label: 'Science', stat: 'smarts', minAge: 5 },
  { id: 'history', label: 'History', stat: 'smarts', minAge: 8, opens: 'law and politics' },
  { id: 'art', label: 'Art', stat: 'creative', minAge: 5, opens: 'arts courses' },
  { id: 'music', label: 'Music', stat: 'creative', minAge: 8, opens: 'arts courses' },
  { id: 'pe', label: 'PE', stat: 'fitness', minAge: 5, opens: 'a better body' },
  { id: 'computing', label: 'Computing', stat: 'smarts', minAge: 11, opens: 'technology courses' },
  // Finals subjects, chosen at 14 (see college.js).
  { id: 'biology', label: 'Biology', stat: 'smarts', minAge: 14, elective: true, opens: 'health and science courses' },
  { id: 'chemistry', label: 'Chemistry', stat: 'smarts', minAge: 14, elective: true, opens: 'health and science courses' },
  { id: 'physics', label: 'Physics', stat: 'smarts', minAge: 14, elective: true, opens: 'engineering and science courses' },
  { id: 'geography', label: 'Geography', stat: 'smarts', minAge: 14, elective: true, opens: 'planning and environment' },
  { id: 'drama', label: 'Drama', stat: 'creative', minAge: 14, elective: true, opens: 'arts courses' },
  { id: 'commerce', label: 'Business studies', stat: 'smarts', minAge: 14, elective: true, opens: 'a head start in business' },
  { id: 'languages', label: 'Languages', stat: 'smarts', minAge: 14, elective: true, opens: 'work abroad' }
];
// Subjects taken right now: everything for your age, or English, math and four electives.
function subjectList(p) {
  const chosen = (p.school && p.school.electives) || [];
  if (p.age >= 14 && chosen.length === 4) return SCHOOL_SUBJECTS.filter(x => x.id === 'english' || x.id === 'math' || chosen.includes(x.id));
  return SCHOOL_SUBJECTS.filter(x => !x.elective && p.age >= x.minAge);
}
const SUBJECTS_BY_ID = Object.fromEntries(SCHOOL_SUBJECTS.map(x => [x.id, x]));

// minSmarts and wealth decide whether a school will take you.
const SCHOOL_PLACES = {
  public: { label: 'Public School', kind: 'Public', desc: 'Free. What you put in is what you get out.', bonus: 0, minSmarts: 0, wealth: 0, yearly: {} },
  arts: { label: 'Arts Academy', kind: 'Specialist', desc: 'Creative-focused, with entry by portfolio.', bonus: 3, minSmarts: 0, minCreative: 45, wealth: 0, yearly: { creative: 2 } },
  stem: { label: 'Science Academy', kind: 'Specialist', desc: 'Tough entry test, strong teaching.', bonus: 5, minSmarts: 55, wealth: 0, yearly: { smarts: 1, stress: 2 } },
  private: { label: 'Preparatory School', kind: 'Private', desc: 'Small classes, uniforms and connections. Your family pays.', bonus: 7, minSmarts: 0, wealth: 100000, yearly: { smarts: 1, looks: 1, stress: 1 } }
};

const SCHOOL_CLUBS = [
  { id: 'sports', label: 'Sports team', minAge: 7, effects: { fitness: 4, health: 1 }, grades: 0, popularity: 4 },
  { id: 'chess', label: 'Chess club', minAge: 7, effects: { smarts: 2 }, grades: 2, popularity: -1 },
  { id: 'science', label: 'Science club', minAge: 8, effects: { smarts: 2 }, grades: 3, popularity: 0 },
  { id: 'drama', label: 'Drama club', minAge: 7, effects: { creative: 2, happiness: 3 }, grades: 0, popularity: 2 },
  { id: 'orchestra', label: 'School orchestra', minAge: 8, effects: { creative: 3 }, grades: 1, popularity: 0 },
  { id: 'debate', label: 'Debate team', minAge: 11, effects: { smarts: 2, stress: 1 }, grades: 2, popularity: 1 },
  { id: 'council', label: 'Student council', minAge: 11, effects: { karma: 3, stress: 2 }, grades: 1, popularity: 4 },
  { id: 'volunteer', label: 'Volunteer program', minAge: 10, effects: { karma: 5, happiness: 1 }, grades: 0, popularity: 0 }
];
const CLUBS_BY_ID = Object.fromEntries(SCHOOL_CLUBS.map(c => [c.id, c]));
const MAX_CLUBS = 2;

defineActionGroup('School', { order: 8, cap: 3, desc: 'Class, teachers and classmates.' });

function freshSchool() {
  return { place: null, stage: null, subjects: {}, focus: null, clubs: [], popularity: 50, teacher: 50, reports: [], electives: [], plan: null, finals: null };
}

function schoolStage(p) {
  const e = p.education;
  if (e.enrolled === 'college') return 'College';
  if (e.enrolled === 'high') return 'High school';
  if (e.enrolled === 'primary') return p.age >= 11 ? 'Middle school' : 'Elementary school';
  return null;
}

function schoolGrade(s, amount) {
  const e = s.person.education;
  if (e.enrolled) e.grades = clamp(e.grades + amount, 0, 100);
}

function bumpSchool(s, key, amount) {
  s.person.school[key] = clamp(s.person.school[key] + amount, 0, 100);
}

/* ---------------- What you can do at school ---------------- */

const inSchool = p => p.education.enrolled === 'primary' || p.education.enrolled === 'high';
const inCollege = p => p.education.enrolled === 'college';

const SCHOOL_ACTIONS = [
  { id: 'homework', label: 'Do your homework', desc: 'Grades and Smarts up.', cond: inSchool,
    run: s => { schoolGrade(s, 5); adjust(s, { smarts: rand(1, 2), stress: 1 }); return 'You did every worksheet, even the ones nobody checks.'; } },
  { id: 'extra_help', label: 'Ask a teacher for help', desc: 'Best when your grades are low.', cond: inSchool,
    run: s => { const low = s.person.education.grades < 50; schoolGrade(s, low ? 9 : 4); bumpSchool(s, 'teacher', 8); adjust(s, { smarts: rand(1, 2) }); return low ? 'Your teacher stayed late and went back to the beginning. It finally made sense.' : 'Your teacher showed you a shortcut that is not in the book.'; } },
  { id: 'speak_up', label: 'Speak up in class', desc: 'Teachers like you more. Classmates may not.', cond: inSchool,
    run: s => { bumpSchool(s, 'teacher', 6); bumpSchool(s, 'popularity', -2); schoolGrade(s, 3); adjust(s, { smarts: 1 }); return 'You put your hand up so often that your arm got tired.'; } },
  { id: 'study_buddy', label: 'Study with classmates', desc: 'Smarts, grades and popularity.', cond: p => inSchool(p) && p.age >= 8,
    run: s => { schoolGrade(s, 3); bumpSchool(s, 'popularity', 3); adjust(s, { smarts: 1, happiness: 2 }); return 'Half the time was spent studying. That was enough.'; } },
  { id: 'classmate', label: 'Befriend a classmate', desc: 'Easier when you are popular.', cond: inSchool,
    run: s => {
      const p = s.person;
      if (!statCheck((p.school.popularity + p.stats.happiness) / 2, 40, 'happiness')) return 'You sat with someone new at lunch. Neither of you knew what to say.';
      const f = addPerson(s, 'friend', { age: p.age, closeness: 55 });
      bumpSchool(s, 'popularity', 3); adjust(s, { happiness: 4 });
      return `You and ${f.first} swapped lunches and have been friends ever since.`;
    } },
  { id: 'recess', label: 'Play at recess', desc: 'Fitness, happiness and popularity.', cond: p => inSchool(p) && p.age <= 13,
    run: s => { adjust(s, { fitness: 2, happiness: 4, stress: -3 }); bumpSchool(s, 'popularity', 4); return 'You ran until the bell and came back in with grass stains.'; } },
  { id: 'popular_table', label: 'Sit at the popular table', desc: 'You may become popular, or be laughed at.', cond: p => inSchool(p) && p.age >= 11,
    run: s => { if (statCheck((s.person.stats.looks + s.person.school.popularity) / 2, 50, 'looks')) { bumpSchool(s, 'popularity', 12); adjust(s, { happiness: 5 }); return 'Someone moved their bag so you could sit down.'; } bumpSchool(s, 'popularity', -5); adjust(s, { happiness: -4 }); return 'The table went quiet. You ate very quickly.'; } },
  { id: 'clown', label: 'Be the class clown', desc: 'Popularity up, teachers annoyed.', cond: inSchool,
    run: s => { bumpSchool(s, 'popularity', 9); bumpSchool(s, 'teacher', -10); schoolGrade(s, -4); adjust(s, { happiness: 5 }); return 'The whole class laughed. Your teacher wrote something down.'; } },
  { id: 'lecture', label: 'Go to every lecture', desc: 'Better grades.', cond: inCollege,
    run: s => { schoolGrade(s, 6); adjust(s, { smarts: rand(1, 3), stress: 2 }); return 'You showed up all year. You had the notes everyone wanted.'; } },
  { id: 'office_hours', label: 'Visit office hours', desc: 'Grades up, and a professor who knows your name.', cond: inCollege,
    run: s => { schoolGrade(s, 5); bumpSchool(s, 'teacher', 10); adjust(s, { smarts: rand(1, 2) }); return 'Your professor lent you a book and asked what you thought of it.'; } },
  { id: 'society', label: 'Join a campus society', desc: 'Meet people, relax a little.', cond: inCollege,
    run: s => { bumpSchool(s, 'popularity', 6); adjust(s, { happiness: 5, stress: -4 }); if (chance(0.5)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-1, 2), 18, 99), closeness: 55 }); return `You joined a society and met ${f.first}.`; } return 'You joined three societies and went to one.'; } },
  { id: 'scholarship', label: 'Apply for a scholarship', desc: 'Needs good grades. Pays $5,000 off your debt.', cond: p => inCollege(p) && p.debt > 0,
    run: s => { if (s.person.education.grades >= 70 && chance(0.6)) { adjust(s, { debt: -5000, happiness: 5 }); return 'You won a scholarship. $5,000 came off your student debt.'; } return 'They thanked you for applying and picked somebody else.'; } }
];

function availableSchoolActions(s) {
  if (!s.person.alive || s.person.prison) return [];
  return SCHOOL_ACTIONS.filter(a => a.cond(s.person));
}

function doSchoolAction(s, id) {
  const a = availableSchoolActions(s).find(x => x.id === id);
  if (!a) return { ok: false, text: "You can't do that right now." };
  const key = 'school_' + id;
  if (usedThisYear(s, key)) return { ok: false, text: "You've already done that this year." };
  if (groupFull(s, 'School')) return { ok: false, text: `You've used all ${groupCap('School')} school actions this year. Age up to do more.` };
  markUsed(s, key);
  s.groupUsed.School = groupUsedCount(s, 'School') + 1;
  const before = effectSnapshot(s);
  const text = a.run(s);
  log(s, text, 'school');
  return { ok: true, text: text + effectSummary(s, before) };
}

function toggleClub(s, id) {
  const p = s.person;
  const club = CLUBS_BY_ID[id];
  if (!club || !inSchool(p) || p.prison) return { ok: false, text: 'Clubs are for students.' };
  if (p.school.clubs.includes(id)) {
    p.school.clubs = p.school.clubs.filter(c => c !== id);
    return { ok: true, text: `You left the ${club.label.toLowerCase()}.` };
  }
  if (p.age < club.minAge) return { ok: false, text: `You can join at ${club.minAge}.` };
  if (p.school.clubs.length >= MAX_CLUBS) return { ok: false, text: `You can be in ${MAX_CLUBS} clubs at a time.` };
  p.school.clubs.push(id);
  const text = `You joined the ${club.label.toLowerCase()}.`;
  log(s, text, 'school');
  return { ok: true, text };
}

function setFocus(s, id) {
  const p = s.person;
  if (!SUBJECTS_BY_ID[id] || !inSchool(p)) return { ok: false, text: 'Not available.' };
  p.school.focus = p.school.focus === id ? null : id;
  return { ok: true, text: p.school.focus ? `You'll put extra effort into ${SUBJECTS_BY_ID[id].label} this year.` : 'No focus subject this year.' };
}

/* ---------------- Choosing a school ---------------- */

function schoolBlocker(s, id) {
  const place = SCHOOL_PLACES[id];
  const st = s.person.stats;
  if (st.smarts < place.minSmarts) return `needs Smarts ${place.minSmarts}`;
  if (place.minCreative && st.creative < place.minCreative) return `needs Creative ${place.minCreative}`;
  if (s.familyWealth < place.wealth) return "your family can't afford it";
  return null;
}

function choosePlace(s, id) {
  const p = s.person;
  const place = SCHOOL_PLACES[id];
  p.school.place = id;
  p.school.stage = schoolStage(p);
  return `You enrolled at the ${place.label.toLowerCase()}. ${place.desc}`;
}

const SCHOOL_CHOICE_EVENT = {
  id: 'choose_school', milestone: true,
  title: s => `Choose your ${(schoolStage(s.person) || 'school').toLowerCase()}`,
  text: s => {
    const shut = Object.keys(SCHOOL_PLACES).filter(id => schoolBlocker(s, id));
    return 'Your family sits down with the brochures.' + (shut.length ? ` Not open to you: ${shut.map(id => `${SCHOOL_PLACES[id].label} (${schoolBlocker(s, id)})`).join(', ')}.` : '');
  },
  choices: Object.keys(SCHOOL_PLACES).map(id => ({
    label: `${SCHOOL_PLACES[id].label}: ${SCHOOL_PLACES[id].desc}`,
    cond: s => !schoolBlocker(s, id),
    effect: s => choosePlace(s, id)
  }))
};
EVENTS.push(SCHOOL_CHOICE_EVENT);
EVENTS_BY_ID[SCHOOL_CHOICE_EVENT.id] = SCHOOL_CHOICE_EVENT;

/* ---------------- Every year ---------------- */

function updateSubjects(s) {
  const p = s.person;
  const sc = p.school;
  for (const sub of subjectList(p)) {
    const target = p.education.grades * 0.6 + p.stats[sub.stat] * 0.4 + (sc.focus === sub.id ? 15 : 0);
    const now = sc.subjects[sub.id];
    sc.subjects[sub.id] = clamp(Math.round(now === undefined ? target + rand(-8, 8) : now + (target - now) * 0.5 + rand(-4, 4)), 0, 100);
  }
}

function yearSchoolLife(s) {
  const p = s.person;
  const sc = p.school;
  if (p.prison) return;
  if (!inSchool(p)) { sc.clubs = []; sc.focus = null; if (!inCollege(p)) sc.stage = null; return; }

  const stage = schoolStage(p);
  if (sc.stage !== stage) {
    sc.stage = stage;
    if (!sc.place) sc.place = 'public';
    if ([5, 11, 14].includes(p.age)) s.eventQueue.unshift('choose_school');
  }
  const place = SCHOOL_PLACES[sc.place] || SCHOOL_PLACES.public;
  adjust(s, place.yearly);
  schoolGrade(s, Math.round(place.bonus / 2));
  for (const id of sc.clubs) {
    const club = CLUBS_BY_ID[id];
    if (!club) continue;
    adjust(s, club.effects);
    schoolGrade(s, club.grades);
    bumpSchool(s, 'popularity', club.popularity);
  }
  if (sc.focus) {
    adjust(s, { [SUBJECTS_BY_ID[sc.focus].stat]: 1 });
    schoolGrade(s, 2);
  }
  sc.popularity = clamp(Math.round(sc.popularity + (50 - sc.popularity) * 0.1), 0, 100);
  sc.teacher = clamp(Math.round(sc.teacher + (50 - sc.teacher) * 0.1), 0, 100);

  if (p.age > 5) {
    updateSubjects(s);
    const letter = gradeLetter(p.education.grades);
    const seen = SCHOOL_SUBJECTS.filter(x => sc.subjects[x.id] !== undefined).sort((a, b) => sc.subjects[b.id] - sc.subjects[a.id]);
    sc.reports.push({ age: p.age, grade: letter, best: seen[0].id, worst: seen[seen.length - 1].id });
    if (sc.reports.length > 15) sc.reports.shift();
    log(s, `Report card: ${letter} average. Best in ${seen[0].label}, weakest in ${seen[seen.length - 1].label}.`, 'school');
  } else {
    updateSubjects(s);
  }
}

// Fields a save from before this file is missing.
function ensureSchool(s) {
  const p = s.person;
  p.school = Object.assign(freshSchool(), p.school || {});
  if (inSchool(p)) {
    if (!p.school.place) p.school.place = 'public';
    if (!p.school.stage) p.school.stage = schoolStage(p);
    if (!Object.keys(p.school.subjects).length) updateSubjects(s);
  }
}

registerSystem({
  id: 'school', order: 5,
  init: ensureSchool,
  migrate: ensureSchool,
  year: yearSchoolLife,
  heir: (oldS, newS) => ensureSchool(newS)
});

/* ---------------- School tab ---------------- */

const EFFECT_LABELS = { fitness: 'Fitness', health: 'Health', smarts: 'Smarts', creative: 'Creative', happiness: 'Happiness', karma: 'Karma', stress: 'Stress', looks: 'Looks' };

function clubEffects(club) {
  const parts = Object.entries(club.effects).map(([k, v]) => `${EFFECT_LABELS[k]} ${v > 0 ? '+' : ''}${v}`);
  if (club.grades) parts.push(`Grades +${club.grades}`);
  return parts.join(', ') + ' a year';
}

function educationButtons(p) {
  const btn = (act, label) => usedThisYear(G, 'career_' + act) ? `<span class="muted small done">${label}: done</span>` : `<button onclick="uiCareer('${act}')">${label}</button>`;
  if (p.prison) return '';
  if (p.education.enrolled === 'college') return `<div class="row">${btn('drop_out', 'Drop out')}</div>`;
  if (p.age < 18 || p.education.enrolled) return '';
  if (p.education.level === 'none') return `<div class="muted small">It's never too late to go back.</div><div class="row">${btn('ged', 'Take the GED ($300)')}</div>`;
  if (p.education.level === 'highschool') return `<div class="muted small">You can apply at any age.</div><div class="row"><button onclick="uiCareer('college')">Apply to college</button></div>`;
  return `<div class="row wrap">${actBtn('Postgraduate courses', 'popup_open', ['postgrad'])}</div>`;
}

function renderSchoolTab() {
  const p = G.person;
  const e = p.education;
  const sc = p.school;
  const stage = schoolStage(p);
  const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;

  let record = kv('Stage', stage || 'Not enrolled');
  if (inSchool(p)) record += kv('School', `${SCHOOL_PLACES[sc.place].label} (${SCHOOL_PLACES[sc.place].kind})`);
  if (inCollege(p)) {
    const m = MAJORS.find(x => x.id === e.major);
    record += (e.place ? kv('Place', PLACES_BY_ID[e.place].label) : '') + kv(e.program ? 'Course' : 'Degree', e.program ? POSTGRAD_BY_ID[e.program].label : m ? m.label : 'General Studies') + kv('Year', `${e.collegeYears + 1} of ${e.courseYears || COLLEGE_YEARS}`);
  }
  if (e.enrolled) {
    record += `<div class="school-grade"><span class="grade-letter grade-${gradeLetter(e.grades)}">${gradeLetter(e.grades)}</span><div>${statBar('Overall grade', e.grades)}${statBar('Teachers', sc.teacher)}${statBar('Popularity', sc.popularity)}</div></div>`;
  }
  record += kv('Highest level', EDUCATION_LABELS[e.level]);
  if (e.postgrad.length) record += kv('Postgraduate', e.postgrad.map(x => POSTGRAD_BY_ID[x].label).join(', '));
  if (e.certs.length || e.certNow) record += kv('Certificates', e.certs.map(x => CERTS_BY_ID[x].label).concat(e.certNow ? [`${CERTS_BY_ID[e.certNow].label} (studying)`] : []).join(', '));
  if (sc.finals) record += kv('Finals', Object.entries(sc.finals).map(([id, v]) => `${SUBJECTS_BY_ID[id].label} ${gradeLetter(v)}`).join(', '));
  record += educationButtons(p);
  if (p.age >= 18 && !p.prison) record += `<div class="row wrap">${actBtn('Certificates', 'popup_open', ['certificates'])}</div>`;

  const acts = availableSchoolActions(G);
  const full = groupFull(G, 'School');
  const actHtml = acts.length ? `<div class="card"><h2>This year at school</h2>
    <div class="small ${full ? 'warn' : 'muted'}">${groupLimitLabel('School')}</div>
    ${acts.map(a => `<div class="item"><div class="item-info"><div class="item-title">${a.label}</div><div class="muted small">${a.desc}</div></div>
      ${usedThisYear(G, 'school_' + a.id) ? '<span class="muted small done">Done this year</span>' : full ? '<span class="muted small done">Limit reached</span>' : `<button onclick="uiSchool('${a.id}')">Do it</button>`}</div>`).join('')}
  </div>` : '';

  const subjects = inSchool(p) ? `<div class="card"><h2>Subjects</h2>
    <div class="muted small">Pick one to focus on this year.</div>
    ${SCHOOL_SUBJECTS.filter(x => sc.subjects[x.id] !== undefined).map(x => `<div class="item">
      <div class="item-info">${statBar(`${x.label} (${gradeLetter(sc.subjects[x.id])})`, sc.subjects[x.id])}</div>
      <button class="chip ${sc.focus === x.id ? 'chip-on' : ''}" onclick="uiFocus('${x.id}')">${sc.focus === x.id ? 'Focusing' : 'Focus'}</button></div>`).join('')}
  </div>` : '';

  const clubs = inSchool(p) ? `<div class="card"><h2>Clubs</h2>
    <div class="muted small">${sc.clubs.length}/${MAX_CLUBS} joined. Effects apply every year you stay, and each club has things to do.</div>
    ${SCHOOL_CLUBS.map(c => {
      const on = sc.clubs.includes(c.id);
      const btn = p.age < c.minAge ? `<span class="muted small">Age ${c.minAge}</span>`
        : on ? `${actBtn('What to do', 'popup_open', ['club', c.id])}<button onclick="uiClub('${c.id}')">Leave</button>`
        : sc.clubs.length >= MAX_CLUBS ? '<span class="muted small">Full</span>'
        : `<button onclick="uiClub('${c.id}')">Join</button>`;
      return `<div class="item"><div class="item-info"><div class="item-title">${c.label}${on ? ' (member)' : ''}</div><div class="muted small">${clubEffects(c)}</div></div>${btn}</div>`;
    }).join('')}
  </div>` : '';

  const reports = sc.reports.length ? `<div class="card"><h2>Report cards</h2>${sc.reports.slice().reverse().map(r =>
    kv(`Age ${r.age}`, `${r.grade} &middot; best in ${SUBJECTS_BY_ID[r.best].label}`)).join('')}</div>` : '';

  const how = worksFull(G) && !p.education.enrolled && p.education.level !== 'none' ? '<p class="small muted" style="margin-top:8px">You work full time, so you can study at night or online. You keep your job.</p>' : p.education.enrolled === 'college' && !p.education.evening ? `<div class="row">${actBtn('Change to nights or online', 'popup_open', ['study_switch'])}</div>` : '';
  return `<div class="card"><h2>Academic record</h2>${record}${how}</div>${actHtml}${subjects}${clubs}${reports}`;
}

registerTab({ id: 'school', label: 'School', order: 15, show: s => s.person.age >= 5, render: () => renderSchoolTab() });
