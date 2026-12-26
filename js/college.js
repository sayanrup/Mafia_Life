/* ============================================================
   SECOND CHANCE - finals, college, postgraduate and certificates

   The college chain is a row of popups (place, funding, field,
   degree, confirm). Choices travel in the popup args, so backing out
   changes nothing. Only confirmCourse() touches the save.
   State: p.education gains { place, program, courseYears, yearCost,
     postgrad: [], certs: [], certNow }, p.school gains { electives,
     plan, finals: { subject: score } }
   ============================================================ */

const COLLEGE_PLACES = [
  { id: 'community', label: 'Community college', years: 2, cost: 4000, entry: 0, bonus: 0, tier: 1, desc: 'Cheap. Everybody can get in.' },
  { id: 'trade', label: 'Trade school', years: 2, cost: 6000, entry: 0, bonus: 4, tier: 1, fields: ['trades'], desc: 'Learn a practical trade.' },
  { id: 'online', label: 'The Open University', years: 3, cost: 7000, entry: 0, bonus: -3, tier: 1, evening: true, desc: 'Study at home after work. You can keep your job.' },
  { id: 'state', label: 'University of Michigan', years: 4, cost: 14000, entry: 50, bonus: 5, tier: 2, desc: 'A good, respected university.' },
  { id: 'city', label: 'New York University', years: 4, cost: 24000, entry: 68, bonus: 10, tier: 3, desc: 'A strong university. Needs good grades.' },
  { id: 'oldquad', label: 'Harvard University', years: 4, cost: 46000, entry: 85, bonus: 20, tier: 4, desc: 'One of the best. Needs excellent grades.' }
];
const PLACES_BY_ID = Object.fromEntries(COLLEGE_PLACES.map(x => [x.id, x]));

const STUDY_FIELDS = {
  health: { label: 'Health', needs: ['biology', 'chemistry'] },
  science: { label: 'Science', needs: ['biology|chemistry|physics'] },
  engineering: { label: 'Engineering', needs: ['physics'] },
  computing: { label: 'Computing', needs: [] },
  business: { label: 'Business', needs: [] },
  society: { label: 'Society', needs: [] },
  arts: { label: 'Arts', needs: ['art|music|drama'] },
  trades: { label: 'Trades', needs: [] }
};

const POSTGRAD = [
  { id: 'masters', label: "Master's degree", years: 1, cost: 22000, grade: 60, evening: true, desc: 'Better odds in any interview. You can keep your job.' },
  { id: 'mba', label: 'MBA', years: 2, cost: 40000, grade: 55, work: 3, evening: true, desc: 'For managers and business owners. You can keep your job.' },
  { id: 'law_school', label: 'Law school', years: 3, cost: 38000, grade: 70, desc: 'You need this to become a lawyer.' },
  { id: 'med_school', label: 'Medical school', years: 4, cost: 45000, grade: 78, major: 'medicine', desc: 'You need this to become a doctor.' },
  { id: 'vet_school', label: 'Veterinary school', years: 4, cost: 38000, grade: 72, major: 'biology', desc: 'You need this to become a vet.' },
  { id: 'dental_school', label: 'Dental school', years: 4, cost: 44000, grade: 74, major: ['biology', 'medicine'], desc: 'You need this to become a dentist.' },
  { id: 'doctorate', label: 'Doctorate', years: 4, cost: -24000, grade: 80, desc: 'Research for years. You get a small income.' }
];
const POSTGRAD_BY_ID = Object.fromEntries(POSTGRAD.map(x => [x.id, x]));

const CERTIFICATES = [
  { id: 'project', label: 'Project management', cost: 1800, smarts: 45, fields: ['office', 'tech', 'engineering'] },
  { id: 'bookkeeping', label: 'Bookkeeping', cost: 900, smarts: 40, fields: ['finance', 'office'] },
  { id: 'cloud', label: 'Cloud computing', cost: 1200, smarts: 50, fields: ['tech'] },
  { id: 'teaching', label: 'Teaching', cost: 2400, smarts: 45, fields: ['education'] },
  { id: 'realty', label: 'Real estate licence', cost: 700, smarts: 35, fields: ['property'] },
  { id: 'heavy', label: 'Heavy vehicle licence', cost: 1500, smarts: 20, fields: ['service', 'trades'] },
  { id: 'firstaid', label: 'Advanced first aid', cost: 400, smarts: 30, fields: ['health', 'public'] },
  { id: 'kitchen', label: 'Food safety', cost: 300, smarts: 20, fields: ['kitchen'] },
  { id: 'design', label: 'Design software', cost: 900, smarts: 35, fields: ['creative', 'media'] },
  { id: 'labsafe', label: 'Laboratory practice', cost: 800, smarts: 45, fields: ['science', 'health'] },
  { id: 'legal', label: 'Legal studies', cost: 1400, smarts: 45, fields: ['law', 'public'] },
  { id: 'pilot', label: 'Pilot licence', cost: 28000, smarts: 55, fields: ['aviation'] }
];
const CERTS_BY_ID = Object.fromEntries(CERTIFICATES.map(x => [x.id, x]));

/* ---------------- Electives and finals ---------------- */

const ELECTIVES = ['biology', 'chemistry', 'physics', 'history', 'geography', 'art', 'music', 'drama', 'computing', 'commerce', 'languages', 'pe'];

const pickElective = {
  id: 'pick_elective', milestone: true,
  title: s => `Choose your subjects (${s.person.school.electives.length + 1} of 4)`,
  text: 'English and math are fixed. These four go on your finals, and some college courses ask for them.',
  choices: ELECTIVES.map(id => ({
    label: `${SUBJECTS_BY_ID[id].label}: ${SUBJECTS_BY_ID[id].opens}`,
    cond: s => !s.person.school.electives.includes(id),
    effect: s => {
      const list = s.person.school.electives;
      list.push(id);
      if (list.length < 4) { s.eventQueue.unshift('pick_elective'); return ''; }
      s.person.school.subjects = {};
      updateSubjects(s);
      return `Your subjects are set: ${list.map(x => SUBJECTS_BY_ID[x].label).join(', ')}, plus English and math.`;
    }
  }))
};

const FINALS_PLANS = {
  steady: { label: 'A little every day', bonus: 12, fx: { stress: 6 }, text: 'You made a timetable and, against all history, followed it.' },
  cram: { label: 'Cram at the end', bonus: 6, fx: { stress: 12, health: -2 }, text: 'You learned a year of biology between Thursday and Sunday.' },
  tutor: { label: 'Pay a tutor ($800)', bonus: 16, fx: { stress: 4 }, cost: 800, text: 'Your tutor sighed a lot, but it worked.' },
  wing: { label: 'Do not prepare', bonus: 0, fx: { happiness: 4 }, text: 'You decided the exams would mostly be about confidence.' }
};
const finalsPlan = {
  id: 'finals_plan', milestone: true,
  title: 'Finals are coming',
  text: s => `Six subjects in one hot week. Your average is ${gradeLetter(s.person.education.grades)}. How will you prepare?`,
  choices: Object.entries(FINALS_PLANS).map(([id, f]) => ({
    label: f.label,
    cond: s => !f.cost || s.person.money >= f.cost || s.familyWealth >= 20000,
    effect: s => {
      if (f.cost && s.person.money >= f.cost) s.person.money -= f.cost;
      s.person.school.plan = id;
      adjust(s, f.fx);
      return f.text;
    }
  }))
};

function sitFinals(s) {
  const p = s.person;
  const plan = FINALS_PLANS[p.school.plan] || FINALS_PLANS.wing;
  const out = {};
  for (const sub of subjectList(p)) {
    const mark = p.school.subjects[sub.id] === undefined ? p.education.grades : p.school.subjects[sub.id];
    out[sub.id] = clamp(Math.round(mark * 0.7 + p.stats[sub.stat] * 0.2 + plan.bonus + rand(-8, 8)), 0, 100);
  }
  p.school.finals = out;
  const passes = Object.values(out).filter(x => x >= 45).length;
  p.education.grades = clamp(Math.round(p.education.grades * 0.4 + Object.values(out).reduce((a, b) => a + b, 0) / Object.keys(out).length * 0.6), 0, 100);
  return passes;
}
const finalsResults = {
  id: 'finals_results', milestone: true,
  title: 'Results day',
  text: s => `You open the envelope in the kitchen. ${Object.entries(s.person.school.finals || {}).map(([id, v]) => `${SUBJECTS_BY_ID[id].label} ${gradeLetter(v)}`).join(', ')}. Overall: ${gradeLetter(s.person.education.grades)}.`,
  choices: [
    { label: 'Show everyone', effect: s => { const good = s.person.education.grades >= 65; adjust(s, { happiness: good ? 8 : -3 }); parents(s).forEach(n => adjustCloseness(n, good ? 4 : 1)); return good ? 'The envelope went up on the fridge and stayed there for years.' : 'They said the right things, one after another.'; } },
    { label: 'Fold it up and go for a walk', effect: s => { adjust(s, { stress: -6 }); return 'You walked until the streetlights came on. It was only a piece of paper.'; } }
  ]
};
for (const e of [pickElective, finalsPlan, finalsResults]) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- Paying for it ---------------- */

const SCHOLARSHIPS = {
  merit: { label: 'Merit scholarship', pct: 50, need: 'grade B or better', ok: s => s.person.education.grades >= 80 },
  sports: { label: 'Sports scholarship', pct: 60, need: 'Fitness 75', ok: s => s.person.stats.fitness >= 75 },
  arts: { label: 'Arts scholarship', pct: 50, need: 'Creative 75', ok: s => s.person.stats.creative >= 75 },
  need: { label: 'Hardship grant', pct: 70, need: 'a low-income family and grade D', ok: s => s.familyWealth < 20000 && s.person.education.grades >= 55 }
};
function parentShare(s) {
  const list = parents(s);
  if (!list.length || s.person.age > 25) return 0;
  const bond = list.reduce((t, n) => t + n.closeness, 0) / list.length;
  const reach = s.familyWealth >= 100000 ? 60 : s.familyWealth >= 25000 ? 25 : 0;
  return Math.round(reach * bond / 100);
}
function fundingFor(s, cost, aid) {
  const grant = aid && SCHOLARSHIPS[aid] ? SCHOLARSHIPS[aid].pct : 0;
  const family = Math.min(100 - grant, parentShare(s));
  const mine = 100 - grant - family;
  return { grant: Math.round(cost * grant / 100), family: Math.round(cost * family / 100), loan: cost - Math.round(cost * grant / 100) - Math.round(cost * family / 100), minePct: mine };
}

/* ---------------- The chain ---------------- */

function majorBlocker(s, m) {
  const p = s.person;
  if (m.minSmarts && p.stats.smarts < m.minSmarts) return `Needs Smarts ${m.minSmarts}. You have ${Math.round(p.stats.smarts)}.`;
  const field = STUDY_FIELDS[m.field];
  const finals = p.school && p.school.finals;
  if (!finals || p.age > 24) return null; // mature students are judged on Smarts alone
  for (const need of field.needs) {
    const options = need.split('|');
    if (!options.some(o => finals[o] >= 45)) return `Needs a pass in ${options.map(o => SUBJECTS_BY_ID[o].label.toLowerCase()).join(' or ')}.`;
  }
  return null;
}
function placeBlocker(s, pl) {
  const g = Math.round(s.person.education.grades);
  return pl.entry > g ? `Needs an average of ${pl.entry}. Yours is ${g}.` : null;
}
function majorsAt(placeId) {
  const pl = PLACES_BY_ID[placeId];
  return MAJORS.filter(m => pl.fields ? pl.fields.includes(m.field) : m.field !== 'trades' && (pl.tier > 1 || !['medicine', 'law', 'aerospace'].includes(m.id)));
}
function jobsFor(majorId) {
  return CAREERS.filter(c => (c.majors || c.course || []).includes(majorId)).slice(0, 4);
}

// People with a full-time job choose nights or online first; day classes are not on offer.
const studyWish = s => (worksFull(s) ? s.person.education.wish || null : null);
const wishWord = s => ({ night: 'Night classes: one year longer, and you keep your job. ', online: 'Online: marks a little lower, and you keep your job. ' }[studyWish(s)] || '');
registerPopup('study_when', s => ({ title: 'You work full time', icon: '🎒', text: 'So it is nights, or online. Day classes are only for people without a full-time job.', options: [
  { label: 'Night school', icon: '🌙', desc: 'Keep your job. After work, four evenings a week.', fx: [['One year longer', 'down'], ['Stress', 'down']], act: 'study_wish', args: ['night'] }, { label: 'Online', icon: '💻', desc: 'Keep your job. Study at home.', fx: [['Marks a little lower', 'down']], act: 'study_wish', args: ['online'] }, { label: 'Day classes', icon: '☀️', act: 'study_wish', args: ['day'], locked: 'You work full time. Leave your job first (Work, Jobs and hustles).' }], close: 'Not now' }));
registerAct('study_wish', (s, m) => { if (!['night', 'online'].includes(m)) return null; s.person.education.wish = m; return { popup: 'college_place', args: [true] }; });
registerPopup('college_place', (s, chosen) => (worksFull(s) && !chosen ? POPUPS.study_when(s) : {
  title: 'Choose a place',
  text: `${wishWord(s)}Your average is ${Math.round(s.person.education.grades)} (${gradeLetter(s.person.education.grades)}). ${worksFull(s) ? '' : 'You can work part-time while you study.'}`,
  options: COLLEGE_PLACES.map(pl => ({
    label: pl.label, desc: pl.desc, locked: placeBlocker(s, pl),
    fx: [[`${pl.years + (studyWish(s) === 'night' && !pl.evening ? 1 : 0)} years`], [`${fmtMoney(pl.cost)} a year`, 'cost'], ...(pl.bonus > 0 ? [[`Hiring +${pl.bonus}`]] : [])],
    act: 'popup_open', args: ['college_funding', pl.id]
  })),
  close: 'Not now'
}));
registerPopup('college_funding', (s, place) => {
  const pl = PLACES_BY_ID[place];
  const tried = usedThisYear(s, 'aid');
  const line = aid => { const f = fundingFor(s, pl.cost, aid); return `${f.family ? `Family ${fmtMoney(f.family)}, ` : ''}${f.grant ? `grant ${fmtMoney(f.grant)}, ` : ''}loan ${fmtMoney(f.loan)} a year.`; };
  return {
    title: `Paying for ${pl.label}`, text: `${fmtMoney(pl.cost)} a year for ${pl.years} years.`,
    options: [{ label: 'Family help and a student loan', desc: line(null), act: 'popup_open', args: ['college_field', place, null] }]
      .concat(Object.entries(SCHOLARSHIPS).map(([id, a]) => ({
        label: `Apply: ${a.label}`, desc: `Covers ${a.pct}%. About a 60% chance. ${line(id)}`,
        locked: !a.ok(s) ? `Needs ${a.need}.` : tried ? 'One application a year.' : null, act: 'college_aid', args: [place, id]
      })))
      .concat([{ label: 'Choose a different place', act: 'popup_open', args: ['college_place', true] }]),
    close: 'Not now'
  };
});
registerAct('college_aid', (s, place, aid) => {
  markUsed(s, 'aid');
  const won = chance(0.6);
  return { popup: 'college_aid_result', args: [place, won ? aid : null, aid] };
});
registerPopup('college_aid_result', (s, place, won, aid) => ({
  title: won ? 'You got it' : 'Not this time',
  text: won ? `The ${SCHOLARSHIPS[aid].label.toLowerCase()} covers ${SCHOLARSHIPS[aid].pct}% of your tuition.` : 'A polite letter. There were a great many strong applicants.',
  options: [{ label: 'Carry on', act: 'popup_open', args: ['college_field', place, won] }], close: null
}));
registerPopup('college_field', (s, place, aid) => {
  const majors = majorsAt(place);
  const fields = Object.keys(STUDY_FIELDS).filter(f => majors.some(m => m.field === f));
  return {
    title: 'Choose a field', text: 'This shapes the jobs you can apply for.',
    options: fields.map(f => {
      const list = majors.filter(m => m.field === f);
      const open = list.filter(m => !majorBlocker(s, m));
      return { label: STUDY_FIELDS[f].label, desc: list.map(m => m.label).join(', '), locked: open.length ? null : majorBlocker(s, list[0]), act: 'popup_open', args: ['college_degree', place, aid, f] };
    }).concat([{ label: 'Go back', act: 'popup_open', args: ['college_funding', place] }]),
    close: 'Not now'
  };
});
registerPopup('college_degree', (s, place, aid, field) => ({
  title: `${STUDY_FIELDS[field].label} degrees`,
  options: majorsAt(place).filter(m => m.field === field).map(m => {
    const jobs = jobsFor(m.id);
    return { label: m.label, desc: jobs.length ? `Opens ${jobs.map(c => `${c.name || c.ladder[0]} (up to ${fmtMoney(c.salary[c.salary.length - 1])})`).join(', ')}.` : 'A broad degree that counts for any graduate job.',
      locked: majorBlocker(s, m), act: 'popup_open', args: ['college_confirm', place, aid, m.id] };
  }).concat([{ label: 'Choose another field', act: 'popup_open', args: ['college_field', place, aid] }]),
  close: 'Not now'
}));
registerPopup('college_confirm', (s, place, aid, major) => {
  const pl = PLACES_BY_ID[place];
  const f = fundingFor(s, pl.cost, aid);
  return {
    title: 'Ready to enrol?',
    text: `${MAJORS.find(m => m.id === major).label} at ${pl.label}, ${pl.years} years. You will borrow about ${fmtMoney(f.loan * pl.years)} in all.${worksFull(s) && !pl.evening ? ` ${wishWord(s)}` : ''}`,
    options: [{ label: 'Enrol', act: 'college_enrol', args: [place, aid, major] }, { label: 'Go back', act: 'popup_open', args: ['college_field', place, aid] }], close: 'Not now'
  };
});
registerAct('college_enrol', (s, place, aid, major, mode) => ((mode = mode || studyWish(s)), worksFull(s) && !PLACES_BY_ID[place].evening && !mode ? { popup: 'study_how', args: ['college_enrol', [place, aid, major], null] } : Object.assign({ title: 'Freshers week' }, confirmCourse(s, place, aid, major, mode))));

function confirmCourse(s, place, aid, major, mode) {
  const p = s.person;
  const e = p.education;
  const pl = PLACES_BY_ID[place];
  const m = MAJORS.find(x => x.id === major);
  if (e.level === 'none') return { ok: false, text: 'You need a high school diploma or GED first.' };
  if (e.enrolled) return { ok: false, text: "You're already enrolled." };
  if (!pl || !m || placeBlocker(s, pl) || majorBlocker(s, m)) return { ok: false, text: 'They turned you down.' };
  if (worksFull(s) && !pl.evening && !['night', 'online'].includes(mode)) mode = 'night';
  const f = fundingFor(s, pl.cost, aid);
  Object.assign(e, { enrolled: 'college', evening: !!pl.evening, program: null, place, major, collegeYears: 0, courseYears: pl.years, yearCost: f.loan, grades: clamp(Math.round(p.stats.smarts * 0.8 + 10), 20, 95) });
  if (mode && !pl.evening) studyMode(s, mode);
  e.wish = null;
  adjust(s, { happiness: 6 });
  const text = `You enrolled at ${pl.label} to study ${m.label}.`;
  log(s, text, 'milestone');
  return { ok: true, text };
}

/* ---------------- Postgraduate and certificates ---------------- */

function postgradBlocker(s, g) {
  const p = s.person;
  const e = p.education;
  if (e.level !== 'college') return 'Needs a degree.';
  if (e.postgrad.includes(g.id)) return 'You already have this.';
  const majors = g.major ? [].concat(g.major) : null;
  if (majors && !majors.includes(e.major)) return `Needs a degree in ${majors.map(id => MAJORS.find(m => m.id === id).label).join(' or ')}.`;
  if (g.work && (p.workYears || 0) < g.work) return `Needs ${g.work} years of work. You have ${p.workYears || 0}.`;
  if (e.degreeGrade < g.grade) return `Needs a degree average of ${g.grade}. Yours is ${e.degreeGrade}.`;
  return null;
}
registerPopup('postgrad', s => ({
  title: 'Keep studying',
  options: POSTGRAD.map(g => ({ label: g.label, desc: g.desc, locked: postgradBlocker(s, g), fx: [[`${g.years} year${g.years > 1 ? 's' : ''}`], [g.cost > 0 ? `${fmtMoney(g.cost)} a year` : `Paid ${fmtMoney(-g.cost)} a year`, g.cost > 0 ? 'cost' : '']], act: 'postgrad_enrol', args: [g.id] }))
}));
registerAct('postgrad_enrol', (s, id, mode) => {
  const p = s.person;
  const e = p.education;
  const g = POSTGRAD_BY_ID[id];
  if (!g || e.enrolled || postgradBlocker(s, g)) return { ok: false, text: 'Not open to you right now.' };
  if (worksFull(s) && !g.evening && !mode) return { popup: 'study_how', args: ['postgrad_enrol', [id], id] };
  Object.assign(e, { enrolled: 'college', evening: !!g.evening, program: id, collegeYears: 0, courseYears: g.years, yearCost: g.cost, grades: clamp(e.degreeGrade, 40, 95) });
  if (mode) studyMode(s, mode);
  const text = `You started your ${g.label.toLowerCase()}.`;
  log(s, text, 'milestone');
  return { ok: true, text };
});
registerPopup('certificates', s => {
  const e = s.person.education;
  return {
    title: 'Certificates', text: e.certNow ? `You are studying for ${CERTS_BY_ID[e.certNow].label.toLowerCase()}. Results come when you age up.` : 'One year of evening study. Each one helps in matching job interviews.',
    options: CERTIFICATES.map(c => ({ label: c.label, desc: `Helps in: ${c.fields.join(', ')}.`, fx: [[fmtMoney(c.cost), 'cost'], ['Stress +4', 'down']],
      locked: e.certs.includes(c.id) ? 'You have this.' : e.certNow ? 'One at a time.' : s.person.money < c.cost ? `Needs ${fmtMoney(c.cost)}. You have ${fmtMoney(s.person.money)}.` : null, act: 'cert_start', args: [c.id] }))
  };
});
registerAct('cert_start', (s, id) => {
  const c = CERTS_BY_ID[id];
  const e = s.person.education;
  if (!c || e.certNow || s.person.money < c.cost) return { ok: false, text: 'Not right now.' };
  s.person.money -= c.cost;
  e.certNow = id;
  adjust(s, { stress: 4 });
  return { ok: true, text: `You signed up for ${c.label.toLowerCase()}. Tuesday evenings are gone.` };
});

/* ---------------- Every year ---------------- */

// Called by yearSchool while enrolled in college or a postgraduate course.
function yearCollege(s) {
  const p = s.person;
  const e = p.education;
  e.collegeYears++;
  const cost = e.yearCost === undefined ? COLLEGE_TUITION : e.yearCost;
  if (cost >= 0) p.debt += cost;
  else p.money -= cost;
  driftGrades(p, 4);
  adjust(s, { smarts: rand(1, 3), stress: e.evening && p.job && !p.job.partTime ? 8 : 3 });
  if (e.collegeYears < (e.courseYears || COLLEGE_YEARS)) return;
  e.enrolled = null;
  const g = e.program ? POSTGRAD_BY_ID[e.program] : null;
  const major = MAJORS.find(m => m.id === e.major);
  if (e.grades < 40) {
    if (!g) e.major = null;
    log(s, `You failed your final year${g ? ` and left without your ${g.label.toLowerCase()}` : ' and left without a degree'}.`, 'school');
    adjust(s, { happiness: -12 });
  } else if (g) {
    e.postgrad.push(g.id);
    log(s, `You finished your ${g.label.toLowerCase()} with a ${gradeLetter(e.grades)} average.`, 'milestone');
    adjust(s, { happiness: 12, smarts: 3 });
  } else {
    e.level = 'college';
    e.degreeGrade = e.grades;
    log(s, `You graduated${e.place ? ` from ${PLACES_BY_ID[e.place].label}` : ''} with a degree in ${major ? major.label : 'General Studies'}!`, 'milestone');
    adjust(s, { happiness: 10, smarts: 3 });
  }
  e.program = null;
  e.collegeYears = 0;
}

function ensureCollege(s) {
  const e = s.person.education;
  e.postgrad = e.postgrad || [];
  e.certs = e.certs || [];
  if (e.certNow === undefined) e.certNow = null;
  if (e.program === undefined) e.program = null;
  if (e.degreeGrade === undefined) e.degreeGrade = e.level === 'college' ? Math.max(60, e.grades || 0) : 0;
  // Law and medicine used to be finished in one degree.
  if (e.level === 'college' && e.place === undefined && !e.postgrad.length) {
    if (e.major === 'law') e.postgrad.push('law_school');
    if (e.major === 'medicine') e.postgrad.push('med_school');
  }
  if (e.place === undefined) e.place = null;
  const sc = s.person.school;
  if (sc) { sc.electives = sc.electives || []; if (sc.finals === undefined) sc.finals = null; if (sc.plan === undefined) sc.plan = null; }
}
registerSystem({
  id: 'college', order: 6, init: ensureCollege, migrate: ensureCollege,
  heir: (oldS, ns) => ensureCollege(ns),
  year(s) {
    const p = s.person;
    const e = p.education;
    if (e.certNow) {
      const c = CERTS_BY_ID[e.certNow];
      e.certNow = null;
      if (statCheck(p.stats.smarts, c.smarts, 'smarts')) { e.certs.push(c.id); log(s, `You passed your ${c.label.toLowerCase()} certificate.`, 'school'); adjust(s, { happiness: 4 }); }
      else log(s, `You failed the ${c.label.toLowerCase()} exam. The fee is not refundable.`, 'school');
    }
    if (e.enrolled === 'high' && p.age === 14 && p.school.electives.length < 4) s.eventQueue.push('pick_elective');
    if (e.enrolled === 'high' && p.age === 17) s.eventQueue.push('finals_plan');
  }
});
