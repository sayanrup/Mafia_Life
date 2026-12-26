/* ============================================================
   SECOND CHANCE - working life
   Job board, interviews, internships, the work dashboard,
   promotions, colleagues, pensions and getting fired.

   job = { careerId, employer, level, years, levelYears, partTime,
           performance (output), progress (to promotion), raise,
           bond (with the boss), burnout, warnings, team: [], pension,
           skill: {}, spec }      skill and spec belong to specialisms.js
   person gains workYears, experience { field: years }, workHistory [],
   pensionPot, interns { field: age it ends }
   ============================================================ */

function jobSalary(job) {
  const career = CAREERS_BY_ID[job.careerId];
  const spec = typeof specPay === 'function' ? specPay(job) : 1;
  return Math.round(career.salary[job.level] * (job.raise || 1) * spec * (job.partTime ? 0.4 : 1) * (job.hours === 'four' ? 0.92 : job.hours === 'half' ? 0.5 : 1) * (job.leave ? 0.5 : 1));
}
function jobTitle(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return (job.partTime ? 'Part-time ' : '') + (job.partTime ? career.name.toLowerCase() : career.ladder[job.level]);
}

/* ---------------- Requirements ---------------- */

// Every reason you can't have this job yet. Empty means you qualify.
function jobBlockers(s, c) {
  const p = s.person;
  const e = p.education;
  const out = [];
  const min = Math.min(c.minAge || 16, c.teen ? 15 : 99);
  if (p.age < min) out.push(`Needs age ${min}`);
  if (c.oldest && p.age > c.oldest && !(p.careerYears || {})[c.id]) out.push(`They do not take new people after ${c.oldest}`);
  if (c.req === 'highschool' && e.level === 'none') out.push('Needs a high school diploma');
  // Years at the right level stand in for the right degree.
  if (c.req === 'college' && e.level !== 'college' && carryLevel(s, c).level < 3) out.push('Needs a college degree');
  else if (c.req === 'college' && c.majors && !c.majors.includes(e.major) && carryLevel(s, c).level < 2) out.push(`Needs a degree in ${c.majors.slice(0, 3).map(id => MAJORS.find(m => m.id === id).label).join(' or ')}`);
  if (c.minTier && e.level === 'college' && (e.place ? PLACES_BY_ID[e.place].tier : 2) < c.minTier && !(e.postgrad || []).length) out.push('Needs a stronger university, or a postgraduate degree');
  // A doctorate stands in for a master's, never for a professional school. Years at the top stand in for an MBA.
  const stands = (c.postgrad === 'masters' && (e.postgrad || []).includes('doctorate')) || (c.postgrad === 'mba' && (p.bestLevel || 0) >= 4);
  if (c.postgrad && !(e.postgrad || []).includes(c.postgrad) && !stands) out.push(`Needs ${POSTGRAD_BY_ID[c.postgrad].label.toLowerCase()}`);
  if (c.cert && !(e.certs || []).includes(c.cert)) out.push(`Needs the ${CERTS_BY_ID[c.cert].label.toLowerCase()} certificate`);
  if (c.cleanRecord && p.crime.record > 0) out.push('Needs a clean criminal record');
  for (const [k, stat, name] of [['minSmarts', 'smarts', 'Smarts'], ['minCreative', 'creative', 'Creative'], ['minFitness', 'fitness', 'Fitness'], ['minLooks', 'looks', 'Looks']]) {
    if (c[k] && p.stats[stat] < c[k]) out.push(`Needs ${name} ${c[k]} (you have ${Math.round(p.stats[stat])})`);
  }
  if (c.hobby && !(p.hobbies && p.hobbies.active.includes(c.hobby))) {
    const h = HOBBIES_BY_ID[c.hobby];
    out.push(`Needs the ${h ? h.label.toLowerCase() : c.hobby} hobby`);
  }
  return out;
}
function meetsJobRequirements(s, c) { return jobBlockers(s, c)[0] || null; }

/* ---------------- The job board ---------------- */

function refreshJobBoard(s) {
  const p = s.person;
  if (p.age < 15 || p.retired || p.prison) { s.jobBoard = []; return; }
  const young = p.age < 18;
  const pool = CAREERS.filter(c => !young || c.teen).sort(() => Math.random() - 0.5);
  const size = young ? 5 : Math.round(12 + economyOf(s).score / 4);
  // Nobody rings a senior engineer about a junior post. Steps down are kept apart.
  const able = pool.filter(c => !jobBlockers(s, c).length);
  const fits = able.filter(c => worthIt(s, c));
  const open = fits.length >= 3 ? fits : able;
  // At least three you could get, and always one that uses your degree.
  const next = CAREER_PATHS.filter(x => ((p.careerYears || {})[x[0]] || 0) >= x[1]).map(x => x[2]);
  const useful = c => (c.majors || c.course || []).includes(p.education.major) || next.includes(c.id);
  const picks = open.filter(useful).slice(0, 4);
  // The same job somewhere else, and one goal that is just out of reach.
  if (p.job && !p.job.partTime) { const same = CAREERS_BY_ID[p.job.careerId]; if (!picks.includes(same)) picks.push(same); }
  else if (standingLevel(s) >= 1) { const b = huntBase(s); if (b && !picks.includes(b.c)) picks.unshift(b.c); }
  const goal = pool.find(c => next.includes(c.id) && !picks.includes(c));
  if (goal) picks.push(goal);
  for (const c of open) if (picks.length < 9 && !picks.includes(c)) picks.push(c);
  const lower = open === fits ? able.filter(c => !fits.includes(c)) : [];
  for (const c of pool) if (picks.length < size && !picks.includes(c) && !lower.includes(c)) picks.push(c);
  for (const c of lower.slice(0, 5)) picks.push(c);
  s.jobBoard = picks.map(c => Object.assign({ careerId: c.id, partTime: young, employer: pick(EMPLOYERS[c.field]) }, lower.includes(c) ? { down: true } : {}));
}

// Chance in percent. `score` is 0-3 good interview answers.
function hireChance(s, c, partTime, score) {
  const p = s.person;
  const e = p.education;
  let v = 28 + score * 12 + (economyOf(s).score - 55) / 4;
  v += clamp((p.stats.smarts - (c.minSmarts || 30)) / 3, -5, 12) + clamp((p.stats.looks - 50) / 8, -4, 5);
  v += Math.min(15, ((p.experience || {})[c.field] || 0) * 3);
  if (e.level === 'college' && e.place) v += PLACES_BY_ID[e.place].bonus;
  if ((e.certs || []).some(id => CERTS_BY_ID[id].fields.includes(c.field))) v += 10;
  if (e.postgrad && e.postgrad.length) v += 5;
  if (p.interns && p.interns[c.field] >= p.age) v += 25;
  v -= p.crime.record * 8 + (p.law && p.law.heat > 40 ? 10 : 0);
  if (startLevel(s, c).level) v += 8;
  if ((c.course || []).includes(e.major)) v += 12;
  v += Math.min(6, styleOf(s) / 5);
  if (partTime) v += 25;
  return Math.round(clamp(v, 5, 96));
}

const INTERVIEW_QUESTIONS = [
  ['Tell us about yourself.', ['A short story that ends at this job', 1], ['Everything, in order, from birth', 0], ['Three strengths, one example each', 1], ['"What would you like to know?"', 0]],
  ['Why did you leave your last place?', ['"I wanted to learn more than they could teach me."', 1], ['"The manager was a fool."', 0], ['"It was time, and I left it tidy."', 1], ['A long silence', 0]],
  ['What is your biggest weakness?', ['"I work too hard."', 0], ['A real one, and what you do about it', 1], ['"Chocolate."', 0], ['"I take on too much. I have started making lists."', 1]],
  ['Describe a mistake you made.', ['The real one, and what you changed after', 1], ['"I have never made one."', 0], ['One that was mostly somebody else', 0], ['A small one, told well', 1]],
  ['Two people on your team will not speak to each other.', ['Talk to each of them alone first', 1], ['Email everybody', 0], ['Give them one job that needs both', 1], ['Wait for one of them to leave', 0]],
  ['Everything is late. What do you do first?', ['Tell the people it affects', 1], ['Find out who is to blame', 0], ['Work out what can be dropped', 1], ['Work all night and say nothing', 0]],
  ['Where do you see yourself in five years?', ['"In your chair."', 0], ['"Better at this, and teaching it to someone."', 1], ['"Running something small, and running it well."', 1], ['"Alive, I hope."', 0]],
  ['A customer is shouting at you.', ['Let them finish, then ask one question', 1], ['Shout back, but politely', 0], ['Give them something free', 0], ['Agree with the part that is true', 1]],
  ['How much do you want to be paid?', ['A number, with a reason', 1], ['"As much as possible."', 0], ['Ask what the range is', 1], ['"I would do it for nothing."', 0]],
  ['Do you have any questions for us?', ['"What does a bad week look like here?"', 1], ['"No."', 0], ['"How many holidays do I get?"', 0], ['"What would you want me to fix first?"', 1]]
];

registerPopup('interview', (s, idx, round, score, qs) => {
  const post = s.jobBoard[idx];
  if (!post) return null;
  const q = INTERVIEW_QUESTIONS[qs[round]];
  return {
    title: `Interview at ${post.employer}`, text: `Question ${round + 1} of ${qs.length}. "${q[0]}"`,
    options: q.slice(1).map(a => ({ label: a[0], act: 'interview_answer', args: [idx, round, score + a[1], qs] })), close: null
  };
});
registerAct('apply', (s, idx) => {
  const err = applyBlocker(s, idx);
  if (err) return { ok: false, text: err };
  const post = s.jobBoard[idx];
  if (post.partTime) return applyForJob(s, idx);
  const qs = INTERVIEW_QUESTIONS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 3);
  return { popup: 'interview', args: [idx, 0, 0, qs] };
});
POPUP_LEAVE.interview = (s, idx) => { if (s.jobBoard[idx]) s.jobBoard.splice(idx, 1); return { ok: false, title: 'You left', text: 'You stood up, thanked them, and walked into a cupboard. You waited in there until they had gone.' }; };
registerAct('interview_answer', (s, idx, round, score, qs) => round + 1 < qs.length ? { popup: 'interview', args: [idx, round + 1, score, qs] } : applyForJob(s, idx, score));

function applyBlocker(s, idx) {
  const p = s.person;
  const post = s.jobBoard[idx];
  if (!post) return 'That opening is gone.';
  if (p.prison) return 'Not from in here.';
  if (isPro(s) && !post.partTime) return 'You already have a contract, in sport.';
  if (p.education.enrolled && !p.education.evening && !post.partTime) return 'You study in the daytime. Change to nights or online first (Education).';
  if (usedThisYear(s, 'apply_' + post.careerId)) return "You've already applied there this year.";
  if ((s.applied || 0) >= 4) return 'Four applications a year is enough for anyone. Try again next year.';
  const b = meetsJobRequirements(s, CAREERS_BY_ID[post.careerId]);
  return b ? `${b}.` : null;
}

// Resolve an application. score: good answers out of 3 (2 if not given).
function applyForJob(s, idx, score) {
  const p = s.person;
  const err = applyBlocker(s, idx);
  if (err) return { ok: false, text: err };
  const post = s.jobBoard[idx];
  const c = CAREERS_BY_ID[post.careerId];
  markUsed(s, 'apply_' + c.id);
  s.applied = (s.applied || 0) + 1;
  const odds = hireChance(s, c, post.partTime, score === undefined ? 2 : score);
  if (rand(1, 100) > odds) {
    const text = `${cap(post.employer)} went with somebody else. ${pick(['They said it was close.', 'They kept your umbrella.', 'They will keep your details on file, which is a drawer.'])}`;
    log(s, `You interviewed to be a ${c.name.toLowerCase()} and did not get it.`, 'career');
    return { ok: true, title: 'No luck', text };
  }
  startJob(s, c, post);
  s.jobBoard.splice(idx, 1);
  const text = `You got the job. ${jobTitle(p.job)} at ${post.employer}, ${fmtMoney(jobSalary(p.job))} a year.`;
  return { ok: true, title: 'You start Monday', text };
}

// Where you would start, and why. The same job keeps your level; related
// work, a course or a degree can save you the first steps.
function startLevel(s, c) {
  const p = s.person;
  const years = p.careerYears || {};
  let best = { level: 0, why: '' };
  const offer = (level, why) => { if (level > best.level) best = { level, why }; };
  if (p.peak && p.peak[c.id]) offer(p.peak[c.id], 'you have done this job before');
  for (const [from, need, to, level] of CAREER_PATHS) if (to === c.id && (years[from] || 0) >= need) offer(level, `your ${Math.floor(years[from])} years as a ${CAREERS_BY_ID[from].name.toLowerCase()} count`);
  if (c.course && c.course.includes(p.education.major) && p.education.level === 'college') offer(1, 'your course counts as the apprenticeship');
  if (c.fast && p.education.level === 'college') offer(c.fast, 'graduates start higher');
  if (p.flags.houseFriend) offer(1, 'somebody made a telephone call');
  if (!c.postgrad && ((p.experience || {})[c.field] || 0) >= 6) offer(1, `you know ${JOB_FIELDS[c.field].toLowerCase()} work`);
  const carry = carryLevel(s, c);
  if (carry.level) offer(carry.level, `your time as a ${carry.from} counts`);
  return best;
}
function startJob(s, c, post) {
  const p = s.person;
  const prev = p.job;
  if (prev) endJob(s, 'left for something new');
  const level = post.partTime ? 0 : startLevel(s, c).level;
  const samePay = prev && !prev.partTime && prev.careerId === c.id ? (prev.raise || 1) * (1 + rand(3, 12) / 100) : 1;
  p.job = freshJob(c, { level, raise: samePay, partTime: !!post.partTime, employer: post.employer });
  ensurePlace(s);
  if (!post.partTime && !s.nextPopup) s.nextPopup = { id: 'first_week', args: [] };
  adjust(s, { happiness: 6 });
  log(s, `You started work as ${jobTitle(p.job)} at ${post.employer}, on ${fmtMoney(jobSalary(p.job))} a year.`, 'career');
}
function freshJob(c, x) {
  return Object.assign({ careerId: c.id, employer: pick(EMPLOYERS[c.field]), level: 0, years: 0, levelYears: 0, partTime: false, performance: 55, progress: 0, raise: 1,
    bond: 50, burnout: 0, warnings: 0, pension: 5, hours: 'office', skill: {}, spec: null, team: freshTeam(), v: 2 }, x || {});
}
const TEAM_ROLES = { mentor: 'Mentor', ally: 'Ally', rival: 'Rival' };
function freshTeam() {
  return Object.keys(TEAM_ROLES).map(role => {
    const gender = pick(['male', 'female']);
    return { role, first: firstNameFor(gender), last: pick(LAST_NAMES), bond: role === 'rival' ? rand(20, 45) : rand(40, 65) };
  });
}
function notePeak(p) {
  if (!p.job || p.job.partTime) return;
  p.peak[p.job.careerId] = Math.max(p.peak[p.job.careerId] || 0, p.job.level);
  p.bestLevel = Math.max(p.bestLevel || 0, p.job.level);
}
function endJob(s, why) {
  const p = s.person;
  if (!p.job) return;
  notePeak(p);
  // The good ones stay in your life.
  if (p.job.partTime !== true && p.job.team) for (const t of p.job.team) if (t.role !== 'rival' && t.bond >= 50) p.contacts = (p.contacts || []).filter(x => x.first !== t.first).concat({ first: t.first, last: t.last, field: CAREERS_BY_ID[p.job.careerId].field, bond: Math.round(t.bond) }).slice(-6);
  const pal = why !== 'dismissed' && p.job.team ? p.job.team.find(t => t.role !== 'rival' && t.bond >= 68) : null;
  if (pal && s.people.length < 45) { const f = addPerson(s, 'friend', { first: pal.first, last: pal.last, age: clamp(p.age + rand(-8, 8), 18, 75), closeness: 55, job: CAREERS_BY_ID[p.job.careerId].name }); ensureTalk(f); log(s, `${pal.first} from work is a friend now, without the work.`, 'social'); }
  p.workHistory.push({ title: jobTitle(p.job), employer: p.job.employer, years: p.job.years, pay: jobSalary(p.job), why });
  if (p.workHistory.length > 12) p.workHistory.shift();
  p.job = null;
}

/* ---------------- Internships ---------------- */

const INTERNSHIPS = [
  { id: 'tech', label: 'Software internship', field: 'tech', pay: 12000, smarts: 50 }, { id: 'law', label: 'Law clerkship', field: 'law', pay: 16000, smarts: 60 },
  { id: 'finance', label: 'Bank summer scheme', field: 'finance', pay: 15000, smarts: 58 }, { id: 'health', label: 'Hospital placement', field: 'health', pay: 9000, smarts: 48 },
  { id: 'office', label: 'Marketing placement', field: 'office', pay: 10000, smarts: 42 }, { id: 'engineering', label: 'Engineering placement', field: 'engineering', pay: 14000, smarts: 52 },
  { id: 'creative', label: 'Studio runner', field: 'creative', pay: 7000, creative: 45 }, { id: 'media', label: 'Newsroom internship', field: 'media', pay: 7500, smarts: 42 },
  { id: 'trades', label: 'Trade apprenticeship', field: 'trades', pay: 17000, fitness: 25 }, { id: 'science', label: 'Lab placement', field: 'science', pay: 9000, smarts: 55 }
];
registerPopup('internships', s => ({
  title: 'Internships', text: 'A year of making tea next to the job you want. You get +25 on interviews in that field for three years.',
  options: INTERNSHIPS.map(i => {
    const st = s.person.stats;
    const short = ['smarts', 'creative', 'fitness'].find(k => i[k] && st[k] < i[k]);
    return { label: i.label, desc: JOB_FIELDS[i.field], fx: [[`${fmtMoney(i.pay)} stipend`], ['Hiring +25']], act: 'intern', args: [i.id],
      locked: usedThisYear(s, 'intern') ? 'One a year.' : short ? `Needs ${cap(short)} ${i[short]}. You have ${Math.round(st[short])}.` : s.person.job && !s.person.job.partTime ? 'You have a full-time job.' : null };
  })
}));
registerAct('intern', (s, id) => {
  const p = s.person;
  const i = INTERNSHIPS.find(x => x.id === id);
  if (!i || usedThisYear(s, 'intern')) return null;
  markUsed(s, 'intern');
  p.money += i.pay;
  p.interns[i.field] = p.age + 3;
  adjust(s, { stress: 6, smarts: 1 });
  log(s, `You did a ${i.label.toLowerCase()}.`, 'career');
  return { ok: true, text: pick(['By August they let you touch something important.', 'You learned the work, and also how everyone takes their coffee.', 'Someone senior remembered your name. You wrote theirs on your hand.']) };
});

/* ---------------- Work actions ---------------- */

const WORK_ACTIONS = {
  hard: { label: 'Work harder', desc: 'More output, more progress, more strain.', fx: [['Output +'], ['Stress +6', 'down']],
    run: (s, j) => { j.performance = clamp(j.performance + rand(8, 14), 0, 100); j.progress = clamp(j.progress + 12, 0, 100); j.burnout = clamp(j.burnout + 10, 0, 100); adjust(s, { stress: 6 }); return pick(['You were first in and last out. The cleaner knows your birthday.', 'You carried the project over the line and then carried its boxes.']); } },
  coast: { label: 'Take it easy', desc: 'Less stress, slower progress.', fx: [['Stress -8'], ['Output -6', 'down']],
    run: (s, j) => { j.performance = clamp(j.performance - 6, 0, 100); j.burnout = clamp(j.burnout - 20, 0, 100); adjust(s, { stress: -8, happiness: 3 }); return 'You left at five, every day, in daylight.'; } },
  learn: { label: 'Learn a new skill', desc: 'Pay for a course that helps the next promotion.', cost: 1500, fx: [['Progress +15'], ['Smarts +']],
    run: (s, j) => { j.progress = clamp(j.progress + 15, 0, 100); adjust(s, { smarts: 2 }); return 'You came back with a folder, a badge and two useful ideas.'; } },
  boss: { label: 'Lunch with the boss', desc: 'They may like you more, or less.', fx: [['Boss +']],
    run: (s, j) => { const ok = statCheck((s.person.stats.looks + s.person.stats.smarts) / 2, 45, 'looks'); j.bond = clamp(j.bond + (ok ? 12 : -6), 0, 100); return ok ? 'You talked about sailing. You have never been on a boat.' : 'You had the soup. It was not a day for soup.'; } }
};

registerAct('work', (s, id) => {
  const p = s.person;
  const a = WORK_ACTIONS[id];
  if (!p.job || !a || p.prison) return null;
  if (usedThisYear(s, 'work_' + id)) return { ok: false, text: "You've already done that this year." };
  if (a.cost && p.money < a.cost) return { ok: false, text: `Needs ${fmtMoney(a.cost)}. You have ${fmtMoney(p.money)}.` };
  markUsed(s, 'work_' + id);
  if (a.cost) p.money -= a.cost;
  const before = [p.job.performance, p.job.progress];
  const text = a.run(s, p.job);
  const d = [p.job.performance - before[0], p.job.progress - before[1]];
  return { ok: true, title: a.label, text: `${text}${d[0] ? ` Output ${d[0] > 0 ? '+' : ''}${Math.round(d[0])}.` : ''}${d[1] ? ` Promotion progress +${Math.round(d[1])}.` : ''}` };
});

// The last two steps have to be earned, not waited for. Returns what is missing.
function promotionGate(s) {
  const j = s.person.job;
  const c = CAREERS_BY_ID[j.careerId];
  const need = Math.max(1, Math.ceil(c.pace[j.level] * 0.8));
  if (j.levelYears < need) return `Needs ${need} year${need > 1 ? 's' : ''} at this level. You have ${j.levelYears}.`;
  if (j.level === 3 && j.performance < 70 && j.bond < 70) return 'Needs output of 70, or the boss on your side at 70.';
  if (j.level === 4) {
    if (j.performance < 78) return `The top job needs output of 78. Yours is ${Math.round(j.performance)}.`;
    const d = typeof ensureSpec === 'function' ? ensureSpec(j) : null;
    if (d) { const avg = specAverage(d, j); if (avg < 58) return `The top job needs a stronger record. Your average below is ${Math.round(avg)} of 58.`; }
  }
  return null;
}
function promotionOdds(s) {
  const j = s.person.job;
  return Math.round(clamp(j.progress * 0.5 + j.performance * 0.25 + (j.bond - 50) / 3 + (economyOf(s).score - 55) / 5, 5, 92));
}
registerPopup('promotion', s => {
  const j = s.person.job;
  if (!j) return null;
  const c = CAREERS_BY_ID[j.careerId];
  const top = j.level >= c.ladder.length - 1;
  return {
    title: 'Ask for promotion', text: top ? 'There is nothing above you but the roof.' : `Next: ${c.ladder[j.level + 1]}, from ${fmtMoney(c.salary[j.level + 1])}. Progress ${Math.round(j.progress)} of 100, output ${Math.round(j.performance)}.`, meter: j.progress || 1,
    options: top ? [] : [{ label: 'Make your case', desc: `About a ${promotionOdds(s)}% chance. A no costs you some standing.`, act: 'promotion_ask', args: [],
      locked: usedThisYear(s, 'work_promo') ? 'You asked this year.' : j.progress < 50 ? 'Needs progress of 50. Good work builds it every year.' : promotionGate(s) }]
  };
});
registerAct('promotion_ask', s => {
  const j = s.person.job;
  if (!j || usedThisYear(s, 'work_promo') || j.progress < 50 || promotionGate(s)) return null;
  markUsed(s, 'work_promo');
  if (rand(1, 100) <= promotionOdds(s)) { promote(s); return { ok: true, title: 'Promoted', text: `You are now ${jobTitle(j)} on ${fmtMoney(jobSalary(j))} a year. The chair is worse. The door is better.` }; }
  j.progress = clamp(j.progress - 15, 0, 100);
  j.bond = clamp(j.bond - 5, 0, 100);
  adjust(s, { happiness: -4 });
  return { ok: true, title: 'Not this time', text: '"You are very nearly there," they said, and looked at the clock.' };
});
function promote(s) {
  const j = s.person.job;
  const c = CAREERS_BY_ID[j.careerId];
  if (j.level >= c.ladder.length - 1) return;
  const before = jobSalary(j);
  j.level++;
  j.levelYears = 0;
  j.progress = 0;
  j.raise = Math.max(1, (j.raise || 1) * 0.94);
  if (jobSalary(j) < before) j.raise *= before / jobSalary(j);
  notePeak(s.person);
  if (j.level === c.ladder.length - 1) s.person.topJob = jobTitle(j);
  adjust(s, { happiness: 9 });
  log(s, `You were promoted to ${jobTitle(j)}, on ${fmtMoney(jobSalary(j))} a year.`, 'career');
}

registerPopup('raise', s => {
  const j = s.person.job;
  if (!j) return null;
  const used = usedThisYear(s, 'work_raise') ? 'You asked this year.' : null;
  return {
    title: 'Ask for a raise', text: `You earn ${fmtMoney(jobSalary(j))} a year. How do you open?`,
    options: [
      { label: 'With results', desc: 'Best when your output is high.', act: 'raise_ask', args: ['results'], locked: used },
      { label: 'With the market', desc: 'Best when the economy is good.', act: 'raise_ask', args: ['market'], locked: used },
      { label: 'With loyalty', desc: 'Best after five years or more.', act: 'raise_ask', args: ['loyalty'], locked: used }
    ]
  };
});
registerAct('raise_ask', (s, how) => {
  const j = s.person.job;
  if (!j || usedThisYear(s, 'work_raise')) return null;
  markUsed(s, 'work_raise');
  const base = { results: j.performance - 25, market: economyOf(s).score - 10 + s.person.stats.smarts / 5, loyalty: 15 + j.years * 7 }[how] + (j.bond - 50) / 3;
  const strong = rand(1, 100) <= clamp(base, 8, 90);
  return { popup: 'raise_offer', args: [strong ? rand(5, 9) : rand(0, 3)] };
});
registerPopup('raise_offer', (s, pct) => pct < 1
  ? { title: 'A slow shake of the head', text: '"Not this year." It was said kindly, which made it worse.', options: [{ label: 'Take it well', act: 'raise_done', args: [0, false] }], close: null }
  : { title: `They offer ${pct}%`, text: `That would make it ${fmtMoney(jobSalary(s.person.job) * (1 + pct / 100))} a year.`, close: null,
    options: [{ label: 'Accept', act: 'raise_done', args: [pct, false] }, { label: `Ask for ${pct * 2}%`, desc: 'They may agree, or take the offer back.', act: 'raise_done', args: [pct * 2, true] }] });
POPUP_LEAVE.raise_offer = (s, pct) => (pct < 1 ? null : ACTS.raise_done(s, pct, false)); // saying nothing is a yes
registerAct('raise_done', (s, pct, pushy) => {
  const j = s.person.job;
  if (!j) return null;
  if (!pct) return null;
  if (pushy && rand(1, 100) > 42 + (j.bond - 50) / 2) { j.bond = clamp(j.bond - 8, 0, 100); return { ok: true, title: 'Too far', text: 'The offer went back in the drawer. You heard it click.' }; }
  j.raise = (j.raise || 1) * (1 + pct / 100);
  adjust(s, { happiness: 5 });
  log(s, `You got a ${pct}% raise.`, 'career');
  return { ok: true, title: 'Agreed', text: `You now earn ${fmtMoney(jobSalary(j))} a year.` };
});

registerPopup('hours', s => !s.person.job ? null : ({
  title: 'Change how you work',
  options: [['office', 'In the office', 'Boss notices you more.'], ['home', 'From home', 'Less stress, slower promotion.'], ['four', 'Four-day week', '8% less pay, much less stress.'], ['half', 'Half days', 'Half the pay, much more free time.']].map(([id, label, desc]) =>
    ({ label, desc, act: 'hours_set', args: [id], locked: s.person.job && s.person.job.hours === id ? 'This is what you do now.' : usedThisYear(s, 'work_hours') ? 'You asked this year.' : null }))
}));
registerAct('hours_set', (s, id) => {
  const j = s.person.job;
  if (!j) return null;
  markUsed(s, 'work_hours');
  if (id !== 'office' && rand(1, 100) > 45 + j.performance / 3) { j.bond = clamp(j.bond - 3, 0, 100); return { ok: true, text: 'They would love to, they said, but not in this quarter, or any other.' }; }
  j.hours = id;
  return { ok: true, text: { office: 'You got your desk back, and somebody else\'s mug.', home: 'Your commute is now eleven steps.', four: 'Fridays belong to you.', half: 'You leave at one. People look at you as if you were a bird.' }[id] };
});
registerPopup('pension', s => !s.person.job ? null : ({
  title: 'Workplace pension', text: `Pot: ${fmtMoney(s.person.pensionPot || 0)}. Your employer adds 3%, and it grows about 5% a year. You draw on it when you retire.`,
  options: [0, 3, 5, 8, 15].map(p => ({ label: p ? `Pay in ${p}%` : 'Opt out', desc: p ? `${fmtMoney(jobSalary(s.person.job) * p / 100)} a year from your pay.` : 'Keep all of your pay. Your employer pays nothing either.', act: 'pension_set', args: [p], locked: s.person.job.pension === p ? 'Your choice now.' : null }))
}));
registerAct('pension_set', (s, p) => { if (s.person.job) s.person.job.pension = p; return { popup: 'pension' }; });

registerPopup('colleague', (s, i) => {
  const c = s.person.job && s.person.job.team[i];
  if (!c) return null;
  const used = usedThisYear(s, 'team_' + i) ? 'You had your moment this year.' : null;
  const o = [{ label: 'Buy them a coffee', desc: 'They like you a little more.', act: 'team', args: [i, 'coffee'], locked: used }];
  if (c.role === 'mentor') o.push({ label: 'Ask for advice', desc: 'Learn from their experience.', act: 'team', args: [i, 'advice'], locked: used });
  if (c.role === 'rival') o.push({ label: 'Clear the air', desc: 'It could go either way.', act: 'team', args: [i, 'truce'], locked: used }, { label: 'Undermine them', desc: 'Helps your career, harms karma, and may come out.', act: 'team', args: [i, 'undermine'], locked: used });
  if (c.role === 'ally') o.push({ label: 'Cover for each other', desc: 'You both get more done.', act: 'team', args: [i, 'cover'], locked: used });
  if (c.bond >= 70 && c.role !== 'rival') o.push({ label: 'See them outside work', desc: 'They become a friend.', act: 'team', args: [i, 'friend'], locked: used });
  return { title: `${c.first} ${c.last}`, text: `${TEAM_ROLES[c.role]}. Bond ${Math.round(c.bond)}.`, meter: c.bond || 1, options: o };
});
registerAct('team', (s, i, what) => {
  const j = s.person.job;
  const c = j && j.team[i];
  if (!c || usedThisYear(s, 'team_' + i)) return null;
  markUsed(s, 'team_' + i);
  const up = v => { c.bond = clamp(c.bond + v, 0, 100); };
  if (what === 'coffee') { up(rand(6, 12)); return { ok: true, text: `${c.first} takes it black, as it turns out.` }; }
  if (what === 'advice') { up(5); j.progress = clamp(j.progress + 10, 0, 100); return { ok: true, text: `"Finish things," said ${c.first}. "Nobody finishes things." Promotion progress +10.` }; }
  if (what === 'cover') { up(6); j.performance = clamp(j.performance + 7, 0, 100); adjust(s, { stress: -3 }); return { ok: true, text: `Between you and ${c.first}, there was one very good employee. Output +7.` }; }
  if (what === 'truce') { if (statCheck(s.person.stats.karma, 45, 'karma')) { up(30); if (c.bond >= 55) c.role = 'ally'; return { ok: true, text: `It turned out ${c.first} thought you hated them.` }; } up(-8); return { ok: true, text: `${c.first} said there was no problem, twice, with a smile like a drawer.` }; }
  if (what === 'undermine') {
    if (statCheck(s.person.stats.crime + 15, 45, 'crime')) { up(-15); j.progress = clamp(j.progress + 14, 0, 100); adjust(s, { karma: -5, crime: 2 }); return { ok: true, text: `A date moved in a calendar. ${c.first} missed the meeting that mattered. Promotion progress +14.` }; }
    up(-20); j.bond = clamp(j.bond - 15, 0, 100); adjust(s, { karma: -5, stress: 6 }); return { ok: true, text: 'The email went to the wrong person, who was the right person.' };
  }
  const f = addPerson(s, 'friend', { first: c.first, last: c.last, age: clamp(s.person.age + rand(-8, 8), 18, 70), closeness: 60, job: CAREERS_BY_ID[j.careerId].name });
  ensureTalk(f);
  j.team[i] = Object.assign(freshTeam().find(x => x.role === c.role), { bond: 45 });
  return { ok: true, text: `You and ${c.first} went for one drink. It was four. You have a new friend.` };
});

// Every field has one thing that pays and should not be done.
const TEMPTATIONS = { gaming: 'Lose a match, for money', service: 'Skim the till', kitchen: 'Sell stock out the back', trades: 'Do cash jobs with their tools', office: 'Pad your expenses', tech: 'Sell user data', health: 'Take medicine from the store', public: 'Take a bribe', law: 'Move client money', education: 'Sell exam papers', science: 'Fake a result', creative: 'Sell copied work', media: 'Take money for a story', finance: 'Trade on a secret', engineering: 'Sign off a bad part', property: 'Hide the damp', aviation: 'Carry a package' };
registerAct('tempt', s => {
  const p = s.person;
  const j = p.job;
  if (!j || usedThisYear(s, 'work_tempt')) return null;
  markUsed(s, 'work_tempt');
  const take = Math.round(jobSalary(j) * rand(8, 25) / 100);
  if (statCheck(p.stats.crime + 20, 50, 'crime')) {
    p.money += take;
    adjust(s, { crime: 4, karma: -6, stress: 4 });
    addLawHeat(s, 6);
    return { ok: true, title: TEMPTATIONS[CAREERS_BY_ID[j.careerId].field], text: `Nobody noticed. ${fmtMoney(take)}, and a habit of checking behind you.` };
  }
  adjust(s, { crime: 2, karma: -6, stress: 12 });
  const place = j.employer;
  endJob(s, 'dismissed');
  openCase(s, 'theft from an employer', 1);
  log(s, `You were caught stealing from ${place} and dismissed.`, 'crime');
  return null;
});

function quitJob(s, how) {
  const p = s.person;
  if (!p.job) return { ok: false, text: "You don't have a job." };
  const t = jobTitle(p.job);
  endJob(s, 'resigned');
  adjust(s, how === 'loud' ? { happiness: 8, stress: -12, karma: -2 } : { stress: -6 });
  const text = how === 'loud' ? 'You said everything you had been saving, from the top of the stairs.' : 'You shook hands, returned the key and took your plant.';
  log(s, `You left your job as ${t}.`, 'career');
  return { ok: true, text };
}
registerPopup('quit', () => ({ title: 'Leave your job?', options: [{ label: 'Give notice', desc: 'Leave on good terms.', act: 'quit', args: ['notice'] }, { label: 'Walk out', desc: 'Leave at once. Bad for your name.', act: 'quit', args: ['loud'] }], close: 'Stay' }));
registerAct('quit', (s, how) => quitJob(s, how));
registerAct('retire', s => {
  const p = s.person;
  if (!p.job || p.age < 55) return null;
  const work = Math.min(40, p.workYears || 0) / 40;
  p.pension = Math.round(jobSalary(p.job) * 0.32 * work + (p.pensionPot || 0) / 18);
  const t = jobTitle(p.job);
  endJob(s, 'retired');
  p.retired = true;
  s.jobBoard = [];
  adjust(s, { happiness: 10, stress: -15 });
  log(s, `You retired as ${t}, with ${fmtMoney(p.pension)} a year.`, 'milestone');
  return { ok: true, title: 'The last day', text: `There was a card with forty names on it, and a clock, which seemed unkind. You will have ${fmtMoney(p.pension)} a year.` };
});

/* ---------------- Every year ---------------- */

function yearWork(s) {
  const p = s.person;
  const j = p.job;
  s.applied = 0;
  if (!j) {
    if (p.age >= 19 && !p.retired && !p.education.enrolled && !p.prison && !(typeof hasVenture === 'function' && hasVenture(s))) adjust(s, { happiness: -3 });
    return;
  }
  const c = CAREERS_BY_ID[j.careerId];
  if (j.partTime && p.age >= 18 && !p.education.enrolled) {
    j.partTime = false;
    log(s, `You finished studying, so ${j.employer} gave you full hours: ${jobTitle(j)}, ${fmtMoney(jobSalary(j))} a year.`, 'career');
  }
  p.workYears = (p.workYears || 0) + 1;
  p.experience[c.field] = (p.experience[c.field] || 0) + (j.partTime ? 0.5 : 1);
  p.careerYears[c.id] = (p.careerYears[c.id] || 0) + (j.partTime ? 0.5 : 1);
  if (c.cleanRecord && p.crime.record > 0 && !j.partTime) { loseJob(s, `Your employer found your criminal record. You are no longer ${/^[AEIOU]/.test(jobTitle(j)) ? 'an' : 'a'} ${jobTitle(j).toLowerCase()}.`, 'dismissed'); return; }
  j.years++;
  j.levelYears++;
  const drag = p.stats.stress > 75 ? 6 : 0;
  j.performance = clamp(Math.round(j.performance + (58 - j.performance) * 0.12 + rand(-6, 6) + (p.stats.smarts - 50) / 20 - drag - (j.burnout > 70 ? 8 : 0)), 0, 100);
  j.burnout = clamp(j.burnout - 6 + (p.stats.stress > 65 ? 12 : 0) - (j.hours === 'home' ? 4 : j.hours === 'four' ? 10 : 0), 0, 100);
  adjust(s, { stress: c.stress - 2 - (j.partTime ? 1 : 0) - (j.hours === 'four' ? 3 : j.hours === 'half' ? 5 : j.hours === 'home' ? 1 : 0) - (j.leave ? 4 : 0) });
  if (!j.partTime && !j.leave && j.level < c.pace.length) j.progress = clamp(Math.round(j.progress + 100 / c.pace[j.level] * clamp(0.15 + j.performance / 95, 0.2, 1.15) + (j.hours === 'home' ? -3 : j.hours === 'half' ? -9 : 0)), 0, 100);
  j.team.forEach(t => { t.bond = clamp(t.bond - 3, 0, 100); });
  // Pension: your share comes out of pay in yearMoney.
  if (!j.partTime && j.pension > 0) p.pensionPot = Math.round((p.pensionPot || 0) * 1.05 + jobSalary(j) * (j.pension + 3) / 100);
  else if (p.pensionPot) p.pensionPot = Math.round(p.pensionPot * 1.05);
  // A raise for good work, when there is money about.
  if (j.performance >= 68 && chance(0.5 * economyFactor(s))) { const r = rand(2, 5); j.raise = (j.raise || 1) * (1 + r / 100); }
  if (!j.partTime && j.progress >= 100 && j.level < c.ladder.length - 1 && !promotionGate(s) && chance(0.5)) promote(s);
  // Losing it: bad work, or bad times.
  if (j.performance < 25) {
    j.warnings++;
    if (j.warnings >= 2 && chance(0.6)) { loseJob(s, `You were fired as ${jobTitle(j)}.`, 'fired'); return; }
    log(s, 'You had a written warning at work. They had it framed in their minds.', 'career');
  } else if (j.warnings) j.warnings--;
  if (!j.partTime && chance((100 - c.stability) / 100 * (economyOf(s).score < 40 ? 0.14 : 0.03))) {
    const pay = Math.round(jobSalary(j) * Math.min(1, j.years / 12));
    p.money += pay;
    loseJob(s, `${cap(j.employer)} let people go, and you were one of them. You got ${fmtMoney(pay)} on the way out.`, 'laid off');
  }
}
function loseJob(s, text, why) {
  log(s, text, 'career');
  endJob(s, why);
  adjust(s, { happiness: -12, stress: 8 });
}

/* ---------------- Old saves ---------------- */

function ensureWork(s) {
  const p = s.person;
  p.experience = p.experience || {};
  p.workHistory = p.workHistory || [];
  p.interns = p.interns || {};
  p.pensionPot = p.pensionPot || 0;
  p.workYears = p.workYears || (p.job ? p.job.years : 0);
  p.careerYears = p.careerYears || (p.job ? { [p.job.careerId]: p.job.years } : {});
  p.peak = p.peak || {};
  p.bestLevel = p.bestLevel || 0;
  s.jobBoard = (s.jobBoard || []).filter(x => CAREERS_BY_ID[x.careerId]);
  s.jobBoard.forEach(x => { x.employer = x.employer || pick(EMPLOYERS[CAREERS_BY_ID[x.careerId].field]); });
  if (p.job && !CAREERS_BY_ID[p.job.careerId]) p.job = null;
  // Three-level jobs from before this phase become levels 1, 3 and 5.
  if (p.job && p.job.v) notePeak(p);
  if (p.job && !p.job.v) p.job = freshJob(CAREERS_BY_ID[p.job.careerId], Object.assign({}, p.job, { level: [0, 2, 4][p.job.level] || 0, v: 2 }));
}
registerSystem({ id: 'work', order: 8, init: ensureWork, migrate: ensureWork, heir: (oldS, ns) => ensureWork(ns) });

/* ---------------- Where a job leads ---------------- */

registerPopup('career_map', (s, id) => {
  const c = CAREERS_BY_ID[id];
  if (!c) return null;
  const p = s.person;
  const j = p.job && p.job.careerId === id ? p.job : null;
  const ladder = c.ladder.map((t, i) => `<div class="kv"><span class="${j && j.level === i ? '' : 'muted'}">${j && j.level === i ? '<b>You are here:</b> ' : ''}${t}</span><span>${fmtMoney(c.salary[i])}</span></div>`).join('');
  const years = (p.careerYears || {})[id] || 0;
  const out = CAREER_PATHS.filter(x => x[0] === id);
  const total = c.pace.reduce((a, b) => a + b, 0);
  return { title: `${c.name}: the path`, text: `About ${c.pace[0]} years to the first step, and around ${total} to the top for someone very good. The last two steps need strong work, not just time.`, html: `${ladder}${out.length ? '<h3 style="margin-top:14px">It can lead to</h3>' : ''}`,
    options: out.map(([, need, to, level]) => { const t = CAREERS_BY_ID[to]; const miss = jobBlockers(s, t); return { label: `${t.name}, starting as ${t.ladder[level].toLowerCase()}`, desc: `After ${need} years here (you have ${Math.floor(years)}). ${miss.length ? `Also: ${miss.join('. ')}.` : 'You have everything else.'}`, act: 'popup_open', args: ['career_map', to] }; }) };
});

/* ---------------- The Career screen ---------------- */

let BOARD_OPEN_ONLY = true;
let BOARD_FIELD = 'all';
let BOARD_DOWN = false;
function uiBoard(key, v) { if (key === 'open') { BOARD_OPEN_ONLY = v; BOARD_DOWN = false; } else if (key === 'down') BOARD_DOWN = v; else BOARD_FIELD = v; render(); }

// The My work tab. renderCareer() in jobhunt.js puts the tabs round it.
function renderMyWork() {
  const p = G.person;
  const eco = economyOf(G);
  const j = p.job;
  const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;
  if (p.prison) return `<div class="card"><h2>Prison</h2><div>You're serving time for ${p.prison.reason}. ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left.</div></div>`;
  let html = `<div class="card"><h2>The economy: ${PHASES[eco.phase].label}</h2><div class="muted">${PHASES[eco.phase].text}</div>${statBar('Confidence', eco.score)}</div>`;
  if (j) {
    const c = CAREERS_BY_ID[j.careerId];
    const act = (id, a) => { const used = usedThisYear(G, 'work_' + id); return optionButton({ label: a.label, desc: a.desc, fx: (a.fx || []).concat(a.cost ? [[fmtMoney(a.cost), 'cost']] : []), act: 'work', args: [id], locked: used ? 'Done this year.' : a.cost && p.money < a.cost ? `Needs ${fmtMoney(a.cost)}. You have ${fmtMoney(p.money)}.` : null }); };
    html += `<div class="card"><h2>${esc(jobTitle(j))}</h2><div class="muted">${esc(cap(j.employer))}, ${JOB_FIELDS[c.field].toLowerCase()}</div>
      ${kv('Pay before tax', `${fmtMoney(jobSalary(j))} a year`)}${kv('Time here', `${j.years} year${j.years === 1 ? '' : 's'}`)}
      ${statBar('Output', j.performance)}${j.partTime ? '' : statBar('Progress to promotion', j.progress)}${statBar('Boss', j.bond)}${statBar('Burnout', j.burnout, true)}
      ${j.partTime ? '' : `<div class="row wrap">${actBtn('Where this leads', 'popup_open', ['career_map', j.careerId])}</div>`}
      ${j.warnings ? `<div class="warn small">You have ${j.warnings} warning${j.warnings > 1 ? 's' : ''}.</div>` : ''}</div>
      ${typeof renderSpecialism === 'function' && !j.partTime ? renderSpecialism(G) : ''}
      <div class="card"><h2>This year at work</h2><div class="opts">${Object.entries(WORK_ACTIONS).map(([id, a]) => act(id, a)).join('')}
        ${j.partTime ? '' : optionButton({ label: 'Ask for promotion', desc: `Progress ${Math.round(j.progress)} of 100.`, act: 'popup_open', args: ['promotion'] })}
        ${optionButton({ label: 'Ask for a raise', desc: 'Choose how to ask.', act: 'popup_open', args: ['raise'] })}
        ${optionButton({ label: TEMPTATIONS[c.field], desc: 'Pays well. You can lose your job and go to court.', fx: [['Heat', 'down']], act: 'tempt', args: [], locked: usedThisYear(G, 'work_tempt') ? 'Done this year.' : null })}</div></div>
      <div class="card"><h2>People at work</h2>${j.chief ? `<button class="person" ${actAttr('popup_open', 'chief')}><span class="avatar">${renderAvatar({ skin: hashId(j.chief.first + j.chief.last) % 6, hair: hashId(j.chief.last) % 6, style: hashId(j.chief.first) % 6 }, 54, 3)}</span><span class="person-info"><span class="item-title">${esc(j.chief.first)} ${esc(j.chief.last)}</span><span class="muted small" style="display:block">Your boss. ${CHIEFS[j.chief.nature].label}. Thinks ${j.bond >= 65 ? 'well' : j.bond >= 40 ? 'something' : 'the worst'} of you.</span></span></button>` : ''}${j.team.map((t, i) => `<button class="person" ${actAttr('popup_open', 'colleague', i)}><span class="avatar">${renderAvatar({ skin: hashId(t.first + t.last) % 6, hair: hashId(t.last) % 6, style: hashId(t.first) % 6 }, 38, i)}</span>
        <span class="person-info"><span class="item-title">${esc(t.first)} ${esc(t.last)}</span><span class="muted small" style="display:block">${TEAM_ROLES[t.role]}, bond ${Math.round(t.bond)}</span></span></button>`).join('')}</div>
      <div class="card"><h2>Terms</h2>${j.partTime ? '' : kv('Pension', `${j.pension}% (pot ${fmtMoney(p.pensionPot)})`)}${kv('Hours', { office: 'In the office', home: 'From home', four: 'Four-day week', half: 'Half days' }[j.hours])}
        <div class="row wrap">${j.partTime ? '' : actBtn('Pension', 'popup_open', ['pension']) + actBtn('Hours', 'popup_open', ['hours'])}${j.partTime ? '' : actBtn(j.leave ? 'On leave' : 'Take a year', 'popup_open', ['leave'])}${actBtn('Resign', 'popup_open', ['quit'])}${p.age >= 55 && !j.partTime ? actBtn('Retire', 'retire', []) : ''}</div></div>`;
  } else if (p.retired) html += `<div class="card"><h2>Retired</h2>${kv('Pension', `${fmtMoney(p.pension + (p.servicePension || 0))} a year`)}<div class="opts" style="margin-top:10px">${optionButton({ label: 'What now?', icon: '🌴', desc: 'Advise, teach, build, or go back.', act: 'popup_open', args: ['after_work'] })}</div></div>`;
  else html += `<div class="card"><h2>Looking for work</h2><div class="muted">${p.age < 15 ? 'You can work part-time from 15.' : `Smarts ${Math.round(p.stats.smarts)}, Creative ${Math.round(p.stats.creative)}, Fitness ${Math.round(p.stats.fitness)}. ${EDUCATION_LABELS[p.education.level]}.`}</div></div>`;
  html += renderAlsoDoing();
  if (p.workHistory.length) html += `<div class="card"><h2>Work history</h2>${p.workHistory.slice().reverse().map(w => kv(esc(w.title), `${w.years} yr, ${fmtMoney(w.pay)}, ${w.why}`)).join('')}</div>`;
  return html;
}

function renderJobBoard() {
  const p = G.person;
  const rows = G.jobBoard.map((x, i) => ({ x, i, c: CAREERS_BY_ID[x.careerId], b: jobBlockers(G, CAREERS_BY_ID[x.careerId]) }));
  const shown = rows.filter(r => !!r.x.down === (BOARD_DOWN && rows.some(q => q.x.down))).filter(r => (!BOARD_OPEN_ONLY || BOARD_DOWN || !r.b.length) && (BOARD_FIELD === 'all' || r.c.field === BOARD_FIELD)).sort((a, b) => a.b.length - b.b.length || b.c.salary[0] - a.c.salary[0]);
  const fields = [...new Set(rows.map(r => r.c.field))];
  const chip = (on, label, code) => `<button class="chip ${on ? 'on' : ''}" onclick="${code}">${label}</button>`;
  return `<div class="card"><h2>Job board</h2><div class="muted small">${rows.filter(r => !r.x.down).length} openings this year. ${rows.filter(r => !r.b.length && !r.x.down).length} you qualify for. Four applications a year.</div>
    <div class="chips" style="margin-top:8px">${chip(BOARD_OPEN_ONLY && !BOARD_DOWN, 'I qualify', 'uiBoard(\'open\', true)')}${chip(!BOARD_OPEN_ONLY && !BOARD_DOWN, 'Show all', 'uiBoard(\'open\', false)')}${rows.some(r => r.x.down) ? chip(BOARD_DOWN, 'A step down', 'uiBoard(\'down\', true)') : ''}</div>
    <div class="chips" style="margin:8px 0">${chip(BOARD_FIELD === 'all', 'Any field', 'uiBoard(\'field\', \'all\')')}${fields.map(f => chip(BOARD_FIELD === f, JOB_FIELDS[f], `uiBoard('field', '${f}')`)).join('')}</div>
    <div class="opts">${shown.map(({ x, i, c, b }) => {
      const k = x.partTime ? 0.4 : 1;
      const start = x.partTime ? { level: 0, why: '' } : startLevel(G, c);
      const used = usedThisYear(G, 'apply_' + c.id) ? 'You applied this year.' : p.education.enrolled && !p.education.evening && !x.partTime ? 'You study in the daytime. Change to nights or online first (Education).' : null;
      return optionButton({ label: `${x.partTime ? 'Part-time ' : ''}${x.partTime ? c.name.toLowerCase() : start.level ? c.ladder[start.level] : c.name}`, desc: `${cap(x.employer)}. Steady: ${c.stability >= 75 ? 'very' : c.stability >= 50 ? 'fairly' : 'not very'}.${start.level ? ` ${cap(c.name)}: ${start.why}.` : ''}`, act: 'apply', args: [i],
        fx: [[`${fmtMoney(c.salary[start.level] * k)} to start`], ...(x.partTime ? [] : [[`${fmtMoney(c.salary[c.salary.length - 1])} at the top`]])], locked: b.length ? `${b.join('. ')}.` : used });
    }).join('') || '<div class="muted">Nothing here right now. Try "Show all" to see what you could work toward.</div>'}</div>
    ${p.age >= 17 && p.age <= 28 ? `<div class="row wrap">${actBtn('Internships', 'popup_open', ['internships'])}</div>` : ''}</div>`;
}
