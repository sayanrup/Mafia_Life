# Build phase 2: birth to 18, conversations, finals and college

Childhood gets real events, people can be talked to, and school leads somewhere.

**Model:** Haiku, low effort. **Steps:** 19. **Files changed:** `index.html`, `js/actions.js`, `js/college.js`, `js/data.js`, `js/events.js`, `js/events_young.js`, `js/school.js`, `js/sim.js`, `js/talk.js`, `js/ui.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- 31 new events from 3 to 17: the school play, the lunch money, a dog with no collar, the unlocked car
- Conversations with moods and natures. The same joke works on one person and hurts another
- Four finals subjects chosen at 14, a revision plan at 17, results day at 18
- College as a chain: place, funding, field, degree, confirm. 6 places, 28 degrees, 4 scholarships
- Law school, medical school, doctorates and 8 certificates

## How it is put together

- `js/college.js` keeps every choice of the chain in popup args. Only `confirmCourse` changes the save, so backing out is free.
- `js/events_young.js` uses a short helper, `young(...)`. Adding an event is one call.
- `js/talk.js` scores a reply by mood first, then nature.
- Finished law and medicine degrees in old saves still count.

## Step 2.1: Edit `js/actions.js`, line 323

FIND (starts at line 323):

~~~~js
      setPendingEvent(s, 'pick_major');
~~~~

REPLACE WITH:

~~~~js
      s.nextPopup = { id: 'college_place', args: [] };
~~~~

## Step 2.2: Edit `js/actions.js`, line 328

FIND (starts at line 328):

~~~~js
      p.education.major = null;
~~~~

REPLACE WITH:

~~~~js
      if (!p.education.program) p.education.major = null;
      p.education.program = null;
~~~~

## Step 2.3: Create `js/college.js` (365 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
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
  { id: 'community', label: 'Community college', years: 2, cost: 4000, entry: 0, bonus: 0, tier: 1, desc: 'Close to home, open to all.' },
  { id: 'trade', label: 'Trade school', years: 2, cost: 6000, entry: 0, bonus: 4, tier: 1, fields: ['trades'], desc: 'Tools in your hands from week one.' },
  { id: 'online', label: 'Online college', years: 3, cost: 7000, entry: 0, bonus: -3, tier: 1, desc: 'Study in slippers. Nobody can tell.' },
  { id: 'state', label: 'State university', years: 4, cost: 14000, entry: 50, bonus: 5, tier: 2, desc: 'Big, solid and respected.' },
  { id: 'city', label: 'City university', years: 4, cost: 24000, entry: 68, bonus: 10, tier: 3, desc: 'Strong departments, busy streets.' },
  { id: 'oldquad', label: 'Old Quad University', years: 4, cost: 46000, entry: 85, bonus: 20, tier: 4, desc: 'Ivy on the walls and doors that open.' }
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
  { id: 'masters', label: "Master's degree", years: 1, cost: 22000, grade: 60, desc: 'Deeper knowledge, better odds in any interview.' },
  { id: 'mba', label: 'MBA', years: 2, cost: 40000, grade: 55, work: 3, desc: 'For people who want to run things.' },
  { id: 'law_school', label: 'Law school', years: 3, cost: 38000, grade: 70, desc: 'The only road to being a lawyer.' },
  { id: 'med_school', label: 'Medical school', years: 4, cost: 45000, grade: 78, major: 'medicine', desc: 'The only road to being a doctor.' },
  { id: 'doctorate', label: 'Doctorate', years: 4, cost: -24000, grade: 80, desc: 'They pay you a little. You read a lot.' }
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
  wing: { label: 'Wing it', bonus: 0, fx: { happiness: 4 }, text: 'You decided the exams would mostly be about confidence.' }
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
  return CAREERS.filter(c => (c.majors || [c.major]).includes(majorId)).slice(0, 4);
}

registerPopup('college_place', s => ({
  title: 'Choose a place',
  text: `Your average is ${Math.round(s.person.education.grades)} (${gradeLetter(s.person.education.grades)}). You can work part-time while you study.`,
  options: COLLEGE_PLACES.map(pl => ({
    label: pl.label, desc: pl.desc, locked: placeBlocker(s, pl),
    fx: [[`${pl.years} years`], [`${fmtMoney(pl.cost)} a year`, 'cost'], ...(pl.bonus > 0 ? [[`Hiring +${pl.bonus}`]] : [])],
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
      .concat([{ label: 'Choose a different place', act: 'popup_open', args: ['college_place'] }]),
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
    text: `${MAJORS.find(m => m.id === major).label} at ${pl.label}, ${pl.years} years. You will borrow about ${fmtMoney(f.loan * pl.years)} in all.${s.person.job && !s.person.job.partTime ? ' You will have to leave your full-time job.' : ''}`,
    options: [{ label: 'Enrol', act: 'college_enrol', args: [place, aid, major] }, { label: 'Go back', act: 'popup_open', args: ['college_field', place, aid] }], close: 'Not now'
  };
});
registerAct('college_enrol', (s, place, aid, major) => Object.assign({ title: 'Freshers week' }, confirmCourse(s, place, aid, major)));

function confirmCourse(s, place, aid, major) {
  const p = s.person;
  const e = p.education;
  const pl = PLACES_BY_ID[place];
  const m = MAJORS.find(x => x.id === major);
  if (e.level === 'none') return { ok: false, text: 'You need a high school diploma or GED first.' };
  if (e.enrolled) return { ok: false, text: "You're already enrolled." };
  if (!pl || !m || placeBlocker(s, pl) || majorBlocker(s, m)) return { ok: false, text: 'They turned you down.' };
  if (p.job && !p.job.partTime) p.job = null;
  const f = fundingFor(s, pl.cost, aid);
  Object.assign(e, { enrolled: 'college', program: null, place, major, collegeYears: 0, courseYears: pl.years, yearCost: f.loan, grades: clamp(Math.round(p.stats.smarts * 0.8 + 10), 20, 95) });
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
  if (g.major && e.major !== g.major) return `Needs a degree in ${MAJORS.find(m => m.id === g.major).label}.`;
  if (g.work && (p.workYears || 0) < g.work) return `Needs ${g.work} years of work. You have ${p.workYears || 0}.`;
  if (e.degreeGrade < g.grade) return `Needs a degree average of ${g.grade}. Yours is ${e.degreeGrade}.`;
  return null;
}
registerPopup('postgrad', s => ({
  title: 'Keep studying',
  options: POSTGRAD.map(g => ({ label: g.label, desc: g.desc, locked: postgradBlocker(s, g), fx: [[`${g.years} year${g.years > 1 ? 's' : ''}`], [g.cost > 0 ? `${fmtMoney(g.cost)} a year` : `Paid ${fmtMoney(-g.cost)} a year`, g.cost > 0 ? 'cost' : '']], act: 'postgrad_enrol', args: [g.id] }))
}));
registerAct('postgrad_enrol', (s, id) => {
  const p = s.person;
  const e = p.education;
  const g = POSTGRAD_BY_ID[id];
  if (!g || e.enrolled || postgradBlocker(s, g)) return { ok: false, text: 'Not open to you right now.' };
  if (p.job && !p.job.partTime) p.job = null;
  Object.assign(e, { enrolled: 'college', program: id, collegeYears: 0, courseYears: g.years, yearCost: g.cost, grades: clamp(e.degreeGrade, 40, 95) });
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
  adjust(s, { smarts: rand(1, 3), stress: 3 });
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
      if (statCheck(p.stats.smarts, c.smarts)) { e.certs.push(c.id); log(s, `You passed your ${c.label.toLowerCase()} certificate.`, 'school'); adjust(s, { happiness: 4 }); }
      else log(s, `You failed the ${c.label.toLowerCase()} exam. The fee is not refundable.`, 'school');
    }
    if (e.enrolled === 'high' && p.age === 14 && p.school.electives.length < 4) s.eventQueue.push('pick_elective');
    if (e.enrolled === 'high' && p.age === 17) s.eventQueue.push('finals_plan');
  }
});
~~~~

## Step 2.4: Edit `js/data.js`, line 82

FIND (starts at line 82):

~~~~js
const MAJORS = [
  { id: 'business',  label: 'Business' },
  { id: 'cs',        label: 'Computer Science', minSmarts: 45 },
  { id: 'engineering', label: 'Engineering', minSmarts: 50 },
  { id: 'nursing',   label: 'Nursing' },
  { id: 'education', label: 'Education' },
  { id: 'medicine',  label: 'Medicine', minSmarts: 70 },
  { id: 'law',       label: 'Law', minSmarts: 60 },
  { id: 'arts',      label: 'Fine Arts' }
~~~~

REPLACE WITH:

~~~~js
// field: see STUDY_FIELDS in college.js.
const MAJORS = [
  { id: 'business',  label: 'Business', field: 'business' },
  { id: 'cs',        label: 'Computer Science', field: 'computing', minSmarts: 45 },
  { id: 'engineering', label: 'Mechanical Engineering', field: 'engineering', minSmarts: 50 },
  { id: 'nursing',   label: 'Nursing', field: 'health' },
  { id: 'education', label: 'Education', field: 'society' },
  { id: 'medicine',  label: 'Medicine', field: 'health', minSmarts: 70 },
  { id: 'law',       label: 'Law', field: 'society', minSmarts: 60 },
  { id: 'arts',      label: 'Fine Art and Design', field: 'arts' },
  { id: 'pharmacy',  label: 'Pharmacy', field: 'health', minSmarts: 55 },
  { id: 'psychology', label: 'Psychology', field: 'health', minSmarts: 45 },
  { id: 'biology',   label: 'Biology', field: 'science', minSmarts: 45 },
  { id: 'physics',   label: 'Physics', field: 'science', minSmarts: 60 },
  { id: 'environment', label: 'Environmental Science', field: 'science', minSmarts: 40 },
  { id: 'civil',     label: 'Civil Engineering', field: 'engineering', minSmarts: 50 },
  { id: 'aerospace', label: 'Aerospace Engineering', field: 'engineering', minSmarts: 65 },
  { id: 'data',      label: 'Data Science', field: 'computing', minSmarts: 55 },
  { id: 'accounting', label: 'Accounting', field: 'business', minSmarts: 40 },
  { id: 'finance',   label: 'Finance', field: 'business', minSmarts: 50 },
  { id: 'socialwork', label: 'Social Work', field: 'society' },
  { id: 'politics',  label: 'Politics', field: 'society', minSmarts: 45 },
  { id: 'journalism', label: 'Journalism', field: 'society', minSmarts: 40 },
  { id: 'music_deg', label: 'Music', field: 'arts' },
  { id: 'film',      label: 'Film', field: 'arts' },
  { id: 'architecture', label: 'Architecture', field: 'engineering', minSmarts: 50 },
  { id: 'electrics', label: 'Electrical and Plumbing', field: 'trades' },
  { id: 'culinary',  label: 'Culinary Arts', field: 'trades' },
  { id: 'building',  label: 'Building and Carpentry', field: 'trades' },
  { id: 'motor',     label: 'Motor Vehicle', field: 'trades' }
~~~~

## Step 2.5: Edit `js/events.js`, line 20

FIND (starts at line 20):

~~~~js
    text: "You've got your diploma. Everyone keeps asking what you're doing next.",
    choices: [
      { label: `Go to college (${fmtMoney(COLLEGE_TUITION)}/yr tuition)`, effect: s => { s.eventQueue.unshift('pick_major'); return 'You decided to apply to college.'; } },
~~~~

REPLACE WITH:

~~~~js
    text: "You've got your diploma. Everyone keeps asking what you are doing next.",
    choices: [
      { label: 'College or trade school', effect: s => { s.nextPopup = { id: 'college_place', args: [] }; return ''; } },
~~~~

## Step 2.6: Edit `js/events.js`, line 31

FIND (starts at line 31):

~~~~js
    choices: MAJORS.map(m => ({
~~~~

REPLACE WITH:

~~~~js
    choices: MAJORS.slice(0, 8).map(m => ({
~~~~

## Step 2.7: Create `js/events_young.js` (163 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - growing up: events from 3 to 17

   young(id, min, max, title, text, choices, opts)
   choice = [label, fx, text]                          always happens
          = [label, stat, base, fx, text, fx2, text2]  a check: win or lose
   Put the number of the stat you need in `base` (see statCheck).
   ============================================================ */

function young(id, minAge, maxAge, title, text, choices, opts) {
  const ev = Object.assign({
    id, minAge, maxAge, title, text, cooldown: 8, weight: 2, young: true,
    choices: choices.map(c => ({
      label: c[0],
      effect: s => {
        if (typeof c[1] === 'function') return c[1](s);
        if (typeof c[1] !== 'string') { adjust(s, c[1]); return c[2]; }
        const win = statCheck(s.person.stats[c[1]], c[2]);
        adjust(s, win ? c[3] : c[5]);
        return win ? c[4] : c[6];
      }
    }))
  }, opts || {});
  EVENTS.push(ev);
  EVENTS_BY_ID[id] = ev;
}
// Taking a car ends in the usual trouble when it goes wrong.
function takeTheCar(s) {
  if (statCheck(s.person.stats.crime, 40)) { adjust(s, { crime: 6, happiness: 8 }); return 'You parked it better than you found it.'; }
  adjust(s, { crime: 3, stress: 8, happiness: -6 });
  recordOffense(s, 'joyriding', 1);
  return 'A blue light came on in the mirror. The owner turned out to be a judge.';
}
const pupil = s => inSchool(s.person) && !s.person.prison;

young('imaginary_friend', 3, 6, 'Somebody else at dinner', 'You have a friend called Mr. Button. Nobody else can see him, and he is hungry.', [
  ['Set a place for him', { creative: 4, happiness: 3 }, 'Mr. Button had seconds. Your parents bought more peas.'],
  ['Blame him for the broken lamp', { karma: -2, crime: 1 }, 'Mr. Button was sent to his room. You visited him there.'],
  ['Tell him to go home', { smarts: 1, happiness: -2 }, 'He took it well. He took his hat, too.']]);
young('wall_art', 3, 6, 'The long white wall', 'There is a marker in your hand and nobody in the hall.', [
  ['Draw the whole family', { creative: 5 }, 'It was three metres long. One uncle is still there, behind the coat rack.'],
  ['Just a small line', { creative: 1, happiness: 1 }, 'The line was small. The conversation about it was not.'],
  ['Put the lid back on', { karma: 2 }, 'Nobody ever knew how close it was.']]);
young('night_light', 3, 8, 'The shape on the chair', 'It is dark, and the chair has grown shoulders.', [
  ['Go and look', 'happiness', 45, { happiness: 6 }, 'It was a coat. You told it to be more careful.', { stress: 5 }, 'It was a coat, but it took you an hour to be sure.'],
  ['Shout for a grown-up', { happiness: 2 }, 'Someone came, sat on the shoulders, and read you a story.'],
  ['Hide until morning', { stress: 4 }, 'You slept with one foot out, in case you had to run.']]);
young('not_your_dog', 4, 9, 'A dog with no collar', 'It followed you home. It has very good manners and one ear.', [
  ['Hide it in the shed', { happiness: 6, crime: 1, karma: 1 }, 'You had a dog for four days. They were excellent days.'],
  ['Put up posters', { karma: 6 }, 'An old man cried at your gate and gave you a jar of honey.'],
  ['Walk it back the way it came', { fitness: 2 }, 'You walked for an hour. The dog knew the way all along.']]);
young('first_day', 5, 6, 'A very large door', 'It is the first day of school. Everybody else seems to know where to stand.', [
  ['Hold your own hand and walk in', 'happiness', 45, { happiness: 6 }, 'You picked the peg with the whale on it. It was yours for six years.', { happiness: -3, stress: 3 }, 'You walked into the wrong class and were too polite to leave.'],
  ['Find another one who is crying', { karma: 4, happiness: 2 }, 'You cried together. Then you found the sand.'],
  ['Refuse to let go of the gate', { stress: 4 }, 'It took two teachers and a biscuit.']], { once: true, cond: pupil });
young('school_play', 6, 12, 'The school play', 'The list is on the wall. There is a lead, a villain, and the back half of a horse.', [
  ['Try for the lead', 'creative', 50, { creative: 5, happiness: 8 }, 'You forgot one line and made up a better one.', { happiness: -4, creative: 2 }, 'You were given Third Tree. You were a very good tree.'],
  ['The villain, please', { creative: 3, happiness: 4 }, 'The little ones were afraid of you until June.'],
  ['Work the lights', { smarts: 2 }, 'You turned the moon on. Nobody else in the building could do that.'],
  ['Stay out of it', { stress: -2 }, 'You sat in row four and clapped for the horse.']], { cond: pupil });
young('party_list', 6, 12, 'Seven chairs', 'You can invite seven people to your birthday. There are nine names on your list.', [
  ['Leave out the two loudest', { stress: 2, happiness: 3 }, 'It was a calm party. Two people did not speak to you until spring.'],
  ['Invite everyone', { happiness: 7, money: 0 }, 'Nine children, seven chairs, one broken vase. A triumph.'],
  ['Ask the kid nobody asks', { karma: 6, happiness: 3 }, 'They brought a present they had made. You still have it.'],
  ['Just family and cake', { happiness: 2 }, 'Your grandmother beat everyone at cards.']], { cond: pupil });
young('stolen_lunch', 6, 12, 'Someone took your lunch money', 'You saw who it was. So did half the cafeteria, and now they are all watching you.', [
  ['Ask for it back, loudly', 'fitness', 45, { happiness: 6, fitness: 1 }, 'They gave it back with a cough and a joke. The joke was weak.', { happiness: -5, health: -2 }, 'They gave you back a push instead.'],
  ['Tell a teacher', { karma: 2, happiness: -2 }, 'You got the money back and a new nickname.'],
  ['Take something of theirs', 'crime', 30, { crime: 3, happiness: 4 }, 'Their pencil case turned up in the fish tank. No witnesses.', { crime: 1, stress: 5, karma: -3 }, 'You were caught with your hand in the wrong bag.'],
  ['Say nothing and go hungry', { happiness: -4, stress: 2 }, 'You ate an apple core and thought about justice.']], { cond: pupil });
young('science_fair', 8, 13, 'The science fair', 'You have a poster board, two weeks and a volcano-shaped hole in your imagination.', [
  ['Build something real', 'smarts', 55, { smarts: 4, happiness: 6 }, 'Your water filter worked. The judge drank from it, which was brave.', { smarts: 2, happiness: -2 }, 'It leaked on a rival. Points were taken off.'],
  ['Make the volcano', { creative: 2, happiness: 2 }, 'There were six volcanoes. Yours was the loudest.'],
  ['Pay an older kid to do it', { crime: 2, karma: -3 }, 'You came second with a project you could not pronounce.']], { cond: pupil });
young('new_kid', 7, 13, 'The new kid', 'They have a strange coat, a stranger lunch and nobody to sit with.', [
  ['Sit down next to them', s => { const f = addPerson(s, 'friend', { age: s.person.age, closeness: 60 }); adjust(s, { karma: 4, happiness: 4 }); return `Their name was ${f.first}. The lunch was better than yours.`; }],
  ['Smile from a safe distance', { karma: 1 }, 'They smiled back. It was a start that did not go anywhere.'],
  ['Make a joke about the coat', { karma: -5, happiness: 2 }, 'People laughed. You thought about it in bed.']], { cond: pupil });
young('picked_last', 7, 13, 'Two captains', 'They are picking teams. The line is getting shorter and you are still in it.', [
  ['Play like you mean it', 'fitness', 50, { fitness: 3, happiness: 7 }, 'You scored. The captain said your name correctly for the first time.', { fitness: 2, happiness: -4 }, 'You ran a great deal and touched the ball once, with your face.'],
  ['Offer to keep score', { smarts: 1 }, 'You kept it fairly, except for one goal.'],
  ['Walk off', { happiness: -1, stress: -2 }, 'You read under a tree. It was a very good tree.']], { cond: pupil });
young('answer_sheet', 9, 15, 'A folded piece of paper', 'It is tomorrow\'s test, with answers. It costs five dollars or a favour.', [
  ['Buy it', 'crime', 30, { crime: 3, karma: -3 }, 'You got two wrong on purpose. That is called craft.', { crime: 1, stress: 6, karma: -3, happiness: -4 }, 'Everybody who bought it wrote the same wrong answer to question nine.'],
  ['Study tonight instead', { smarts: 3, stress: 3 }, 'You passed on your own. It felt better than it should have.'],
  ['Tell the teacher', { karma: 3, happiness: -4 }, 'The test was changed. So was your seat at lunch.']], { cond: pupil });
young('class_pet', 7, 10, 'The class hamster', 'It is your weekend to look after Biscuit. The cage door has been open for an unknown length of time.', [
  ['Search every room', 'smarts', 45, { smarts: 2, happiness: 5 }, 'He was in the piano. He looked rested.', { stress: 6 }, 'You found him on Sunday night, in a boot, furious.'],
  ['Buy one that looks the same', { crime: 2, karma: -1 }, 'Nobody noticed that Biscuit had become a girl.'],
  ['Confess on Monday', { karma: 5, stress: 4 }, 'Biscuit walked back in by himself during your apology.']], { cond: pupil });
young('tree_dare', 7, 13, 'The tall tree', 'Somebody says you will not climb it. Somebody is quite right to wonder.', [
  ['Go to the top', 'fitness', 55, { fitness: 3, happiness: 8 }, 'You could see the sea, or possibly a car park.', { health: -8, happiness: -2 }, 'You came down faster than you went up. Everyone signed the cast.'],
  ['Go halfway and wave', { fitness: 1, happiness: 3 }, 'From halfway, you explained, the view is more detailed.'],
  ['Say no', { stress: -1, smarts: 1 }, 'Someone else broke an arm. You brought grapes.']]);
young('lost_tooth', 6, 8, 'A gap in the front', 'The tooth is out. There is a market for teeth, and you have heard the prices vary.', [
  ['Leave it under the pillow', { money: 2, happiness: 4 }, 'Two dollars. The market is steady.'],
  ['Leave a note asking for more', { money: 5, crime: 1 }, 'Five dollars, and a note back in familiar handwriting.'],
  ['Keep it in a matchbox', { creative: 1 }, 'You found it again at thirty and frightened yourself.']], { once: true });
young('sibling_blame', 5, 12, 'The broken window', 'The ball was yours. The kick was shared. Only one of you is in the room.', [
  ['Own up', { karma: 4, happiness: -1 }, 'You paid for it in washing-up, over eleven weeks.'],
  ['Blame your sibling', s => { const x = livingPeople(s, 'sibling')[0]; adjustCloseness(x, -10); adjust(s, { crime: 2, karma: -4 }); return `${x.first} took the punishment and never forgot it.`; }],
  ['Fix it with tape', { creative: 2 }, 'It held until the first wind.']], { cond: s => livingPeople(s, 'sibling').length > 0 });
young('lemonade', 7, 12, 'Open for business', 'It is hot. You have lemons, a table and a road with cars on it.', [
  ['Charge a dollar', { money: 24, smarts: 1 }, 'You made $24 and learned what a permit is.'],
  ['Charge three and call it organic', 'smarts', 50, { money: 60, crime: 1 }, 'You made $60. The lemons were from the same bag.', { money: 9 }, 'One person paid. He was your uncle.'],
  ['Give it away', { karma: 5, happiness: 3 }, 'A bus driver drank four and beeped at you all summer.']]);
young('spelling', 8, 12, 'One word from the trophy', 'The hall is silent. The word is "necessary", and you are suddenly not sure of anything.', [
  ['Spell it fast', 'smarts', 55, { smarts: 3, happiness: 9 }, 'One c, two s. The trophy was plastic and perfect.', { happiness: -4 }, 'Two c. You will never get it wrong again.'],
  ['Ask for it in a sentence', { smarts: 1, happiness: 2 }, '"It is not necessary to sigh," said the judge. You came second.']], { cond: pupil });
young('match_day', 9, 17, 'Match day', 'The whole school is on the touchline. Your boots are on the right feet. You checked twice.', [
  ['Take the shot yourself', 'fitness', 60, { fitness: 3, happiness: 10 }, 'It went in off the post. People you had never met lifted you up.', { happiness: -5, fitness: 1 }, 'It went over the bar, the fence and the road.'],
  ['Pass to the free player', { karma: 3, happiness: 5, fitness: 2 }, 'They scored. They pointed at you, which was the best part.'],
  ['Defend for your life', { fitness: 3, health: -2 }, 'Nil-nil. You had grass in places grass should not go.']],
  { cond: s => pupil(s) && s.person.school.clubs.includes('sports'), cooldown: 2, weight: 5 });
young('group_project', 11, 17, 'Four names, one worker', 'The project is due Friday. The other three have contributed a font.', [
  ['Do it all yourself', { smarts: 3, stress: 7 }, 'You got an A. So did the font.'],
  ['Hand out jobs and chase them', 'smarts', 50, { smarts: 2, happiness: 5 }, 'They were useful once they were frightened.', { stress: 6 }, 'You received one photo of a cat, labelled "research".'],
  ['Leave their names off', { karma: -2, happiness: 2 }, 'Honest, accurate, and very unpopular.']], { cond: pupil });
young('first_crush', 11, 15, 'A note in your locker', 'It says, in careful handwriting, that someone thinks you are "ok".', [
  ['Write back', 'looks', 45, { happiness: 9 }, 'You held hands for eleven minutes behind the gym.', { happiness: -4, stress: 3 }, 'It was for the locker next to yours.'],
  ['Show your friends', { happiness: 3, karma: -3 }, 'They read it aloud. Someone at the next table went red.'],
  ['Keep it and say nothing', { happiness: 4 }, 'You knew it by heart by Thursday.']], { once: true, cond: pupil });
young('group_chat', 13, 17, 'Forty-one new messages', 'Someone has posted a photo of a boy in your year. It is not a kind photo.', [
  ['Tell them to take it down', 'happiness', 50, { karma: 7, happiness: 3 }, 'It was gone in a minute. He never knew who said it.', { karma: 5, happiness: -5 }, 'They took it down and then took you out of the chat.'],
  ['Mute it', { stress: 2, karma: -2 }, 'The phone was quiet. You were not.'],
  ['Pass it on', { karma: -8, happiness: 1 }, 'By lunch everyone had seen it. He went home early.']]);
young('fake_id', 15, 17, 'A very average photograph', 'For sixty dollars you can be twenty-two and from Ohio.', [
  ['Buy one', 'crime', 35, { money: -60, crime: 4, happiness: 4 }, 'The man at the door looked at it, looked at you, and sighed you in.', { money: -60, crime: 2, stress: 5 }, 'It was taken off you by a doorman who collected them.'],
  ['Make them yourself and sell them', 'creative', 55, { money: 240, crime: 6, karma: -3 }, 'You sold four. Ohio became very popular.', { crime: 2, stress: 8 }, 'You spelled Ohio wrong.'],
  ['Stay seventeen', { smarts: 1 }, 'You went for pizza. It was, honestly, better.']], { cond: s => s.person.money >= 60 });
young('friend_trouble', 13, 17, 'Midnight at your window', 'A friend is outside with a bag. They do not want to go home, and they do not want you to ask why.', [
  ['Let them in and wake your parents', { karma: 6, stress: 3 }, 'Your mother made toast and a phone call. It was the right one.'],
  ['Let them in and keep it secret', { karma: 3, stress: 6, happiness: 2 }, 'They slept on your floor for three nights and never mentioned it again.'],
  ['Give them your savings', s => { const m = Math.min(s.person.money, 100); s.person.money -= m; adjust(s, { karma: 5 }); return `You gave them ${fmtMoney(m)}. A postcard came in the spring.`; }]]);
young('driving_lesson', 16, 17, 'Hands at ten and two', 'There is a car, an empty road and a parent holding on to the door.', [
  ['Ease off the clutch', 'smarts', 45, { happiness: 7 }, 'You reached twenty and felt like the wind.', { stress: 5, happiness: -1 }, 'You hit the only bin in the county.'],
  ['Drive as you have seen it done in films', { crime: 2, happiness: 5, stress: 4 }, 'You were asked to pull over and swap seats.']], { once: true });
young('school_dance', 14, 17, 'The school dance', 'It is on Friday. Everyone is pretending not to care, with real effort.', [
  ['Ask someone', 'looks', 50, { happiness: 10 }, 'They said yes before you finished the sentence, which was lucky, because it had no end.', { happiness: -6 }, 'They said they were washing their hair. All of it.'],
  ['Go with your friends', { happiness: 6, stress: -3 }, 'You danced in a circle around the coats.'],
  ['Help with the music', { creative: 4 }, 'You played one slow song and watched the whole room rearrange itself.'],
  ['Stay home', { stress: -2, happiness: -1 }, 'You saw every photo by midnight.']], { cond: pupil, cooldown: 2 });
young('unlocked_car', 14, 17, 'The keys are in it', 'Your friend is already in the passenger seat. It is not his car either.', [
  ['Take it around the block', takeTheCar],
  ['Take the radio', { crime: 4, money: 70, karma: -4 }, 'It sold for $70 to a man who asked no questions, slowly.'],
  ['Lock it and walk away', { karma: 3 }, 'Your friend called you boring all the way home. He still had a clean record.']]);
young('teacher_believes', 13, 17, 'Stay behind a minute', 'Your teacher puts your last essay on the desk. "Did you write this?" It does not sound like an accusation.', [
  ['Yes', { smarts: 3, creative: 3, happiness: 6 }, '"Then stop hiding it," they said, and lent you a book.'],
  ['Shrug', { happiness: 1 }, 'They kept a copy. You found that out at your graduation.'],
  ['Ask how to get better', { smarts: 5, stress: 2 }, 'You stayed until the cleaner turned the lights off.']], { cond: pupil });
young('name_badge', 14, 17, 'A summer with a name badge', 'Three places will take you, and none of them will take you seriously.', [
  ['Ice cream van', { money: 600, happiness: 4 }, 'You can still hear the tune. You always will.'],
  ['Stacking shelves at night', { money: 1000, stress: 5, fitness: 2 }, 'You learned the price of everything and the hour of dawn.'],
  ['Running "parcels" for a cousin', 'crime', 40, { money: 1600, crime: 6, karma: -3 }, 'You never looked inside. They liked that about you.', { money: 200, crime: 3, stress: 8 }, 'You looked inside. You gave the bag back and walked very fast.'],
  ['Sleep', { stress: -10, happiness: 3 }, 'It was the best summer of your life and you missed most of it.']], { cooldown: 2 });
young('yearbook', 17, 17, 'One line under your photo', 'The yearbook wants a quote. It will outlive most of the people in it.', [
  ['Something sincere', { happiness: 3, karma: 2 }, 'Three people told you, years later, that it helped.'],
  ['Something funny', { creative: 2, happiness: 4 }, 'It got past the editor. The headteacher noticed in August.'],
  ['Your initials and a full stop', { smarts: 1 }, 'Mysterious. People assumed you went on to great things.']], { once: true, cond: pupil });
young('grandparent', 5, 16, 'A long afternoon', 'Your grandfather wants to teach you something. He has not said what. It involves string.', [
  ['Sit down and learn', { smarts: 2, karma: 3, happiness: 3 }, 'You can still tie that knot. You have never needed it. You are ready.'],
  ['Ask about the war instead', { smarts: 2 }, 'He told you about the food, and the mud, and then he told you to go and play.'],
  ['Say you have homework', { stress: -1, karma: -2 }, 'He wound the string back up. You heard the drawer close.']]);
~~~~

## Step 2.8: Edit `js/school.js`, line 14

FIND (starts at line 14):

~~~~js
  { id: 'history', label: 'History', stat: 'smarts', minAge: 8 },
  { id: 'art', label: 'Art', stat: 'creative', minAge: 5 },
  { id: 'music', label: 'Music', stat: 'creative', minAge: 8 },
  { id: 'pe', label: 'PE', stat: 'fitness', minAge: 5 },
  { id: 'computing', label: 'Computing', stat: 'smarts', minAge: 11 }
];
~~~~

REPLACE WITH:

~~~~js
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
~~~~

## Step 2.9: Edit `js/school.js`, line 60

FIND (starts at line 60):

~~~~js
  return { place: null, stage: null, subjects: {}, focus: null, clubs: [], popularity: 50, teacher: 50, reports: [] };
~~~~

REPLACE WITH:

~~~~js
  return { place: null, stage: null, subjects: {}, focus: null, clubs: [], popularity: 50, teacher: 50, reports: [], electives: [], plan: null, finals: null };
~~~~

## Step 2.10: Edit `js/school.js`, line 200

FIND (starts at line 200):

~~~~js
  for (const sub of SCHOOL_SUBJECTS) {
    if (p.age < sub.minAge) continue;
~~~~

REPLACE WITH:

~~~~js
  for (const sub of subjectList(p)) {
~~~~

## Step 2.11: Edit `js/school.js`, line 283

FIND (starts at line 283):

~~~~js
  if (p.education.level === 'highschool') return `<div class="muted small">Tuition is ${fmtMoney(COLLEGE_TUITION)} a year for ${COLLEGE_YEARS} years. You can apply at any age.</div><div class="row"><button onclick="uiCareer('college')">Apply to college</button></div>`;
  return '';
~~~~

REPLACE WITH:

~~~~js
  if (p.education.level === 'highschool') return `<div class="muted small">You can apply at any age.</div><div class="row"><button onclick="uiCareer('college')">Apply to college</button></div>`;
  return `<div class="row wrap">${actBtn('Postgraduate courses', 'popup_open', ['postgrad'])}</div>`;
~~~~

## Step 2.12: Edit `js/school.js`, line 298

FIND (starts at line 298):

~~~~js
    record += kv('Major', m ? m.label : 'General Studies') + kv('Year', `${e.collegeYears + 1} of ${COLLEGE_YEARS}`);
~~~~

REPLACE WITH:

~~~~js
    record += (e.place ? kv('Place', PLACES_BY_ID[e.place].label) : '') + kv(e.program ? 'Course' : 'Degree', e.program ? POSTGRAD_BY_ID[e.program].label : m ? m.label : 'General Studies') + kv('Year', `${e.collegeYears + 1} of ${e.courseYears || COLLEGE_YEARS}`);
~~~~

## Step 2.13: Edit `js/school.js`, line 304

FIND (starts at line 304):

~~~~js
  record += educationButtons(p);
~~~~

REPLACE WITH:

~~~~js
  if (e.postgrad.length) record += kv('Postgraduate', e.postgrad.map(x => POSTGRAD_BY_ID[x].label).join(', '));
  if (e.certs.length || e.certNow) record += kv('Certificates', e.certs.map(x => CERTS_BY_ID[x].label).concat(e.certNow ? [`${CERTS_BY_ID[e.certNow].label} (studying)`] : []).join(', '));
  if (sc.finals) record += kv('Finals', Object.entries(sc.finals).map(([id, v]) => `${SUBJECTS_BY_ID[id].label} ${gradeLetter(v)}`).join(', '));
  record += educationButtons(p);
  if (p.age >= 18 && !p.prison) record += `<div class="row wrap">${actBtn('Certificates', 'popup_open', ['certificates'])}</div>`;
~~~~

## Step 2.14: Edit `js/sim.js`, line 64

FIND (starts at line 64):

~~~~js
      e.enrolled = null;
      if (e.grades >= 35) {
~~~~

REPLACE WITH:

~~~~js
      const passes = sitFinals(s);
      e.enrolled = null;
      s.eventQueue.push('finals_results');
      if (passes >= 4) {
~~~~

## Step 2.15: Edit `js/sim.js`, line 73

FIND (starts at line 73):

~~~~js
        log(s, `Your grades weren't good enough to graduate high school. You can still earn a GED later.`, 'school');
~~~~

REPLACE WITH:

~~~~js
        log(s, `You failed too many finals to graduate. You can still earn a GED later.`, 'school');
~~~~

## Step 2.16: Edit `js/sim.js`, line 80

FIND (starts at line 80):

~~~~js
  if (e.enrolled === 'college') {
    e.collegeYears++;
    const parentsPay = s.familyWealth >= 100000 && parents(s).length > 0;
    if (parentsPay) {
      log(s, `Your family covered ${fmtMoney(COLLEGE_TUITION)} in tuition this year.`, 'school');
    } else {
      p.debt += COLLEGE_TUITION;
    }
    driftGrades(p, 4);
    adjust(s, { smarts: rand(1, 3), stress: 3 });
    if (e.collegeYears >= COLLEGE_YEARS) {
      e.enrolled = null;
      const major = MAJORS.find(m => m.id === e.major);
      if (e.grades >= 40) {
        e.level = 'college';
        log(s, `You graduated from college with a degree in ${major ? major.label : 'General Studies'}!`, 'milestone');
        adjust(s, { happiness: 10, smarts: 3 });
      } else {
        e.major = null;
        log(s, 'You flunked out of college in your final year.', 'school');
        adjust(s, { happiness: -12 });
      }
    }
  }
~~~~

REPLACE WITH:

~~~~js
  if (e.enrolled === 'college') yearCollege(s);
~~~~

## Step 2.17: Create `js/talk.js` (183 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - conversations
   Tap a person, then Talk: they say something that fits who they are,
   how old you are and what mood they are in. You pick how to answer.
   What works depends on the mood and on their nature.
   State on each person: mood, nature, said: [ids], memories: [{ age, text }]
   ============================================================ */

const NATURES = {
  warm: { label: 'Warm', likes: 'share', hates: 'subject' },
  proud: { label: 'Proud', likes: 'listen', hates: 'advise' },
  funny: { label: 'Funny', likes: 'joke', hates: 'push' },
  anxious: { label: 'Anxious', likes: 'listen', hates: 'joke' },
  blunt: { label: 'Blunt', likes: 'push', hates: 'subject' },
  ambitious: { label: 'Ambitious', likes: 'advise', hates: 'joke' }
};
const MOODS = {
  great: { label: 'in high spirits', likes: 'joke' },
  good: { label: 'in a good mood', likes: 'share' },
  flat: { label: 'a little flat', likes: 'subject' },
  low: { label: 'having a hard time', likes: 'listen' },
  upset: { label: 'upset', likes: 'listen' }
};
const REPLIES = {
  listen: { label: 'Listen', desc: 'Say little. Mean it.',
    good: ['You let them get to the end. It had been a while since anyone had.', 'You asked one question, the right one, and then stayed quiet.', 'They talked until the tea went cold and did not notice.'],
    bad: ['You nodded in the wrong places.', 'They stopped halfway and said it did not matter.'] },
  joke: { label: 'Make light of it', desc: 'Risky, and lovely when it lands.',
    good: ['It got a real laugh, the kind with a snort in it.', 'They told it back to you a year later as if it were theirs.', 'They laughed first and complained second.'],
    bad: ['It landed like a plate on a stone floor.', 'They smiled with only half of their face.'] },
  share: { label: 'Share your own', desc: 'Something true about you.',
    good: ['You told them about the time it happened to you. They had never known.', 'You swapped stories until it was dark outside.', 'They said, "I thought that was only me."'],
    bad: ['Somehow it became a story about you.', 'They waited for you to finish, politely.'] },
  advise: { label: 'Give advice', desc: 'If it is wanted.',
    good: ['They wrote it on the back of an envelope and kept it.', 'They did exactly what you said, which was alarming.'],
    bad: ['They had not asked.', 'They said, "I know," in a way that closed the door.'] },
  push: { label: 'Push back', desc: 'Tell them they are wrong.',
    good: ['They thought about it, and thanked you for not being polite.', 'It was a proper argument, and you both enjoyed it.'],
    bad: ['Their voice went up, and then yours did.', 'They picked up their coat.'] },
  subject: { label: 'Change the subject', desc: 'Talk about anything else.',
    good: ['You talked about birds instead. It was exactly what was needed.', 'You both pretended, and it helped.'],
    bad: ['They noticed. They always notice.', 'They let you. It was worse than if they had not.'] }
};

// roles, youngest and oldest age of the player, moods, what they say
const O = (id, roles, a, b, moods, text) => ({ id, roles: roles.split(' '), a, b, moods: moods.split(' '), text });
const PARENT = 'mother father';
const OPENERS = [
  O('p1', PARENT, 4, 11, 'great good', 'wants to know the best bit of your day, and then the worst bit, in that order.'),
  O('p2', PARENT, 4, 11, 'flat low', 'is sitting on the edge of your bed without having come to say anything.'),
  O('p3', PARENT, 5, 12, 'good flat', 'asks why your left shoe is wet and your right one is not.'),
  O('p4', PARENT, 5, 12, 'low upset', 'got a letter today and has read it four times.'),
  O('p5', PARENT, 6, 13, 'great good', 'is teaching you to cook the one thing they can cook.'),
  O('p6', PARENT, 13, 17, 'good flat', 'wonders, very casually, who that was on the phone.'),
  O('p7', PARENT, 13, 17, 'upset low', 'says you are never home, and then says it again, more quietly.'),
  O('p8', PARENT, 13, 17, 'great good', 'has decided to use a word your friends use. It does not go well.'),
  O('p9', PARENT, 13, 17, 'flat low', 'asks what you want to do with your life, while looking for the scissors.'),
  O('p10', PARENT, 18, 39, 'good great', 'has found a box of your old drawings and has questions about the horse.'),
  O('p11', PARENT, 18, 39, 'flat low', 'says the house is too quiet and then says it is fine, really.'),
  O('p12', PARENT, 18, 39, 'upset', 'heard your news from someone else.'),
  O('p13', PARENT, 18, 39, 'good flat', 'wants to know if you are eating properly, by which they mean soup.'),
  O('p14', PARENT, 40, 99, 'good great', 'tells you the story of how they met, with a new ending.'),
  O('p15', PARENT, 40, 99, 'low flat', 'has started giving things away. Today it is a clock.'),
  O('p16', PARENT, 40, 99, 'low upset', 'called you by the wrong name and knows it.'),
  O('s1', 'sibling', 4, 12, 'great good', 'has a plan. It involves the roof.'),
  O('s2', 'sibling', 4, 12, 'upset low', 'says you always get the front seat, and has kept a record.'),
  O('s3', 'sibling', 10, 17, 'flat good', 'wants to borrow something and will not say what.'),
  O('s4', 'sibling', 13, 30, 'low upset', 'says you were always the favourite, in the voice of a joke.'),
  O('s5', 'sibling', 18, 99, 'good great', 'remembers the caravan holiday differently, and louder.'),
  O('s6', 'sibling', 18, 99, 'flat low', 'thinks one of you should talk to your parents. Guess which one.'),
  O('s7', 'sibling', 30, 99, 'good flat', 'noticed you are both starting to stand like your father.'),
  O('f1', 'friend', 4, 12, 'great good', 'has invented a club. You are allowed in if you know the word.'),
  O('f2', 'friend', 4, 12, 'upset low', 'is moving to another town and has only just been told.'),
  O('f3', 'friend', 13, 17, 'great good', 'has a theory about your teacher and a great deal of evidence.'),
  O('f4', 'friend', 13, 17, 'low upset', 'read what you wrote in the group chat and has been thinking about it since.'),
  O('f5', 'friend', 13, 17, 'flat good', 'asks if you would still be friends if you had met at thirty.'),
  O('f6', 'friend', 18, 35, 'great good', 'is quitting their job tomorrow. They were also quitting it in March.'),
  O('f7', 'friend', 18, 35, 'low upset', 'says everyone is getting married, as though it were weather.'),
  O('f8', 'friend', 18, 60, 'flat low', 'took nine days to answer your last message, and wants to explain.'),
  O('f9', 'friend', 30, 99, 'good great', 'found a photo of the two of you with truly terrible hair.'),
  O('f10', 'friend', 30, 99, 'low flat', 'has had some test results, and has decided to tell you in a car park.'),
  O('f11', 'friend', 50, 99, 'good flat', 'counts how many of the old crowd are left, on one hand, twice.'),
  O('l1', 'partner spouse', 16, 99, 'great good', 'wants to plan a trip neither of you can afford, in detail.'),
  O('l2', 'partner spouse', 16, 99, 'low upset', 'says "nothing" in the way that means a list.'),
  O('l3', 'partner spouse', 18, 99, 'flat good', 'asks what you were like before you met.'),
  O('l4', 'partner spouse', 18, 99, 'upset', 'has been counting the evenings you came home late.'),
  O('l5', 'partner spouse', 30, 99, 'good flat', 'would like to paint the kitchen, and has already bought the paint.'),
  O('l6', 'partner spouse', 40, 99, 'good great', 'still does the thing with your hand in the cinema.'),
  O('c1', 'child', 18, 60, 'great good', 'has drawn you. You have eleven fingers and look pleased about it.'),
  O('c2', 'child', 18, 70, 'low upset', 'says you do not understand, which is what you once said.'),
  O('c3', 'child', 25, 80, 'flat good', 'wants to know what you were scared of at their age.'),
  O('c4', 'child', 35, 99, 'good great', 'asks how you made that soup, and writes it down this time.'),
  O('c5', 'child', 35, 99, 'low upset', 'has made a mess of something and rang you first.'),
  O('e1', 'ex', 16, 99, 'great good flat low upset', 'is standing by the bread, and it is too late to turn around.')
];

function rollMood(n) {
  const x = Math.random() + (n.closeness - 50) / 250;
  return x > 0.85 ? 'great' : x > 0.45 ? 'good' : x > 0.25 ? 'flat' : x > 0.1 ? 'low' : 'upset';
}
function ensureTalk(n) {
  if (!n.nature) n.nature = pick(Object.keys(NATURES));
  if (!n.mood) n.mood = rollMood(n);
  if (!n.said) n.said = [];
  if (!n.memories) n.memories = [];
}
function openerFor(s, n) {
  const age = s.person.age;
  const fits = OPENERS.filter(o => o.roles.includes(n.role) && age >= o.a && age <= o.b);
  const fresh = fits.filter(o => !n.said.includes(o.id));
  const pool = fresh.length ? fresh : fits;
  const mood = pool.filter(o => o.moods.includes(n.mood));
  return pick(mood.length ? mood : pool);
}

registerAct('talk_open', (s, id) => {
  const n = s.people.find(x => x.id === id);
  if (!n || !n.alive || usedThisYear(s, `p_${id}_talk`)) return null;
  ensureTalk(n);
  const o = openerFor(s, n);
  if (!o) return { ok: false, text: 'You could not find the words today.' };
  markUsed(s, `p_${id}_talk`);
  n.said.push(o.id);
  if (n.said.length > 6) n.said.shift();
  const keys = Object.keys(REPLIES).sort(() => Math.random() - 0.5);
  const likes = [MOODS[n.mood].likes, NATURES[n.nature].likes];
  const four = [...new Set([...likes, ...keys])].slice(0, 4).sort(() => Math.random() - 0.5);
  return { popup: 'talk', args: [id, o.id, four] };
});
registerPopup('talk', (s, id, openerId, replies) => {
  const n = s.people.find(x => x.id === id);
  const o = OPENERS.find(x => x.id === openerId);
  if (!n || !o) return null;
  return {
    title: esc(n.first), text: `${esc(n.first)} is ${MOODS[n.mood].label}. ${esc(n.first)} ${o.text}`,
    options: replies.map(r => ({ label: REPLIES[r].label, desc: REPLIES[r].desc, act: 'talk_reply', args: [id, r] })), close: null
  };
});
// Score: mood matters most, then nature. Returns the closeness change.
function talkScore(n, r) {
  let v = 1 + rand(-1, 1);
  if (MOODS[n.mood].likes === r) v += 4;
  if (NATURES[n.nature].likes === r) v += 3;
  if (NATURES[n.nature].hates === r) v -= 5;
  if (r === 'joke' && (n.mood === 'low' || n.mood === 'upset')) v -= 5;
  if (r === 'subject' && (n.mood === 'low' || n.mood === 'upset')) v -= 2;
  return clamp(v, -6, 8);
}
registerAct('talk_reply', (s, id, r) => {
  const n = s.people.find(x => x.id === id);
  if (!n) return null;
  const v = talkScore(n, r);
  adjustCloseness(n, v);
  adjust(s, { happiness: v >= 4 ? 3 : v < 0 ? -2 : 1, stress: v >= 4 ? -2 : 0 });
  let text = pick(v > 0 ? REPLIES[r].good : REPLIES[r].bad);
  if (v >= 5 && ['low', 'upset'].includes(n.mood)) {
    n.mood = 'good';
    if (n.memories.length < 8) n.memories.push({ age: s.person.age, text: 'the year you sat and listened' });
    text += ` ${n.first} will remember this.`;
  }
  log(s, `You talked with ${n.first}. ${text}`, 'social');
  return { ok: true, title: n.first, text: `${text} Bond ${v >= 0 ? '+' : ''}${v}.` };
});

// Shown at the top of a person's popup.
function personPopupExtra(s, n) {
  ensureTalk(n);
  const m = n.memories[n.memories.length - 1];
  return `<div class="pills"><span class="pill">${NATURES[n.nature].label}</span><span class="pill">${MOODS[n.mood].label}</span></div>${m ? `<p class="small muted">${esc(n.first)} still talks about ${m.text}, when you were ${m.age}.</p>` : ''}<div style="height:8px"></div>`;
}

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.age >= 4 && !s.person.prison) acts.unshift({ id: 'talk', label: 'Talk', desc: 'See what is on their mind.', act: 'talk_open' });
});
PERSON_ACTION_HANDLERS.talk = (s, n) => { ensureTalk(n); adjustCloseness(n, 2); return `You talked with ${n.first} for a while.`; };

registerSystem({
  id: 'talk', order: 32,
  init: s => s.people.forEach(ensureTalk),
  migrate: s => s.people.forEach(ensureTalk),
  heir: (oldS, ns) => ns.people.forEach(ensureTalk),
  year: s => s.people.forEach(n => { ensureTalk(n); if (n.alive) n.mood = rollMood(n); })
});
~~~~

## Step 2.18: Edit `js/ui.js`, line 332

FIND (starts at line 332):

~~~~js
    edu = `College, ${m ? m.label : ''} year ${e.collegeYears + 1} (${gradeLetter(e.grades)})`;
~~~~

REPLACE WITH:

~~~~js
    edu = `${e.program ? POSTGRAD_BY_ID[e.program].label : `College, ${m ? m.label : ''}`}, year ${e.collegeYears + 1} (${gradeLetter(e.grades)})`;
~~~~

## Step 2.19: Edit `index.html`, line 24

FIND (starts at line 24):

~~~~html
  <script src="js/school.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/school.js"></script>
  <script src="js/college.js"></script>
  <script src="js/events_young.js"></script>
  <script src="js/talk.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 2
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- Talk to a parent from their card on People.
- At 14, four subject popups appear in a row.
- At 18, choose college and walk the chain. Press Not now halfway: nothing has changed.

## Commit

```bash
git add -A && git commit -m "Build phase 2: birth to 18, conversations, finals and college"
```
