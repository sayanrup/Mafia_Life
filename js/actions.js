/* ============================================================
   SECOND CHANCE - player actions (Activities, People, Career)
   Every action can be used once per year. Each returns
   { ok, text } and the UI shows the text as a result banner.
   ============================================================ */

function usedThisYear(s, key) { return !!s.used[key]; }
function markUsed(s, key) { s.used[key] = true; }

/* ---------------- Action groups (tiles on the Actions tab) ----------------
   cap = actions per year from that group (0 = no limit). */
defineActionGroup('Baby', { order: 5, cap: 0, desc: 'Being little is hard work.' });
defineActionGroup('Study', { order: 10, cap: 3, desc: 'Smarts, Creative and grades.' });
defineActionGroup('Exercise', { order: 20, cap: 2, desc: 'Fitness, health and looks.' });
defineActionGroup('Mind & Wellbeing', { order: 30, cap: 2, desc: 'Stress down, happiness up.' });
defineActionGroup('Socialise', { order: 40, cap: 2, desc: 'Friends, parties and dates.' });
defineActionGroup('Self-Care', { order: 50, cap: 2, desc: 'Doctors, rest and habits.' });
defineActionGroup('Chores', { order: 55, cap: 2, desc: 'Earn pocket money.' });
defineActionGroup('Leisure', { order: 60, cap: 2, desc: 'Fun, trips and odd jobs.' });
defineActionGroup('Volunteer', { order: 65, cap: 1, desc: 'Karma and a warm feeling.' });
defineActionGroup('Mischief', { order: 70, cap: 2, desc: 'Build Street Smarts. Risk getting caught.' });
defineActionGroup('Life', { order: 90, cap: 0, desc: 'Big life moves.' });
defineActionGroup('Prison Life', { order: 1, cap: 2, desc: 'Getting through your sentence.' });

function groupUsedCount(s, group) {
  return (s.groupUsed && s.groupUsed[group]) || 0;
}

function groupFull(s, group) {
  const cap = groupCap(group);
  return cap > 0 && groupUsedCount(s, group) >= cap;
}

/* ---------------- Activities ---------------- */

const ACTIVITIES = [
  // Baby & toddler
  { id: 'nap', group: 'Baby', label: 'Nap', desc: 'Sleep like a baby.', minAge: 0, maxAge: 3,
    run: s => { adjust(s, { health: 2, happiness: 2 }); return 'You took a long, glorious nap.'; } },
  { id: 'cry', group: 'Baby', label: 'Cry for attention', desc: 'Works every time.', minAge: 0, maxAge: 3,
    run: s => { parents(s).forEach(n => adjustCloseness(n, 2)); adjust(s, { happiness: 3 }); return 'You cried until someone picked you up. Success.'; } },
  { id: 'play', group: 'Leisure', label: 'Play', desc: 'Run around, make a mess.', minAge: 1, maxAge: 12,
    run: s => { adjust(s, { happiness: 5, fitness: 2 }); return 'You played until you were exhausted.'; } },

  // Mind & Body
  { id: 'study', group: 'Study', label: 'Study', desc: 'Smarts up, grades up, a little stress.', minAge: 5,
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 6, 0, 100); adjust(s, { smarts: rand(1, 3), stress: 2 }); return e.enrolled ? 'You hit the books. Your grades improved.' : 'You spent the year learning new things.'; } },
  { id: 'read', group: 'Study', label: 'Read a book', desc: 'A quiet way to get smarter.', minAge: 4,
    run: s => { adjust(s, { smarts: rand(1, 2), happiness: 1, stress: -2 }); return `You read ${pick(['a mystery novel', 'a history book', 'a biography', 'a sci-fi epic', 'a self-help book'])}.`; } },
  { id: 'workout', group: 'Exercise', label: 'Home workout', desc: 'Free. Fitness and health up, stress down.', minAge: 12,
    run: s => { adjust(s, { fitness: rand(2, 5), health: 1, stress: -3 }); return 'You worked out regularly all year.'; } },
  { id: 'meditate', group: 'Mind & Wellbeing', label: 'Meditate', desc: 'Big stress relief.', minAge: 12,
    run: s => { adjust(s, { stress: -rand(8, 12), happiness: 2 }); return 'You built a daily meditation habit.'; } },
  { id: 'doctor', group: 'Self-Care', label: 'See a doctor', desc: 'Health up. $200 for adults.', minAge: 0, cost: s => s.person.age >= 18 ? 200 : 0,
    run: s => { adjust(s, { health: rand(4, 10) }); return s.person.flags.smoker ? 'The doctor patched you up and begged you to quit smoking.' : 'The doctor gave you a clean bill of health.'; } },
  { id: 'quit_smoking', group: 'Self-Care', label: 'Try to quit smoking', desc: 'Hard, but worth it.', minAge: 13, cond: s => s.person.flags.smoker,
    run: s => { if (chance(0.4)) { s.person.flags.smoker = false; adjust(s, { health: 4, happiness: 3 }); return 'You quit smoking for good!'; } adjust(s, { stress: 4 }); return 'You lasted three weeks before lighting up again.'; } },

  // Social
  { id: 'make_friend', group: 'Socialise', label: 'Make a friend', desc: 'Put yourself out there.', minAge: 4,
    run: s => { if (statCheck((s.person.stats.happiness + s.person.stats.looks) / 2, 45)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 4, 99), closeness: 55 }); adjust(s, { happiness: 4 }); return `You met ${f.first} and hit it off.`; } return "You tried to make a friend, but it didn't click."; } },
  { id: 'date', group: 'Socialise', label: 'Go on a date', desc: 'Find a partner.', minAge: 16, cond: s => !partnerOf(s),
    run: s => { if (statCheck(s.person.stats.looks, 50)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-4, 4), 16, 99), closeness: 60 }); adjust(s, { happiness: 8 }); return `You went on a date with ${n.first}. It went great. You're officially together!`; } adjust(s, { happiness: -3 }); return pick(['Your date spent the whole night on their phone.', 'Your date never showed up.', 'There was zero chemistry.']); } },

  // Leisure
  { id: 'party', group: 'Socialise', label: 'Go out partying', desc: 'Fun now, regret later.', minAge: 16, maxAge: 45,
    run: s => { adjust(s, { happiness: 6, stress: -5, health: -2 }); if (!partnerOf(s) && chance(0.15)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-3, 3), 16, 99), closeness: 50 }); return `You met ${n.first} on the dance floor. You're seeing each other now.`; } return 'You had a wild night out.'; } },
  { id: 'vacation', group: 'Leisure', label: 'Take a vacation', desc: 'Happiness up, stress way down. $2,500.', minAge: 18, cost: () => 2500,
    run: s => { adjust(s, { happiness: 12, stress: -20 }); return `You took a trip to ${pick(['the mountains', 'a tropical island', 'a big European city', 'a quiet lake cabin', 'a desert road trip'])}.`; } },
  { id: 'gig', group: 'Leisure', label: 'Pick up gig work', desc: 'Quick cash, a bit of stress.', minAge: 16,
    run: s => { const pay = rand(300, 1200); adjust(s, { money: pay, stress: 3 }); return `You picked up gig work and earned ${fmtMoney(pay)}.`; } },

  // Life
  { id: 'move_out', group: 'Life', label: 'Move out', desc: `Rent your own place (${fmtMoney(RENT_PER_YEAR)}/yr).`, minAge: 18, cond: s => s.person.housing === 'parents',
    run: s => { s.person.housing = 'renting'; adjust(s, { happiness: 6 }); return 'You moved into your own apartment.'; } },
  { id: 'move_home', group: 'Life', label: 'Move back home', desc: 'Save on rent. Pride takes a hit.', minAge: 18, cond: s => s.person.housing === 'renting' && parents(s).length > 0,
    run: s => { s.person.housing = 'parents'; adjust(s, { happiness: -4 }); return 'You moved back in with your parents.'; } },
  { id: 'adopt', group: 'Life', label: 'Adopt a child', desc: 'Costs $15,000.', minAge: 25, maxAge: 55, cost: () => 15000,
    run: s => { const c = addPerson(s, 'child', { age: rand(0, 6), last: s.person.last, closeness: 70 }); adjust(s, { happiness: 12 }); return `You adopted ${c.first}, age ${c.age}. Welcome home!`; } }
];

function availableActivities(s) {
  const age = s.person.age;
  const jailed = !!s.person.prison;
  return ACTIVITIES.filter(a => {
    if (jailed ? !(a.prison || a.prisonOnly) : a.prisonOnly) return false;
    return age >= a.minAge && (a.maxAge === undefined || age <= a.maxAge) && (!a.cond || a.cond(s));
  });
}

function doActivity(s, id) {
  const a = availableActivities(s).find(x => x.id === id);
  if (!a) return { ok: false, text: "You can't do that right now." };
  const key = 'act_' + id;
  if (usedThisYear(s, key)) return { ok: false, text: "You've already done that this year." };
  if (groupFull(s, a.group)) return { ok: false, text: `You've used all ${groupCap(a.group)} ${a.group} actions this year. Age up to do more.` };
  const cost = a.cost ? a.cost(s) : 0;
  if (cost > s.person.money) return { ok: false, text: `You need ${fmtMoney(cost)} for that.` };
  if (cost) s.person.money -= cost;
  markUsed(s, key);
  s.groupUsed = s.groupUsed || {};
  s.groupUsed[a.group] = groupUsedCount(s, a.group) + 1;
  const before = effectSnapshot(s);
  const text = a.run(s);
  log(s, text, 'action');
  return { ok: true, text: text + effectSummary(s, before) };
}

/* ---------------- People ---------------- */

// Other files can add person actions:
//   PERSON_ACTION_HOOKS.push((s, n, acts) => acts.push({ id, label }))
//   PERSON_ACTION_HANDLERS[id] = (s, n) => 'result text' or { ok: false, text }
const PERSON_ACTION_HOOKS = [];
const PERSON_ACTION_HANDLERS = {};

function personActions(s, n) {
  const p = s.person;
  const acts = [];
  if (!n.alive) return acts;
  if (p.prison) return [{ id: 'chat', label: 'Prison visit' }];
  const isParent = n.role === 'mother' || n.role === 'father';
  acts.push({ id: 'chat', label: 'Chat' });
  acts.push({ id: 'time', label: 'Spend time' });
  if (p.age >= 10 && n.role !== 'ex') acts.push({ id: 'gift', label: 'Gift ($100)' });
  if (isParent && p.age >= 6) acts.push({ id: 'ask_money', label: 'Ask for money' });
  if (n.role !== 'child' || n.age >= 13) acts.push({ id: 'argue', label: 'Argue' });
  if (n.role === 'partner' && p.age >= 18 && n.age >= 18) acts.push({ id: 'propose', label: 'Propose' });
  if (n.role === 'partner') acts.push({ id: 'break_up', label: 'Break up' });
  if ((n.role === 'spouse' || n.role === 'partner') && p.age >= 18 && p.age <= 48) acts.push({ id: 'baby', label: 'Try for a baby' });
  if (n.role === 'spouse') acts.push({ id: 'divorce', label: 'Divorce' });
  if (n.role === 'ex' && !partnerOf(s)) acts.push({ id: 'reconcile', label: 'Get back together' });
  for (const hook of PERSON_ACTION_HOOKS) hook(s, n, acts);
  return acts;
}

function doPersonAction(s, personId, actId) {
  const p = s.person;
  const n = s.people.find(x => x.id === personId);
  if (!n || !n.alive) return { ok: false, text: "They're no longer around." };
  const key = `p_${personId}_${actId}`;
  if (usedThisYear(s, key)) return { ok: false, text: `You've already done that with ${n.first} this year.` };

  let text;
  switch (actId) {
    case 'chat':
      adjustCloseness(n, rand(3, 7));
      adjust(s, { happiness: 1 });
      text = `You had a nice chat with ${n.first}.`;
      break;
    case 'time':
      adjustCloseness(n, rand(5, 10));
      adjust(s, { happiness: 3, stress: -2 });
      text = `You spent quality time with ${n.first}: ${pick(['dinner and a movie', 'a long walk', 'a day at the park', 'cooking together', 'a board game night'])}.`;
      break;
    case 'gift':
      if (p.money < 100) return { ok: false, text: 'You need $100 for a gift.' };
      p.money -= 100;
      adjustCloseness(n, rand(6, 12));
      text = `You gave ${n.first} ${pick(['flowers', 'a book', 'concert tickets', 'a nice watch', 'a homemade cake'])}. They loved it.`;
      break;
    case 'ask_money': {
      const generous = n.closeness >= 55 && chance(0.6);
      if (generous) {
        const base = s.familyWealth >= 100000 ? rand(500, 3000) : s.familyWealth >= 20000 ? rand(50, 500) : rand(5, 60);
        const amt = p.age < 13 ? Math.min(base, 50) : base;
        p.money += amt;
        adjustCloseness(n, -2);
        text = `${n.first} gave you ${fmtMoney(amt)}.`;
      } else {
        adjustCloseness(n, -4);
        text = `${n.first} said no. "Money doesn't grow on trees."`;
      }
      break;
    }
    case 'argue':
      adjustCloseness(n, -rand(8, 15));
      adjust(s, { stress: 3 });
      n.grudge = (n.grudge || 0) + 1;
      text = `You got into a heated argument with ${n.first}.`;
      break;
    case 'propose':
      if (n.together < 1) return { ok: false, text: "It's a bit soon. Give it at least a year." };
      if (n.closeness >= 60 && chance(0.85)) {
        n.role = 'spouse';
        const cost = Math.min(Math.max(0, p.money), 8000);
        p.money -= cost;
        adjust(s, { happiness: 15 });
        text = `${n.first} said yes! You got married${cost ? ` (the wedding cost ${fmtMoney(cost)})` : ' at city hall'}.`;
      } else {
        adjustCloseness(n, -10);
        adjust(s, { happiness: -10 });
        text = `${n.first} said they weren't ready.`;
      }
      break;
    case 'break_up':
      n.role = 'ex';
      n.together = 0;
      adjust(s, { happiness: -5 });
      text = `You broke up with ${n.first}.`;
      break;
    case 'baby':
      if (n.age > 48) return { ok: false, text: 'That ship may have sailed. You could adopt instead.' };
      if (chance(0.4)) {
        const kid = addPerson(s, 'child', { age: 0, last: p.last, closeness: 80 });
        adjust(s, { happiness: 12, stress: 5 });
        text = `You and ${n.first} welcomed a baby: ${kid.first}!`;
      } else {
        text = 'No baby this year. Maybe next year.';
      }
      break;
    case 'divorce':
      divorce(s, n, `You divorced ${n.first}.`);
      text = `You and ${n.first} are divorced.`;
      break;
    case 'reconcile':
      if (n.closeness >= 40 && chance(0.5)) {
        n.role = 'partner';
        adjustCloseness(n, 15);
        text = `You and ${n.first} got back together.`;
      } else {
        adjustCloseness(n, -5);
        text = `${n.first} wasn't interested in getting back together.`;
      }
      break;
    default: {
      const handler = PERSON_ACTION_HANDLERS[actId];
      if (!handler) return { ok: false, text: 'Unknown action.' };
      const res = handler(s, n);
      if (typeof res !== 'string') return res;
      text = res;
    }
  }
  markUsed(s, key);
  log(s, text, 'social');
  return { ok: true, text };
}

/* ---------------- Career & education ---------------- */

function applyForJob(s, boardIdx) {
  const p = s.person;
  const posting = s.jobBoard[boardIdx];
  if (!posting) return { ok: false, text: 'That opening is gone.' };
  if (p.education.enrolled === 'college' && !posting.partTime) return { ok: false, text: 'You can only work part-time while in college. Finish your degree first.' };
  if (usedThisYear(s, 'apply_' + posting.careerId)) return { ok: false, text: "You've already applied there this year." };
  const career = CAREERS_BY_ID[posting.careerId];
  markUsed(s, 'apply_' + posting.careerId);
  const blocker = meetsJobRequirements(s, career);
  if (blocker) return { ok: false, text: `Application rejected: ${blocker}.` };
  // Background checks: a criminal record makes employers nervous.
  const heatPenalty = p.law && p.law.heat > 40 ? 10 : 0;
  if (!statCheck((p.stats.smarts + p.stats.looks) / 2 + 15 - p.crime.record * 8 - heatPenalty, 50)) {
    const text = `You interviewed for ${career.ladder[0]} but didn't get the job.`;
    log(s, text, 'career');
    return { ok: true, text };
  }
  const prev = p.job;
  p.job = { careerId: career.id, level: 0, years: 0, levelYears: 0, performance: 55, raise: 1, partTime: !!posting.partTime };
  s.jobBoard.splice(boardIdx, 1);
  adjust(s, { happiness: 6 });
  const text = `You got the job! You're now a ${jobTitle(p.job)} earning ${fmtMoney(jobSalary(p.job))}/yr.${prev ? ` You left your old job as ${jobTitle(prev)}.` : ''}`;
  log(s, text, 'career');
  return { ok: true, text };
}

function careerAction(s, act) {
  const p = s.person;
  const job = p.job;
  const key = 'career_' + act;
  if (usedThisYear(s, key)) return { ok: false, text: "You've already done that this year." };
  let text;
  switch (act) {
    case 'work_hard':
      if (!job) return { ok: false, text: "You don't have a job." };
      job.performance = clamp(job.performance + rand(8, 15), 0, 100);
      adjust(s, { stress: 6 });
      text = 'You put in long hours. Your boss noticed.';
      break;
    case 'raise':
      if (!job) return { ok: false, text: "You don't have a job." };
      if (job.performance >= 65 && chance(0.6)) {
        job.raise = (job.raise || 1) * 1.08;
        text = `Your boss approved an 8% raise. New salary: ${fmtMoney(jobSalary(job))}.`;
        adjust(s, { happiness: 5 });
      } else {
        job.performance = clamp(job.performance - 5, 0, 100);
        text = 'Your boss said "not right now." It was awkward.';
      }
      break;
    case 'quit':
      if (!job) return { ok: false, text: "You don't have a job." };
      text = `You quit your job as ${jobTitle(job)}.`;
      p.job = null;
      adjust(s, { stress: -6 });
      break;
    case 'retire':
      if (!job || p.age < 60) return { ok: false, text: 'You can retire from a job at 60+.' };
      p.pension = Math.round(jobSalary(job) * 0.4);
      p.retired = true;
      text = `You retired as ${jobTitle(job)} with a pension of ${fmtMoney(p.pension)}/yr.`;
      p.job = null;
      adjust(s, { happiness: 10, stress: -15 });
      s.jobBoard = [];
      break;
    case 'ged':
      if (p.education.level !== 'none' || p.education.enrolled || p.age < 18) return { ok: false, text: 'Not available.' };
      if (p.money < 300) return { ok: false, text: 'The GED exam costs $300.' };
      p.money -= 300;
      if (statCheck(p.stats.smarts, 40)) {
        p.education.level = 'highschool';
        p.education.grades = 50;
        text = 'You passed the GED! You now have the equivalent of a high school diploma.';
        adjust(s, { happiness: 6 });
      } else {
        text = 'You failed the GED exam. Study up and try again next year.';
      }
      break;
    case 'college':
      if (p.education.level === 'none') return { ok: false, text: 'You need a high school diploma or GED first.' };
      if (p.education.enrolled) return { ok: false, text: "You're already enrolled." };
      if (s.pendingEvent) return { ok: false, text: 'Deal with what is in front of you first.' };
      s.nextPopup = { id: 'college_place', args: [] };
      return { ok: true, text: null };
    case 'drop_out':
      if (p.education.enrolled !== 'college') return { ok: false, text: 'Not enrolled in college.' };
      p.education.enrolled = null;
      if (!p.education.program) p.education.major = null;
      p.education.program = null;
      adjust(s, { happiness: -4, stress: -8 });
      text = 'You dropped out of college.';
      break;
    default:
      return { ok: false, text: 'Unknown action.' };
  }
  markUsed(s, key);
  log(s, text, 'career');
  return { ok: true, text };
}
