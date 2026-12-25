/* ============================================================
   SECOND CHANCE - the yearly simulation (Age Up)
   Order: school -> work -> money -> body -> people -> death ->
   events. Each step reads/writes G and logs what happened.
   ============================================================ */

function ageUp(s) {
  const p = s.person;
  if (!p.alive || s.pendingEvent) return;

  s.used = {};
  s.groupUsed = {};
  s.banner = null;
  p.age++;
  s.year++;

  const jailed = yearPrison(s);
  if (!jailed) {
    yearSchool(s);
    yearWork(s);
  }
  // Smarts above your comfort level fade a little every year, so staying sharp takes practice.
  const over = p.stats.smarts - smartsComfort(p.iq);
  if (over > 0) p.stats.smarts -= Math.min(over, 2);
  yearCrime(s);
  yearMoney(s);
  yearBody(s);
  yearPeople(s);
  runHook('year', s);

  if (checkDeath(s)) return;

  stageMilestones(s);
  rollYearEvent(s);
  refreshJobBoard(s);
}

/* ---------------- School ---------------- */

function driftGrades(p, bonus) {
  const e = p.education;
  const target = p.stats.smarts * 0.8 + 12 - (p.stats.stress > 65 ? 12 : 0) + (bonus || 0);
  e.grades = clamp(Math.round(e.grades + (target - e.grades) * 0.3 + rand(-6, 6)), 0, 100);
}

function yearSchool(s) {
  const p = s.person;
  const e = p.education;

  if (p.age === 5 && !e.enrolled && e.level === 'none') {
    e.enrolled = 'primary';
    e.grades = clamp(Math.round(40 + (p.stats.smarts - 50) / 2 + rand(-10, 10)), 5, 95);
    log(s, 'You started elementary school.', 'school');
    return;
  }
  if (p.age === 14 && e.enrolled === 'primary') {
    e.enrolled = 'high';
    log(s, 'You started high school.', 'school');
  }

  if (e.enrolled === 'primary' || e.enrolled === 'high') {
    driftGrades(p);
    if (p.age >= 18 && e.enrolled === 'high') {
      e.enrolled = null;
      if (e.grades >= 35) {
        e.level = 'highschool';
        log(s, `You graduated high school with a ${gradeLetter(e.grades)} average.`, 'milestone');
        adjust(s, { happiness: 6 });
        s.eventQueue.push('hs_graduation');
      } else {
        log(s, `Your grades weren't good enough to graduate high school. You can still earn a GED later.`, 'school');
        adjust(s, { happiness: -8 });
      }
    }
    return;
  }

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
}

function gradeLetter(g) {
  if (g >= 90) return 'A';
  if (g >= 80) return 'B';
  if (g >= 65) return 'C';
  if (g >= 50) return 'D';
  return 'F';
}

/* ---------------- Work ---------------- */

function jobSalary(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return Math.round(career.salary[job.level] * (job.raise || 1) * (job.partTime ? 0.4 : 1));
}

function jobTitle(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return (job.partTime ? 'Part-time ' : '') + career.ladder[job.level];
}

function yearWork(s) {
  const p = s.person;
  const job = p.job;
  if (!job) return;
  const career = CAREERS_BY_ID[job.careerId];

  job.years++;
  job.levelYears++;
  job.performance = clamp(Math.round(job.performance + rand(-7, 6) + (p.stats.smarts - 50) / 20 - (p.stats.stress > 75 ? 6 : 0)), 0, 100);
  adjust(s, { stress: career.stress - 2 + (job.partTime ? -1 : 0) });

  if (!job.partTime && job.performance >= 75 && job.levelYears >= 2 && job.level < career.ladder.length - 1 && chance(0.5)) {
    job.level++;
    job.levelYears = 0;
    job.performance = clamp(job.performance - 20, 30, 100);
    log(s, `You were promoted to ${career.ladder[job.level]}! New salary: ${fmtMoney(jobSalary(job))}.`, 'career');
    adjust(s, { happiness: 8 });
  } else if (job.performance < 15 && chance(0.6)) {
    log(s, `You were fired from your job as ${jobTitle(job)}.`, 'career');
    p.job = null;
    adjust(s, { happiness: -12, stress: 8 });
  }
}

function meetsJobRequirements(s, career) {
  const p = s.person;
  if (career.req === 'highschool' && p.education.level === 'none') return 'Needs a high school diploma';
  if (career.req === 'college') {
    if (p.education.level !== 'college') return 'Needs a college degree';
    if (career.major && p.education.major !== career.major) {
      const m = MAJORS.find(x => x.id === career.major);
      return `Needs a degree in ${m ? m.label : career.major}`;
    }
  }
  if (career.cleanRecord && p.crime.record > 0) return 'Needs a clean criminal record';
  if (career.minSmarts && p.stats.smarts < career.minSmarts) return `Needs Smarts ${career.minSmarts}+`;
  if (career.minFitness && p.stats.fitness < career.minFitness) return `Needs Fitness ${career.minFitness}+`;
  if (career.minCreative && p.stats.creative < career.minCreative) return `Needs Creative ${career.minCreative}+`;
  if (career.hobby && !(p.hobbies && p.hobbies.active.includes(career.hobby))) {
    const h = typeof HOBBIES_BY_ID !== 'undefined' ? HOBBIES_BY_ID[career.hobby] : null;
    return `Needs the ${h ? h.label : career.hobby} hobby`;
  }
  return null;
}

function refreshJobBoard(s) {
  const p = s.person;
  if (p.age < 16 || p.retired || p.prison) { s.jobBoard = []; return; }
  const teen = p.age < 18;
  const pool = CAREERS.filter(c => !teen || c.req === 'none');
  const picks = [];
  const shuffled = pool.slice().sort(() => Math.random() - 0.5);
  // Always surface at least one job the player qualifies for, if any exist.
  // Graduates always see the job their degree is for.
  const qualified = shuffled.filter(c => !meetsJobRequirements(s, c));
  const degreeJob = qualified.find(c => c.major && c.major === p.education.major);
  if (degreeJob) picks.push(degreeJob);
  if (qualified.length && !picks.includes(qualified[0])) picks.push(qualified[0]);
  for (const c of shuffled) {
    if (picks.length >= 6) break;
    if (!picks.includes(c)) picks.push(c);
  }
  s.jobBoard = picks.map(c => ({ careerId: c.id, partTime: teen }));
}

/* ---------------- Money ---------------- */

function yearMoney(s) {
  const p = s.person;
  let income = 0;
  let costs = 0;

  if (p.job) income += jobSalary(p.job) * TAKE_HOME_RATE;
  if (p.retired) income += p.pension;

  if (p.age >= 18) {
    if (p.housing === 'parents' && parents(s).length === 0) {
      p.housing = 'renting';
      log(s, 'With no family home to return to, you started renting a place of your own.', 'money');
    }
    if (p.housing === 'renting' && !p.prison) costs += RENT_PER_YEAR;
    if (p.housing === 'parents' && p.age >= 26) adjust(s, { happiness: -2 });
  }

  const dependents = livingPeople(s, 'child').filter(c => c.age < 18).length;
  costs += dependents * CHILD_COST_PER_YEAR;

  p.money = Math.round(p.money + income - costs);

  if (p.debt > 0) p.debt = Math.round(p.debt * (1 + (typeof debtRate === 'function' ? debtRate(s) : 0.05)));
  if (p.money < 0) {
    p.debt += -p.money;
    p.money = 0;
    p.flags.shortfall = true;
    adjust(s, { stress: 6, happiness: -3 });
    log(s, `You couldn't cover your costs this year, so the shortfall went onto your debt (now ${fmtMoney(p.debt)}).`, 'money');
  }
  if (p.debt > 50000) adjust(s, { stress: 3, happiness: -2 });
}

/* ---------------- Body & mind ---------------- */

function yearBody(s) {
  const p = s.person;
  const st = p.stats;
  const age = p.age;

  // Aging
  if (age >= 40) adjust(s, { health: -rand(0, 2) });
  if (age >= 60) adjust(s, { health: -rand(1, 3) });
  if (age >= 30) adjust(s, { fitness: -rand(0, 2) });
  if (age >= 35) adjust(s, { looks: -rand(0, 1) });
  if (age <= 18) adjust(s, { fitness: rand(0, 2) });
  if (age <= 18 && st.smarts < smartsComfort(p.iq) && chance(0.6)) adjust(s, { smarts: 1 });

  // Habits
  if (st.fitness >= 60) adjust(s, { health: 1 });
  if (st.fitness < 25 && age >= 30) adjust(s, { health: -1 });
  if (p.flags.smoker) adjust(s, { health: -2 });
  if (st.stress >= 70) adjust(s, { health: -2, happiness: -3 });

  // Stress settles toward a baseline; happiness toward a mood target.
  st.stress = clamp(Math.round(st.stress + (25 - st.stress) * 0.15), 0, 100);
  const partner = partnerOf(s);
  const moodTarget = 55
    + (partner ? 8 : 0)
    + (p.job || p.education.enrolled || age < 18 || p.retired ? 3 : -6)
    + (p.debt > 30000 ? -8 : 0)
    + (netWorth(s) > 250000 ? 5 : 0)
    - Math.max(0, st.stress - 45) / 3;
  st.happiness = clamp(Math.round(st.happiness + (moodTarget - st.happiness) * 0.2), 0, 100);

  // Random illness
  if (chance(0.04 + age / 2500)) {
    const ill = pick(['a nasty flu', 'pneumonia', 'a stomach bug', 'a bad back', 'a sprained ankle', 'a lingering cough']);
    const hit = rand(4, 12);
    adjust(s, { health: -hit, happiness: -3 });
    log(s, `You came down with ${ill}.`, 'health');
  }
}

/* ---------------- People ---------------- */

function deathChance(age, health) {
  let p = 0.0004;
  if (age >= 55) p += Math.pow(age - 55, 2) / 6000;
  if (health < 35) p += (35 - health) / 250;
  return clamp(p, 0, 0.9);
}

function roleLabel(n) {
  const g = n.gender;
  switch (n.role) {
    case 'mother': return 'Mother';
    case 'father': return 'Father';
    case 'sibling': return g === 'female' ? 'Sister' : g === 'male' ? 'Brother' : 'Sibling';
    case 'child': return g === 'female' ? 'Daughter' : g === 'male' ? 'Son' : 'Child';
    case 'partner': return g === 'female' ? 'Girlfriend' : g === 'male' ? 'Boyfriend' : 'Partner';
    case 'spouse': return g === 'female' ? 'Wife' : g === 'male' ? 'Husband' : 'Spouse';
    case 'friend': return 'Friend';
    case 'ex': return 'Ex';
    default: return n.role;
  }
}

function yearPeople(s) {
  const p = s.person;
  const livingParentsBefore = parents(s).length;

  for (const n of s.people) {
    if (!n.alive) continue;
    n.age++;
    if (n.role === 'partner' || n.role === 'spouse') n.together++;

    // Relationships cool off unless you put time in.
    const drift = { friend: -4, partner: -3, spouse: -2, sibling: -2, mother: -1, father: -1, child: n.age < 18 ? 0 : -2, ex: -3 }[n.role] || -2;
    adjustCloseness(n, drift);

    const npcHealth = n.role === 'child' ? 90 : 70;
    if (n.age > 30 && chance(deathChance(n.age, npcHealth))) {
      n.alive = false;
      const label = roleLabel(n).toLowerCase();
      log(s, `Your ${label}, ${n.first}, passed away at ${n.age}.`, 'death');
      if (n.role !== 'ex') adjust(s, { happiness: -Math.round(4 + n.closeness / 6), stress: 4 });
      continue;
    }

    if (n.role === 'child' && n.age === 18) {
      log(s, `${n.first} turned 18 and moved out.`, 'family');
    }
    if (n.role === 'partner' && n.closeness < 15 && chance(0.5)) {
      n.role = 'ex';
      log(s, `${n.first} broke up with you.`, 'love');
      adjust(s, { happiness: -10 });
    } else if (n.role === 'spouse' && n.closeness < 10 && chance(0.4)) {
      divorce(s, n, `${n.first} filed for divorce.`);
    }
  }

  // When the last parent dies, the family estate passes down.
  if (livingParentsBefore > 0 && parents(s).length === 0 && s.familyWealth > 0) {
    const heirs = livingPeople(s, 'sibling').length + 1;
    const share = Math.round(s.familyWealth * 0.8 / heirs);
    s.familyWealth = 0;
    if (share > 0) {
      p.money += share;
      log(s, `You inherited ${fmtMoney(share)} from your parents' estate.`, 'money');
    }
  }
}

function divorce(s, spouse, reason) {
  const p = s.person;
  const lost = Math.round(Math.max(0, p.money) * 0.5);
  p.money -= lost;
  spouse.role = 'ex';
  spouse.together = 0;
  log(s, `${reason} The settlement cost you ${fmtMoney(lost)}.`, 'love');
  adjust(s, { happiness: -15, stress: 10 });
}

/* ---------------- Death ---------------- */

function checkDeath(s) {
  const p = s.person;
  if (p.stats.health > 0 && !chance(deathChance(p.age, p.stats.health))) return false;
  killPlayer(s, causeOfDeath(s));
  return true;
}

function killPlayer(s, cause) {
  const p = s.person;
  p.alive = false;
  p.cause = cause;
  s.pendingEvent = null;
  s.eventQueue = [];
  log(s, `You died at age ${p.age} (${p.cause}).`, 'death');
}

function causeOfDeath(s) {
  const p = s.person;
  if (p.age >= 82) return pick(['natural causes', 'old age', 'peacefully in your sleep']);
  if (p.flags.smoker && chance(0.5)) return 'lung disease';
  if (p.stats.stress >= 70 && chance(0.5)) return 'a heart attack';
  if (p.age < 40) return pick(['a car accident', 'a sudden illness', 'an accident at home', 'a rare infection']);
  return pick(['a heart attack', 'a stroke', 'cancer', 'complications from illness', 'kidney failure']);
}

/* ---------------- Milestones ---------------- */

function stageMilestones(s) {
  const p = s.person;
  const stage = stageFor(p.age);
  if (stage.min === p.age && p.age > 0) {
    log(s, `You are now a${/^[AEIOU]/.test(stage.label) ? 'n' : ''} ${stage.label.toLowerCase()}.`, 'milestone');
  }
  if (p.age === 18) {
    log(s, 'You turned 18. You are legally an adult.', 'milestone');
  }
  if (p.age === 8 && !p.flags.iqKnown) {
    p.flags.iqKnown = true;
    log(s, `Your school tested your IQ: ${p.iq}. That sets how fast you learn, not how far you can go.`, 'school');
  }
}

/* ---------------- Continue as heir ---------------- */

function heirsOf(s) {
  return livingPeople(s, 'child');
}

function continueAsHeir(s, childId) {
  const old = s.person;
  const child = s.people.find(n => n.id === childId && n.alive && n.role === 'child');
  if (!child) return null;

  const heirs = heirsOf(s);
  const estate = Math.max(0, old.money - old.debt);
  const share = Math.round(estate * 0.8 / heirs.length);

  s.lineage.push({
    name: `${old.first} ${old.last}`,
    born: old.birthYear,
    died: s.year,
    age: old.age,
    cause: old.cause,
    netWorth: netWorth(s),
    job: old.job ? jobTitle(old.job) : (old.retired ? 'Retired' : 'None'),
    children: heirs.length
  });

  const ns = {
    version: SAVE_VERSION,
    generation: (s.generation || 1) + 1,
    year: s.year,
    person: freshPlayer({
      first: child.first,
      last: child.last,
      gender: child.gender,
      age: child.age,
      city: old.city,
      background: netWorth(s) > 500000 ? 'wealthy' : netWorth(s) > 80000 ? 'middle' : netWorth(s) > 5000 ? 'working' : 'poor',
      birthYear: s.year - child.age
    }),
    people: [],
    log: [],
    used: {},
    groupUsed: {},
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},
    jobBoard: [],
    lineage: s.lineage,
    familyWealth: 0,
    banner: null
  };

  // Children take after their parent a little.
  ns.person.iq = clamp(Math.round((ns.person.iq + (old.iq || 100)) / 2 + rand(-8, 8)), 70, 145);
  if (ns.person.age >= 8) ns.person.flags.iqKnown = true;
  for (const k of ['smarts', 'looks', 'creative']) {
    ns.person.stats[k] = clamp(Math.round((ns.person.stats[k] + (old.stats[k] || 30)) / 2 + rand(-8, 8)), 5, 95);
  }
  ns.person.money = share;

  // A criminal operation can be handed down to the next generation.
  if (old.crime && old.crime.state) {
    ns.person.crime.inherit = { state: old.crime.state, dirtyCash: old.crime.state.player.cash.dirty, from: old.first };
    log(ns, `${old.first}'s criminal operation is still out there, waiting for someone to take it over.`, 'crime');
  }

  // Carry the family over from the heir's point of view.
  const spouse = s.people.find(n => n.alive && (n.role === 'spouse' || n.role === 'partner'));
  if (spouse) ns.people.push(Object.assign({}, spouse, { role: spouse.gender === 'male' ? 'father' : 'mother', closeness: rand(55, 90) }));
  for (const sib of heirs) {
    if (sib.id === child.id) continue;
    ns.people.push(Object.assign({}, sib, { role: 'sibling', closeness: rand(45, 85) }));
  }

  // A kid still at home keeps living with the surviving family.
  if (ns.person.age >= 18) ns.person.housing = ns.people.some(n => n.role === 'mother' || n.role === 'father') ? 'parents' : 'renting';
  if (ns.person.age >= 5 && ns.person.age < 18) {
    ns.person.education.enrolled = ns.person.age >= 14 ? 'high' : 'primary';
    ns.person.education.grades = clamp(Math.round(ns.person.stats.smarts * 0.8 + 10), 5, 95);
  }
  if (ns.person.age >= 18) ns.person.education.level = 'highschool';

  log(ns, `You are ${child.first} ${child.last}, child of ${old.first}. Generation ${ns.generation} begins at age ${child.age}.`, 'milestone');
  if (share > 0) log(ns, `You inherited ${fmtMoney(share)} from ${old.first}'s estate.`, 'money');
  ns.person.childId = child.id; // which child you continue as (used by the will)
  runHook('heir', s, ns);
  refreshJobBoard(ns);
  return ns;
}
