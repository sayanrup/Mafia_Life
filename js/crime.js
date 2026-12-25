/* ============================================================
   SECOND CHANCE - crime: mischief, record, prison, and the
   criminal career (the Underworld mafia game, embedded)

   - Kids and teens can get up to mischief to build Street Smarts
     (stats.crime). Getting caught builds a criminal record.
   - At 16+ you can get into "the life". That opens the Crime screen,
     which runs the Underworld game in an iframe
     (legacy/index.html?embed=1). It shares clean cash and health with
     your life, and each of its turns is one month (12 per year).
   - Arrest, death and gang wars there become prison or death here.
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

/* ---------------- Yearly crime upkeep ---------------- */

function yearCrime(s) {
  const p = s.person;
  const c = p.crime;
  c.monthsLeft = MONTHS_PER_YEAR;
  if (!c.career || !c.state) return;

  const heat = c.state.player.heat;
  if (heat.pd >= 70 || heat.feds >= 70) {
    adjust(s, { stress: 6 });
    log(s, 'The heat from your criminal life is keeping you up at night.', 'crime');
  }
  // Running from an arrest doesn't work forever.
  if (c.state.meta.pendingArrest && !p.prison) {
    crimeArrest(s, c.state);
  }
}

/* ---------------- Entering the life ---------------- */

const CRIME_ORIGINS = [
  { id: 'hustler', label: 'Work the street corners (Street Hustler)', cond: () => true },
  { id: 'military', label: 'Put your discipline to work (Ex-Military)', cond: s => s.person.stats.fitness >= 55 },
  { id: 'smuggler', label: 'Use your crew contacts (Smuggler)', cond: s => s.person.flags.crewContact || s.person.stats.crime >= 30 || !!s.person.crime.inherit },
  { id: 'corporate', label: 'Bring a business brain (Corporate Dropout)', cond: s => s.person.stats.smarts >= 60 || s.person.education.level === 'college' }
];

function canEnterCrime(s) {
  const p = s.person;
  if (p.age < 16) return 'You need to be at least 16.';
  if (p.prison) return "You can't do that from prison.";
  return null;
}

function startCrimeCareer(s, originId) {
  const c = s.person.crime;
  c.career = true;
  if (!c.state) c.originId = originId;
  c.openNow = true;
  return c.state
    ? 'You got back into the life. Your old contacts remember you.'
    : c.inherit
      ? `You took over ${c.inherit.from}'s criminal operation.`
      : `You got into the life. Your criminal career starts now. Open the Crime screen to make your moves.`;
}

function goStraight(s) {
  const c = s.person.crime;
  if (!c.career) return { ok: false, text: "You're not in the life." };
  c.career = false;
  adjust(s, { karma: 5, stress: -5 });
  const text = 'You walked away from the life. Your old operation is on ice if you ever come back.';
  log(s, text, 'crime');
  return { ok: true, text };
}

// A childhood of mischief gives you a head start on the streets.
function crimeBoost(s) {
  const p = s.person;
  return {
    streetRep: Math.round(p.stats.crime / 4),
    crew: (p.stats.crime >= 50 ? 2 : p.stats.crime >= 25 ? 1 : 0) + (p.under ? p.under.crew.length : 0),
    pdHeat: Math.min(30, p.crime.record * 5)
  };
}

/* ---------------- Bridge to the embedded mafia game ---------------- */

let CRIME_EXITING = false;

const CRIME_BRIDGE = {
  getBoot() {
    if (!G || !G.person.crime.career) return null;
    const p = G.person;
    const c = p.crime;
    const base = { cleanCash: p.money, health: p.stats.health };
    if (c.state) return Object.assign(base, { mode: 'load', state: c.state });
    return Object.assign(base, {
      mode: 'new',
      charData: { name: `${p.first} ${p.last}`, era: 'modern', customEra: '', cityName: p.city, originId: c.originId || 'hustler' },
      boost: crimeBoost(G),
      inherit: c.inherit
    });
  },

  onSave(state) {
    if (!G || CRIME_EXITING) return;
    const p = G.person;
    const c = p.crime;
    c.state = state;
    c.inherit = null;
    p.money = Math.round(state.player.cash.clean);
    p.stats.health = clamp(Math.round(state.player.health), 0, 100);
    handleCrimeOutcome(G, state);
    saveGame();
    updateCrimeBar();
  },

  monthsLeft() { return G ? G.person.crime.monthsLeft : 0; },
  useMonth() {
    G.person.crime.monthsLeft = Math.max(0, G.person.crime.monthsLeft - 1);
    saveGame();
    updateCrimeBar();
  },
  backToLife() { exitCrimeView(); }
};
window.CRIME_BRIDGE = CRIME_BRIDGE; // the embedded game reaches it via window.parent

// Leave the Crime screen. Deferred so the iframe isn't torn down while
// its own code is still running.
function exitCrimeView(banner) {
  CRIME_EXITING = true;
  setTimeout(() => {
    CRIME_EXITING = false;
    if (banner) G.banner = banner;
    TAB = G.person.alive ? 'life' : TAB;
    saveGame();
    render();
    window.scrollTo(0, 0);
  }, 0);
}

function crimeArrest(s, state) {
  const p = s.person;
  const feds = state.player.heat.feds >= 100;
  const years = feds ? rand(6, 12) : rand(2, 6);
  // The empire survives, but the cash and heat don't.
  state.meta.gameOver = false;
  state.meta.gameOverReason = null;
  state.meta.pendingArrest = false;
  state.player.heat.pd = 0;
  state.player.heat.feds = 0;
  state.player.cash.dirty = 0;
  // The case goes to court (law.js): a lawyer or a plea deal can cut the years.
  openCase(s, feds ? 'federal racketeering' : 'organized crime', 3, { years });
  return years;
}

function handleCrimeOutcome(s, state) {
  const p = s.person;
  const c = p.crime;
  if (!state.meta.gameOver) return;
  switch (state.meta.gameOverReason) {
    case 'victory':
      if (!c.victoryLogged) {
        c.victoryLogged = true;
        adjust(s, { happiness: 20 });
        log(s, `Your crew now runs every district in ${p.city}. You are the most powerful person in the city.`, 'crime');
      }
      return; // the mafia game shows its own victory screen
    case 'arrest': {
      const years = crimeArrest(s, state);
      exitCrimeView({ title: 'Busted', text: `You were arrested. Your dirty cash was seized, and you face up to ${years} years in prison. Your case goes to court.` });
      return;
    }
    case 'death':
      c.state = null;
      c.career = false;
      killPlayer(s, 'killed in a gang shooting');
      exitCrimeView();
      return;
    case 'gangs':
      c.state = null;
      c.career = false;
      if (chance(0.5)) {
        killPlayer(s, 'hunted down by rival gangs');
        exitCrimeView();
      } else {
        adjust(s, { happiness: -15, stress: 15 });
        log(s, 'Every gang in the city wanted you dead. You burned your operation to the ground and got out alive.', 'crime');
        exitCrimeView({ title: 'Out of the life', text: 'The gangs turned on you. You escaped with your life, but your criminal operation is gone.' });
      }
      return;
  }
}

/* ---------------- Crime events ---------------- */

const CRIME_EVENTS = [
  {
    id: 'crime_entry', milestone: true,
    title: 'Getting into the life',
    text: s => s.person.crime.inherit
      ? `${s.person.crime.inherit.from}'s old crew is waiting to see what you'll do. How do you want to run things?`
      : "There's money on the streets for anyone willing to take it. How do you break in?",
    choices: CRIME_ORIGINS.map(o => ({ label: o.label, cond: o.cond, effect: s => startCrimeCareer(s, o.id) }))
      .concat([{ label: 'Actually, never mind', effect: () => 'You decided to stay on the straight and narrow, for now.' }])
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
