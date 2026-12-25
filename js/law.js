/* ============================================================
   SECOND CHANCE - law: heat, criminal record, courts, lawyers,
   plea deals, probation and petty crime.

   One law system serves every kind of crime:
   - mischief (crime.js) records juvenile offenses and opens cases for adults
   - petty crime actions (below) add heat and open cases when caught
   - a mafia arrest (crime.js -> crimeArrest) opens a tier 3 case
   Each case is decided in the "court_case" event: fight it, take a
   plea, or hire a better lawyer first.
   State: s.person.law = { heat, offenses, probation, lawyer, case }
   ============================================================ */

const HEAT_TIERS = [
  { max: 20, label: 'Clean', effect: 'Nobody is looking at you.' },
  { max: 40, label: 'Noticed', effect: 'Police may stop you now and then.' },
  { max: 60, label: 'Suspected', effect: 'Employers hesitate (-10 on job applications).' },
  { max: 80, label: 'Wanted', effect: 'A 25% chance each year of being arrested.' },
  { max: 100, label: 'Fugitive', effect: 'You will be arrested at the next Age Up.' }
];

const CASE_TIERS = { 1: 'Minor', 2: 'Mid', 3: 'Major' };

const LAWYERS = {
  none: { label: 'No lawyer', cost: 0, acquit: 0.10, cut: 0 },
  public: { label: 'Public defender', cost: 0, acquit: 0.20, cut: 0.10 },
  criminal: { label: 'Criminal lawyer', cost: 5000, acquit: 0.40, cut: 0.30 },
  top: { label: 'Top lawyer', cost: 25000, acquit: 0.60, cut: 0.50 }
};

function freshLaw() {
  return { heat: 0, offenses: [], probation: 0, lawyer: 'public', case: null };
}

function heatTier(heat) {
  return HEAT_TIERS.find(t => heat <= t.max) || HEAT_TIERS[HEAT_TIERS.length - 1];
}

function addLawHeat(s, amount) {
  const law = s.person.law;
  if (law) law.heat = clamp(Math.round(law.heat + amount), 0, 100);
}

// Add an offense to the record. p.crime.record always equals the offense count.
function recordOffense(s, crime, tier) {
  const p = s.person;
  p.law.offenses.push({ age: p.age, year: s.year, crime, tier });
  p.crime.record = p.law.offenses.length;
}

// Open a court case and show the court event (now, or right after the current event).
// opts.years overrides the prison term for tier 3 cases.
function openCase(s, crime, tier, opts) {
  opts = opts || {};
  const p = s.person;
  let years = 0;
  let fine = 0;
  if (tier === 1) fine = rand(200, 1000);
  else if (tier === 2) { fine = rand(2000, 5000); years = chance(0.5) ? rand(1, 2) : 0; }
  else years = opts.years || rand(2, 6);
  if (p.law.probation > 0) years += 1; // reoffending on probation
  p.law.case = { crime, tier, years, fine };
  if (!s.pendingEvent) setPendingEvent(s, 'court_case');
  else if (!s.eventQueue.includes('court_case')) s.eventQueue.unshift('court_case');
}

function payFine(s, amount) {
  const p = s.person;
  if (p.money >= amount) { p.money -= amount; return; }
  p.debt += amount - Math.max(0, p.money);
  p.money = 0;
}

// Convict on the open case. plea = true for a plea deal.
function convict(s, plea) {
  const p = s.person;
  const law = p.law;
  const c = law.case;
  const lw = LAWYERS[law.lawyer] || LAWYERS.none;
  let years = c.years;
  let fine = c.fine;
  if (plea) {
    if (c.tier < 3) { years = 0; law.probation = rand(1, 3); }
    else years = Math.max(1, Math.round(years / 2));
    fine = Math.round(fine * 0.7);
  }
  if (years > 0) years = Math.max(1, Math.round(years * (1 - lw.cut)));
  recordOffense(s, c.crime, c.tier);
  if (fine) payFine(s, fine);
  law.case = null;
  law.lawyer = 'public';
  addLawHeat(s, -15);
  adjust(s, { happiness: -8, karma: -3 });

  const parts = [];
  if (fine) parts.push(`a ${fmtMoney(fine)} fine`);
  if (years > 0) {
    if (p.prison) { p.prison.yearsLeft += years; p.prison.total += years; }
    else sendToPrison(s, years, c.crime);
    parts.push(`${years} year${years > 1 ? 's' : ''} in prison`);
  }
  if (plea && law.probation > 0 && years === 0) parts.push(`${law.probation} year${law.probation > 1 ? 's' : ''} of probation`);
  return `${plea ? 'You took a plea deal' : 'You were found guilty'} of ${c.crime}: ${parts.join(' and ') || 'a warning'}.`;
}

function courtFight(s) {
  const p = s.person;
  const law = p.law;
  const c = law.case;
  if (!c) return 'The case was dropped.';
  const lw = LAWYERS[law.lawyer] || LAWYERS.none;
  const odds = clamp(lw.acquit + (p.stats.karma - 50) / 500 - (c.tier - 1) * 0.05 + (fearTier(s) >= 3 ? 0.15 : 0), 0.05, 0.88);
  if (chance(odds)) {
    law.case = null;
    law.lawyer = 'public';
    addLawHeat(s, -10);
    adjust(s, { happiness: 10, stress: -5 });
    return `Not guilty! Your ${lw.label.toLowerCase()} got you acquitted of ${c.crime}.`;
  }
  return convict(s, false);
}

function hireLawyer(s, id) {
  const p = s.person;
  const lw = LAWYERS[id];
  p.money -= lw.cost;
  p.law.lawyer = id;
  s.eventQueue.unshift('court_case');
  return `You hired a ${lw.label.toLowerCase()} for ${fmtMoney(lw.cost)}.`;
}

/* ---------------- Court event ---------------- */

const LAW_EVENTS = [
  {
    id: 'court_case', milestone: true,
    title: s => s.person.law.case ? `Court: ${s.person.law.case.crime}` : 'Court',
    text: s => {
      const law = s.person.law;
      const c = law.case;
      if (!c) return 'Your case was dropped.';
      const risk = [c.fine ? `a fine of about ${fmtMoney(c.fine)}` : '', c.years ? `up to ${c.years} year${c.years > 1 ? 's' : ''} in prison` : ''].filter(Boolean).join(' and ');
      return `You are charged with ${c.crime} (${CASE_TIERS[c.tier]} case). Your lawyer: ${LAWYERS[law.lawyer].label}. If convicted you face ${risk || 'a warning'}.`;
    },
    choices: [
      { label: 'Fight it in court', effect: s => courtFight(s) },
      { label: s => s.person.law.case && s.person.law.case.tier < 3 ? 'Take a plea deal (probation instead of prison)' : 'Take a plea deal (half the sentence)', effect: s => s.person.law.case ? convict(s, true) : 'The case was dropped.' },
      { label: `Hire a criminal lawyer first (${fmtMoney(LAWYERS.criminal.cost)})`, cond: s => ['none', 'public'].includes(s.person.law.lawyer) && s.person.money >= LAWYERS.criminal.cost, effect: s => hireLawyer(s, 'criminal') },
      { label: `Hire a top lawyer first (${fmtMoney(LAWYERS.top.cost)})`, cond: s => s.person.law.lawyer !== 'top' && s.person.money >= LAWYERS.top.cost, effect: s => hireLawyer(s, 'top') }
    ]
  },
  {
    id: 'police_stop', minAge: 16, maxAge: 99, cooldown: 3,
    cond: s => s.person.law.heat > 20 && !s.person.prison,
    title: 'Pulled over',
    text: 'A patrol car flashes its lights. The officer asks you to step out and answer a few questions.',
    choices: [
      { label: 'Cooperate politely', effect: s => { addLawHeat(s, -5); return 'You stayed calm and answered their questions. They let you go.'; } },
      { label: 'Run for it', effect: s => { if (statCheck(s.person.stats.fitness, 60, 'fitness')) { addLawHeat(s, 10); adjust(s, { crime: 2 }); return 'You lost them in the back alleys. They know your face now.'; } addLawHeat(s, 10); openCase(s, 'resisting arrest', 1); return 'You did not get far. You were arrested for resisting.'; } }
    ]
  }
];
for (const ev of LAW_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}

/* ---------------- Petty crime actions (16+) ---------------- */

defineActionGroup('Crime', { order: 75, cap: 2, desc: 'Fast money. Heat, court and prison if caught.' });

function attemptCrime(s, o) {
  const p = s.person;
  const skill = p.stats.crime + p.stats.smarts / 5 + (o.looks ? p.stats.looks / 10 : 0);
  if (statCheck(skill, o.difficulty)) {
    const cash = rand(o.money[0], o.money[1]);
    adjust(s, { money: cash, crime: o.gain, karma: -o.karma });
    addLawHeat(s, rand(o.heat[0], o.heat[1]) * (p.flags.fakeId ? 0.7 : 1));
    return o.win.replace('{cash}', fmtMoney(cash));
  }
  adjust(s, { crime: 1, karma: -2, stress: 6 });
  addLawHeat(s, 15);
  openCase(s, o.charge, o.tier);
  return `${o.lose} You were arrested.`;
}

const CRIME_ACTIVITIES = [
  { id: 'price_swap', label: 'Price-swap fraud', desc: 'Switch price tags at a big store.', minAge: 16,
    o: { difficulty: 40, money: [100, 600], heat: [3, 6], gain: 2, karma: 2, tier: 1, charge: 'retail fraud', win: 'You swapped price tags and resold the goods for {cash}.', lose: 'Store security had you on camera.' } },
  { id: 'con_tourist', label: 'Con a tourist', desc: 'A smooth story and a fast exit. Looks help.', minAge: 16,
    o: { difficulty: 45, looks: true, money: [200, 900], heat: [3, 7], gain: 3, karma: 3, tier: 1, charge: 'fraud', win: 'You talked a tourist out of {cash}.', lose: 'The tourist called a cop who was standing right there.' } },
  { id: 'distract_grab', label: 'Distract and grab', desc: 'Team up for a quick theft. Higher reward, higher risk.', minAge: 16,
    o: { difficulty: 50, money: [300, 1500], heat: [5, 10], gain: 4, karma: 4, tier: 2, charge: 'theft', win: 'Your partner caused a scene while you grabbed {cash} from the till.', lose: 'A bystander tackled you on the way out.' } },
  { id: 'card_skim', label: 'Card skimming', desc: 'Electronic fraud. Big money, lots of evidence.', minAge: 18,
    o: { difficulty: 60, money: [1000, 4000], heat: [8, 14], gain: 4, karma: 4, tier: 2, charge: 'card fraud', win: 'Your skimmer at a gas station pump netted {cash}.', lose: 'The bank traced the skimmer back to you.' } },
  { id: 'burglary', label: 'Burglary', desc: 'Break into an empty house.', minAge: 16,
    o: { difficulty: 60, money: [1500, 6000], heat: [10, 16], gain: 5, karma: 6, tier: 2, charge: 'burglary', win: 'You cleaned out a house while the owners were on vacation. Fenced for {cash}.', lose: 'A silent alarm brought the police.' } },
  { id: 'fake_id', label: 'Buy a forged ID', desc: 'Dark web paperwork. Your crimes draw 30% less heat. $500.', minAge: 18, cost: () => 500, cond: s => !s.person.flags.fakeId,
    run: s => { if (chance(0.8)) { s.person.flags.fakeId = true; adjust(s, { crime: 2 }); return 'Your forged ID arrived in the mail, looking flawless.'; } addLawHeat(s, 15); openCase(s, 'possessing forged documents', 2); return 'The package was intercepted. You were arrested.'; } }
];

for (const c of CRIME_ACTIVITIES) {
  ACTIVITIES.push({ id: c.id, group: 'Crime', label: c.label, desc: c.desc, minAge: c.minAge, cost: c.cost, cond: c.cond, run: c.run || (s => attemptCrime(s, c.o)) });
}

/* ---------------- Yearly law upkeep ---------------- */

registerSystem({
  id: 'law',
  order: 20,
  init(s) { s.person.law = freshLaw(); },
  migrate(s) {
    const p = s.person;
    p.law = Object.assign(freshLaw(), p.law || {});
    // Old saves only counted offenses; give them placeholder entries.
    while (p.law.offenses.length < (p.crime.record || 0)) p.law.offenses.push({ age: p.age, year: s.year, crime: 'an earlier offense', tier: 1 });
  },
  heir(oldS, ns) { ns.person.law = freshLaw(); },
  year(s) {
    const p = s.person;
    const law = p.law;
    // Heat cools off over time, faster with good karma.
    addLawHeat(s, p.stats.karma >= 70 ? -8 : -5);
    // A hot criminal operation shows up in your life.
    if (p.crime.career && p.crime.state) {
      const h = p.crime.state.player.heat;
      law.heat = Math.max(law.heat, Math.round(Math.max(h.pd, h.feds) / 2));
    }
    // Probation: a yearly check.
    if (law.probation > 0 && !p.prison) {
      law.probation--;
      if (chance(0.15)) {
        law.probation = 0;
        const years = rand(1, 2);
        sendToPrison(s, years, 'violating probation');
      } else if (law.probation === 0) {
        log(s, 'You completed your probation.', 'crime');
      }
    }
    if (p.prison || law.case) return;
    // Arrests when the heat is on.
    if (law.heat > 80) {
      law.heat = 45;
      openCase(s, 'outstanding warrants', 2);
    } else if (law.heat > 60 && chance(0.25)) {
      law.heat = 40;
      openCase(s, 'outstanding warrants', 2);
    }
  }
});

/* ---------------- Law tab ---------------- */

function lawTabVisible(s) {
  const p = s.person;
  return p.age >= 18 || p.age >= 10 && (p.law.heat > 0 || p.law.offenses.length > 0 || p.law.probation > 0 || !!p.prison);
}

function renderLawTab() {
  const p = G.person;
  const law = p.law;
  const tier = heatTier(law.heat);
  const record = law.offenses.length
    ? law.offenses.slice().reverse().map(o => `<div class="item"><div class="item-info"><div class="item-title">${esc(o.crime)}</div><div class="muted small">Age ${o.age} &middot; ${o.year} &middot; ${CASE_TIERS[o.tier] || 'Minor'} offense</div></div></div>`).join('')
    : '<div class="muted">Clean record.</div>';
  const lieLowUsed = usedThisYear(G, 'law_lie_low');
  return `${renderTaxCard()}
    <div class="card">
      <h2>Heat</h2>
      ${statBar('Heat', law.heat, true)}
      <div class="kv"><span class="muted">Status</span><span>${tier.label}</span></div>
      <div class="muted small">${tier.effect} Heat cools by 5 a year (8 with Karma 70+).</div>
      <div class="row">${lieLowUsed ? '<span class="muted small done">Lying low this year</span>' : `<button onclick="uiLawLieLow()">Lie low this year</button>`}</div>
    </div>
    <div class="card">
      <h2>Legal status</h2>
      <div class="kv"><span class="muted">Probation</span><span>${law.probation ? `${law.probation} year${law.probation > 1 ? 's' : ''} left` : 'None'}</span></div>
      <div class="kv"><span class="muted">Prison</span><span>${p.prison ? `${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left` : 'Free'}</span></div>
      <div class="kv"><span class="muted">Forged ID</span><span>${p.flags.fakeId ? 'Yes (30% less heat)' : 'No'}</span></div>
      <div class="muted small">In court you can fight the charge, take a plea deal, or hire a criminal lawyer (${fmtMoney(LAWYERS.criminal.cost)}) or a top lawyer (${fmtMoney(LAWYERS.top.cost)}) first.</div>
    </div>
    <div class="card"><h2>Criminal record (${law.offenses.length})</h2>${record}</div>
  `;
}

function lieLow(s) {
  if (usedThisYear(s, 'law_lie_low')) return { ok: false, text: "You're already lying low this year." };
  markUsed(s, 'law_lie_low');
  addLawHeat(s, -10);
  adjust(s, { happiness: -2 });
  const text = 'You stayed home, kept your head down and avoided old friends. The heat cooled off.';
  log(s, text, 'crime');
  return { ok: true, text };
}

registerTab({ id: 'law', label: 'Law', order: 60, show: s => lawTabVisible(s), render: () => renderLawTab() });

registerStatus(s => {
  const law = s.person.law;
  if (!law || law.heat <= 0) return null;
  return ['Heat', `${law.heat} (${heatTier(law.heat).label})`];
});
registerStatus(s => {
  const law = s.person.law;
  return law && law.probation > 0 ? ['Probation', `${law.probation} year${law.probation > 1 ? 's' : ''} left`] : null;
});
