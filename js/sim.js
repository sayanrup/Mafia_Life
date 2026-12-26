/* ============================================================
   SECOND CHANCE - the yearly simulation (Age Up)
   Order: school -> work -> money -> body -> people -> death ->
   events. Each step reads/writes G and logs what happened.
   ============================================================ */

function ageUp(s) {
  const p = s.person;
  if (!p.alive || s.pendingEvent) return;

  for (const fn of YEAR_END_HOOKS) fn(s);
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
      const passes = sitFinals(s);
      e.enrolled = null;
      s.eventQueue.push('finals_results');
      if (passes >= 4) {
        e.level = 'highschool';
        log(s, `You graduated high school with a ${gradeLetter(e.grades)} average.`, 'milestone');
        adjust(s, { happiness: 6 });
        s.eventQueue.push('hs_graduation');
      } else {
        log(s, `You failed too many finals to graduate. You can still earn a GED later.`, 'school');
        adjust(s, { happiness: -8 });
      }
    }
    return;
  }

  if (e.enrolled === 'college') yearCollege(s);
}

function gradeLetter(g) {
  if (g >= 90) return 'A';
  if (g >= 80) return 'B';
  if (g >= 65) return 'C';
  if (g >= 50) return 'D';
  return 'F';
}

/* ---------------- Money ---------------- */

function yearMoney(s) {
  const p = s.person;
  let income = 0;
  let costs = 0;

  if (p.job) income += takeHome(jobSalary(p.job) * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100));
  if (p.retired) income += p.pension;
  income += stateSupport(s) + (p.servicePension || 0) + sportPay(s) + royalPay(s);

  if (p.age >= 18) {
    if (p.housing === 'parents' && parents(s).length === 0) {
      p.housing = 'renting';
      log(s, 'With no family home to return to, you started renting a place of your own.', 'money');
    }
    if (p.housing === 'renting' && !p.prison) costs += rentCost(s);
    if (p.housing === 'parents' && p.age >= 26) adjust(s, { happiness: -2 });
  }

  const dependents = livingPeople(s, 'child').filter(c => c.age < 18).length;
  costs += dependents * CHILD_COST_PER_YEAR;

  // Students and people with nothing live on very little.
  const living = livingCost(s);
  costs += p.education.enrolled || (!p.job && !p.retired && !isPro(s) && !royalPay(s)) ? Math.min(living, Math.max(2000, p.money * 0.5)) : living;

  p.money = Math.round(p.money + income - costs);
  payLine(s, [['your job', p.job ? Math.round(takeHome(jobSalary(p.job) * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100))) : 0], [p.sport ? SPORTS[p.sport.id][0].toLowerCase() : 'sport', sportPay(s)], ['the crown', royalPay(s)], ['pension', (p.retired ? p.pension : 0) + (p.servicePension || 0)], ['state support', stateSupport(s)]], Math.round(costs));

  if (p.debt > 0) p.debt = Math.round(p.debt * (1 + (typeof debtRate === 'function' ? debtRate(s) : 0.05)));
  if (p.money < 0) p.money += coverShort(s, -p.money);
  if (p.money < 0) {
    p.debt += -p.money;
    p.money = 0;
    p.flags.shortfall = true;
    adjust(s, { stress: 6, happiness: -3 });
    log(s, `You couldn't cover your costs this year, so the shortfall went onto your debt (now ${fmtMoney(p.debt)}).`, 'money');
  }
  if (p.debt > 50000) adjust(s, { stress: 3, happiness: -2 });
  // Nobody drowns for forty years: a court ends it.
  const earns = p.job ? jobSalary(p.job) : p.retired ? p.pension : 0;
  if (p.age >= 18 && p.debt > Math.max(300000, earns * 6) && !p.education.enrolled && netWorth(s) < 0) goBankrupt(s, true);
}

/* ---------------- Body & mind ---------------- */

function yearBody(s) {
  const p = s.person;
  const st = p.stats;
  const age = p.age;

  // Aging
  if (age >= 40) adjust(s, { health: -rand(0, 2) });
  if (age >= 60) adjust(s, { health: -rand(0, 3) });
  if (age >= 30) adjust(s, { fitness: -rand(0, 2) });
  if (age >= 35) adjust(s, { looks: -rand(0, 1) });
  if (age <= 18) adjust(s, { fitness: rand(0, 2) });
  if (age <= 18 && st.smarts < smartsComfort(p.iq) && chance(0.6)) adjust(s, { smarts: 1 });

  // Habits
  if (st.fitness >= 60) adjust(s, { health: 1 });
  if (st.fitness < 25 && age >= 30) adjust(s, { health: -1 });
  if (p.flags.smoker) adjust(s, { health: -2 });
  if (st.stress >= 70) adjust(s, { health: -2, happiness: -3 });

  // The body mends by itself, up to what is normal for the age. Heavy stress slows it down.
  const normal = age < 40 ? 88 : age < 55 ? 80 : age < 70 ? 72 : 60;
  if (st.health > 0 && st.health < normal) adjust(s, { health: Math.min(normal - st.health, (age < 40 ? 4 : 3) - (st.stress >= 70 ? 2 : 0)) });

  // Stress settles toward a baseline; happiness toward a mood target.
  st.stress = clamp(Math.round(st.stress + (25 - st.stress) * 0.15), 0, 100);
  const partner = partnerOf(s);
  const moodTarget = 58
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
  if (age < 16 && health >= 20) return 0; // a life should at least begin
  let p = 0.0004;
  if (age >= 60) p += Math.pow(age - 60, 2) / 6500;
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
    case 'grandchild': return g === 'female' ? 'Granddaughter' : g === 'male' ? 'Grandson' : 'Grandchild';
    case 'nibling': return g === 'female' ? 'Niece' : g === 'male' ? 'Nephew' : 'Sibling\'s child';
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
    const drift = { friend: -4, partner: -3, spouse: -2, sibling: -2, mother: -1, father: -1, child: n.age < 18 ? 0 : -2, grandchild: -1, nibling: -1, ex: -3 }[n.role] || -2;
    adjustCloseness(n, drift);

    const npcHealth = ['child', 'grandchild', 'nibling'].includes(n.role) ? 90 : 70;
    if (n.age > 30 && chance(deathChance(n.age, npcHealth) * (hasDoctor(s) ? 0.65 : 1))) {
      n.alive = false;
      const label = roleLabel(n).toLowerCase();
      log(s, `Your ${label}, ${n.first}, passed away at ${n.age}.`, 'death');
      if (n.role !== 'ex') adjust(s, { happiness: -Math.round(4 + n.closeness / 6), stress: 4 });
      continue;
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
  const lost = Math.round(Math.max(0, p.money) * (spouse.prenup ? paperShare(spouse) : 0.5));
  p.money -= lost;
  spouse.role = 'ex';
  spouse.together = 0;
  log(s, `${reason} The settlement cost you ${fmtMoney(lost)}.`, 'love');
  if (s.people.some(n => n.alive && n.role === 'child' && n.age < 18) && !s.eventQueue.includes('custody')) s.eventQueue.push('custody');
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

// continueAsHeir() is in dynasty.js.
