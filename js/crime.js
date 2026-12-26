/* ============================================================
   SECOND CHANCE - crime: mischief, record, prison, and the way
   into and out of the life

   - Kids and teens can get up to mischief to build Street Smarts
     (stats.crime). Getting caught builds a criminal record.
   - From 16 you can get into the life: js/mob.js (outfits, rackets,
     streets, clean money) and js/underworld.js (jobs, crew, prison).
   ============================================================ */

/* ---------------- Mischief ---------------- */

// Roll a mischief attempt. Street Smarts (plus a little Smarts) vs difficulty.
function attemptMischief(s, o) {
  const p = s.person;
  const skill = p.stats.crime + p.stats.smarts / 5;
  if (statCheck(skill, o.difficulty)) {
    const cash = o.money ? rand(o.money[0], o.money[1]) : 0;
    adjust(s, { crime: o.gain, karma: -(o.karma || 1), happiness: o.fun || 0, money: cash });
    return typeof o.win === 'function' ? o.win(cash) : o.win;
  }
  return gotCaught(s, o);
}

// Consequences scale with age and how serious the offense was.
function gotCaught(s, o) {
  const p = s.person;
  adjust(s, { crime: 1, karma: -2, stress: 4 });
  if (p.age < 18) {
    parents(s).forEach(n => adjustCloseness(n, -(o.serious ? 10 : 5)));
    if (p.education.enrolled) p.education.grades = clamp(p.education.grades - (o.serious ? 8 : 3), 0, 100);
    if (o.serious) {
      recordOffense(s, `${o.label.toLowerCase()} (juvenile)`, 1);
      addLawHeat(s, 5);
      if (p.crime.record >= 3) {
        adjust(s, { happiness: -12 });
        return `${o.lose} With ${p.crime.record} offenses on your record, a judge sent you to juvenile detention for six months.`;
      }
      return `${o.lose} The police got involved, and it went on your juvenile record.`;
    }
    return `${o.lose} Your parents grounded you.`;
  }
  // Adults go to court (law.js).
  if (o.serious) {
    addLawHeat(s, 15);
    openCase(s, o.label.toLowerCase(), p.crime.record >= 2 ? 2 : 1);
    return `${o.lose} You were arrested. Your case goes to court.`;
  }
  return `${o.lose} You got away with a warning.`;
}

const noCareer = s => !s.person.crime.career;

const MISCHIEF = [
  { id: 'prank', label: 'Pull a prank', desc: 'Whoopee cushions, fake spiders, glitter bombs.', minAge: 5, maxAge: 17,
    o: { difficulty: 20, gain: 2, fun: 4, label: 'Prank', win: 'Your prank was legendary. Everyone is still talking about it.', lose: 'You got caught red-handed setting up your prank.' } },
  { id: 'skip_school', label: 'Skip school', desc: 'Freedom! Your grades might disagree.', minAge: 7, maxAge: 17, cond: s => !!s.person.education.enrolled,
    run: s => { s.person.education.grades = clamp(s.person.education.grades - 3, 0, 100); return attemptMischief(s, { difficulty: 25, gain: 1, fun: 5, label: 'Truancy', win: 'You skipped school and spent the day at the arcade.', lose: 'The school called home about your absence.' }); } },
  { id: 'shoplift_candy', label: 'Shoplift candy', desc: 'Pocket a candy bar when nobody is looking.', minAge: 6, maxAge: 12,
    o: { difficulty: 30, gain: 3, fun: 2, karma: 2, label: 'Shoplifting', win: 'You walked out with a pocket full of candy.', lose: 'The store clerk grabbed you by the collar.' } },
  { id: 'hustle', label: 'Sell snacks at school', desc: 'Buy low at the store, sell high at recess.', minAge: 8, maxAge: 17,
    o: { difficulty: 25, gain: 2, money: [15, 90], label: 'Hustling', win: c => `Your snack empire made ${fmtMoney(c)} this year.`, lose: 'A teacher confiscated your whole stash.' } },
  { id: 'graffiti', label: 'Tag a wall', desc: 'Leave your mark on the neighborhood.', minAge: 11, maxAge: 25, cond: noCareer,
    o: { difficulty: 35, gain: 3, fun: 3, label: 'Vandalism', serious: true, win: 'Your tag is all over the train yard now.', lose: 'A patrol car rolled up while the paint was still wet.' } },
  { id: 'shoplift', label: 'Shoplift', desc: 'Lift something you can resell.', minAge: 13, cond: noCareer,
    o: { difficulty: 40, gain: 3, money: [30, 220], karma: 2, label: 'Shoplifting', serious: true, win: c => `You lifted electronics and flipped them for ${fmtMoney(c)}.`, lose: 'Store security tackled you in the parking lot.' } },
  { id: 'pickpocket', label: 'Pickpocket', desc: 'Light fingers in a crowd.', minAge: 13, cond: noCareer,
    o: { difficulty: 45, gain: 4, money: [20, 180], karma: 3, label: 'Pickpocketing', serious: true, win: c => `You worked the crowd downtown and came away with ${fmtMoney(c)}.`, lose: 'Your mark felt your hand in their pocket and screamed for help.' } },
  { id: 'street_fight', label: 'Pick a fight', desc: 'Earn some respect the hard way.', minAge: 13, maxAge: 35, cond: noCareer,
    run: s => { if (statCheck(s.person.stats.fitness, 50, 'fitness')) { adjust(s, { crime: 3, karma: -2, happiness: 3 }); return 'You won the fight. People on the block look at you differently now.'; } adjust(s, { health: -8, crime: 1 }); return 'You lost the fight and limped home with a black eye.'; } },
  { id: 'joyride', label: 'Steal a car for a joyride', desc: 'Fast, loud and very illegal.', minAge: 15, maxAge: 30, cond: noCareer,
    o: { difficulty: 55, gain: 6, fun: 8, karma: 3, label: 'Car theft', serious: true, win: 'You hotwired a sports car and tore across town before ditching it.', lose: 'You crashed into a fire hydrant two blocks away.' } },
  { id: 'errands', label: 'Run errands for a local crew', desc: 'Deliver packages. Ask no questions.', minAge: 14, cond: noCareer,
    run: s => { s.person.flags.crewContact = true; return attemptMischief(s, { difficulty: 40, gain: 5, money: [100, 450], karma: 2, label: 'Drug running', serious: true, win: c => `You ran packages across town for ${fmtMoney(c)}. The crew noticed you.`, lose: 'Police stopped you with a package you could not explain.' }); } }
];

for (const m of MISCHIEF) {
  ACTIVITIES.push({
    id: m.id, group: 'Mischief', label: m.label, desc: m.desc, minAge: m.minAge, maxAge: m.maxAge, cond: m.cond,
    run: m.run || (s => attemptMischief(s, m.o))
  });
}

/* ---------------- Prison ---------------- */

function sendToPrison(s, years, reason) {
  const p = s.person;
  p.prison = { yearsLeft: years, total: years, reason: reason || 'your crimes' };
  if (p.job) { log(s, `You lost your job as ${jobTitle(p.job)}.`, 'career'); p.job = null; }
  if (p.education.enrolled === 'college') { p.education.enrolled = null; p.education.major = null; }
  s.jobBoard = [];
  if (p.under) ensureUnder(s);
  adjust(s, { happiness: -15, stress: 12 });
  log(s, `You were sentenced to ${years} year${years > 1 ? 's' : ''} in prison for ${p.prison.reason}.`, 'crime');
}

// Returns true while the player is locked up this year.
function yearPrison(s) {
  const p = s.person;
  if (!p.prison) return false;
  p.prison.yearsLeft--;
  adjust(s, { happiness: -5, stress: 3 });
  for (const n of livingPeople(s)) adjustCloseness(n, -2);
  if (p.prison.yearsLeft <= 0) {
    log(s, `You were released from prison after ${p.prison.total} year${p.prison.total > 1 ? 's' : ''}.`, 'crime');
    p.prison = null;
    adjust(s, { happiness: 10 });
    return false;
  }
  log(s, `Another year behind bars. ${p.prison.yearsLeft} to go.`, 'crime');
  return true;
}

const PRISON_ACTIVITIES = [
  { id: 'behave', label: 'Keep your head down', desc: 'Good behavior might shorten your sentence.',
    run: s => { adjust(s, { karma: 2 }); if (s.person.prison.yearsLeft > 1 && chance(0.35)) { s.person.prison.yearsLeft--; return 'The parole board noticed your good behavior and cut a year off your sentence.'; } return 'You kept your head down and stayed out of trouble.'; } },
  { id: 'prison_job', label: 'Work in the prison kitchen', desc: 'Pennies an hour, but it passes the time.',
    run: s => { adjust(s, { money: rand(80, 300), stress: -2 }); return 'You worked shifts in the kitchen.'; } },
  { id: 'yard_fight', label: 'Fight in the yard', desc: 'Respect inside comes at a price.',
    run: s => { if (statCheck(s.person.stats.fitness, 55, 'fitness')) { adjust(s, { crime: 4, karma: -3 }); return 'You won a fight in the yard. Nobody messes with you now.'; } adjust(s, { health: -12, crime: 1 }); return 'You lost a fight in the yard and spent a week in the infirmary.'; } },
  { id: 'escape', label: 'Attempt an escape', desc: 'If it fails, you get more time.',
    run: s => { const p = s.person; if (statCheck(p.stats.crime + p.stats.smarts / 3, 85, 'crime')) { p.prison = null; recordOffense(s, 'escaping from prison', 2); addLawHeat(s, 40); adjust(s, { happiness: 15, crime: 8 }); return 'You slipped out during a laundry run. You are free, and wanted.'; } p.prison.yearsLeft += 2; p.prison.total += 2; adjust(s, { health: -5, happiness: -8 }); return 'The guards caught you at the fence. Two years were added to your sentence.'; } }
];
for (const a of PRISON_ACTIVITIES) ACTIVITIES.push(Object.assign({ group: 'Prison Life', minAge: 0, prisonOnly: true }, a));

// Things you can still do inside.
for (const id of ['read', 'workout', 'meditate', 'study', 'doctor']) {
  const a = ACTIVITIES.find(x => x.id === id);
  if (a) a.prison = true;
}

/* ---------------- Into the life, and out ---------------- */

function canEnterCrime(s) {
  const p = s.person;
  if (p.age < 16) return 'You need to be at least 16.';
  if (p.prison) return "You can't do that from prison.";
  return null;
}

function goStraight(s) {
  const c = s.person.crime;
  if (!c.career) return { ok: false, text: "You're not in the life." };
  c.career = false;
  leaveOutfit(s);
  s.person.mob.rackets = [];
  adjust(s, { karma: 5, stress: -5 });
  const text = 'You walked away from the life.';
  log(s, text, 'crime');
  return { ok: true, text };
}

/* ---------------- Crime events ---------------- */

const CRIME_EVENTS = [
  {
    id: 'crime_entry', milestone: true,
    setup: s => { ensureTown(s); return { g: s.person.mob.gangs.map(g => [g.id, g.name, g.nature]) }; },
    title: 'Getting into the life',
    text: s => (s.person.crime.inherit ? `${s.person.crime.inherit.from}'s old people are waiting to see what you will do.` : 'A car, a long drive, and a room with a lamp. They have been asking about you. So have the others.'),
    choices: [0, 1, 2].map(i => ({ label: (s, c) => (c.g[i] ? `${c.g[i][1]}. The boss is ${MOB_NATURES[c.g[i][2]][0]}` : ''), cond: (s, c) => !s.person.mob.out && !!c.g[i], effect: (s, c) => { const o = joinOutfit(s, c.g[i][0]); if (!o) return 'The door was shut.'; log(s, `You were let in by ${o.name}.`, 'milestone'); return `"You can start by moving my car," said ${o.chief.first} ${o.chief.last}. Find it under Crime, Your gang.`; } }))
      .concat([{ label: 'Take over the gang that was left to you', cond: s => !!s.person.crime.inherit && s.person.age >= 18, effect: s => mobInherit(s) || 'The room was empty.' }, { label: 'Go home', effect: () => 'You went home. They let you. That was the polite part of it.' }])
  },
  {
    id: 'dare_steal', minAge: 9, maxAge: 15,
    title: 'A dare',
    text: 'Some older kids dare you to steal a pack of cigarettes from the gas station.',
    choices: [
      { label: 'Do it', effect: s => attemptMischief(s, { difficulty: 35, gain: 4, fun: 3, karma: 2, label: 'Shoplifting', win: 'You pulled it off. The older kids started letting you hang out with them.', lose: 'The cashier caught you before you reached the door.' }) },
      { label: 'Walk away', effect: s => { adjust(s, { karma: 2 }); return 'You walked away. They called you a baby, but you slept fine.'; } }
    ]
  },
  {
    id: 'stash_found', minAge: 9, maxAge: 17, cond: s => s.person.stats.crime >= 15 && parents(s).length > 0,
    title: 'Busted at home',
    text: 'Your parent found a stash of things you definitely did not pay for under your bed.',
    choices: [
      { label: 'Lie about it', effect: s => { if (statCheck(s.person.stats.crime, 45, 'crime')) { adjust(s, { crime: 2, karma: -2 }); return '"A friend gave it to me." Somehow, they believed you.'; } parents(s).forEach(n => adjustCloseness(n, -10)); return 'Your story fell apart in seconds. You were grounded for two months.'; } },
      { label: 'Come clean', effect: s => { parents(s).forEach(n => adjustCloseness(n, 4)); adjust(s, { karma: 4, crime: -2 }); return 'You admitted everything. They were disappointed, but glad you were honest.'; } }
    ]
  },
  {
    id: 'crew_recruits', minAge: 15, maxAge: 35, cooldown: 4,
    cond: s => !s.person.crime.career && !s.person.prison && (s.person.stats.crime >= 25 || s.person.flags.crewContact),
    title: 'An offer',
    text: "A guy in an expensive jacket says his crew has been watching you. They could use someone with your talents.",
    choices: [
      { label: 'Hear them out', effect: s => { s.eventQueue.unshift('crime_entry'); return 'You agreed to hear them out.'; } },
      { label: 'Walk away', effect: s => { adjust(s, { karma: 2 }); return 'You told them you were not interested.'; } }
    ]
  },
  {
    id: 'cop_warning', minAge: 13, maxAge: 40, cond: s => s.person.crime.record >= 1 && !s.person.prison,
    title: 'A familiar cop',
    text: 'A beat cop who has arrested you before pulls up beside you. "I keep seeing your name on reports, kid."',
    choices: [
      { label: 'Promise to straighten up', effect: s => { adjust(s, { karma: 3, stress: -2 }); return 'The cop nodded and drove off. Maybe they believed you.'; } },
      { label: 'Mouth off', effect: s => { adjust(s, { crime: 2, stress: 4 }); return 'You told the cop where to go. They wrote down your name again.'; } }
    ]
  }
];
for (const ev of CRIME_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}
