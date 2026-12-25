# Phase 3: Law and the merged crime path: heat, record, courts, lawyers, plea deals, probation, petty crime

**Goal.** One law system for every kind of crime. Childhood mischief, adult petty crime and the embedded mafia career all report to `s.person.law`. Getting caught as an adult (or arrested in the mafia game) opens a court case where you choose to fight it, take a plea deal, or hire a better lawyer first.

**What this phase builds**

- `js/law.js`, which contains:
  - **Heat** (0-100) with five tiers: Clean, Noticed, Suspected, Wanted, Fugitive. It decays each year, and the mafia game's heat raises it.
  - **The criminal record** as a list of offenses. `p.crime.record` always equals the count, so old code keeps working.
  - **Court cases** in three tiers, decided in the `court_case` event.
  - **Lawyers:** public defender, criminal lawyer ($5,000), top lawyer ($25,000).
  - **Plea deals and probation**, with a yearly probation check.
  - **Arrests** when heat is Wanted or Fugitive.
  - **A police stop event.**
  - **A new Crime action category (16+):** price-swap fraud, conning tourists, distract and grab, card skimming, burglary, and buying a forged ID.
  - **A Law tab** showing heat, legal status and the record, with a "Lie low" button.
- `js/crime.js`: juvenile offenses go on the record. Adult mischief and mafia arrests now open court cases instead of going straight to prison. A prison escape adds an offense and heat.
- `js/actions.js`: job applications get -10 when heat is above 40.

**Files touched:** `js/law.js` (new), `index.html`, `js/crime.js`, `js/actions.js`, `js/main.js`.

**Requires:** Phases 1-2 finished and committed.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 3.1 of 9: Create `js/law.js` (new file, 306 lines)

Use the **Write** tool to create `js/law.js` with exactly this content (everything between the fences, nothing else):

````js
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
  const odds = clamp(lw.acquit + (p.stats.karma - 50) / 500 - (c.tier - 1) * 0.05, 0.05, 0.85);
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
      { label: 'Run for it', effect: s => { if (statCheck(s.person.stats.fitness, 60)) { addLawHeat(s, 10); adjust(s, { crime: 2 }); return 'You lost them in the back alleys. They know your face now.'; } addLawHeat(s, 10); openCase(s, 'resisting arrest', 1); return 'You did not get far. You were arrested for resisting.'; } }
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
  return p.age >= 10 && (p.law.heat > 0 || p.law.offenses.length > 0 || p.law.probation > 0 || !!p.prison);
}

function renderLawTab() {
  const p = G.person;
  const law = p.law;
  const tier = heatTier(law.heat);
  const record = law.offenses.length
    ? law.offenses.slice().reverse().map(o => `<div class="item"><div class="item-info"><div class="item-title">${esc(o.crime)}</div><div class="muted small">Age ${o.age} &middot; ${o.year} &middot; ${CASE_TIERS[o.tier] || 'Minor'} offense</div></div></div>`).join('')
    : '<div class="muted">Clean record.</div>';
  const lieLowUsed = usedThisYear(G, 'law_lie_low');
  return `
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
````

### Step 3.2 of 9: Edit `index.html` (FIND starts at line 18)

Open `index.html`, go to line 18, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <script src="js/actions.js"></script>
  <script src="js/actions_more.js"></script>
  <script src="js/crime.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

REPLACE WITH:

````html
  <script src="js/actions.js"></script>
  <script src="js/actions_more.js"></script>
  <script src="js/crime.js"></script>
  <script src="js/law.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

### Step 3.3 of 9: Edit `js/crime.js` (FIND starts at line 33)

Open `js/crime.js`, go to line 33, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    parents(s).forEach(n => adjustCloseness(n, -(o.serious ? 10 : 5)));
    if (p.education.enrolled) p.education.grades = clamp(p.education.grades - (o.serious ? 8 : 3), 0, 100);
    if (o.serious) {
      p.crime.record++;
      if (p.crime.record >= 3) {
        adjust(s, { happiness: -12 });
        return `${o.lose} With ${p.crime.record} offenses on your record, a judge sent you to juvenile detention for six months.`;
````

REPLACE WITH:

````js
    parents(s).forEach(n => adjustCloseness(n, -(o.serious ? 10 : 5)));
    if (p.education.enrolled) p.education.grades = clamp(p.education.grades - (o.serious ? 8 : 3), 0, 100);
    if (o.serious) {
      recordOffense(s, `${o.label.toLowerCase()} (juvenile)`, 1);
      addLawHeat(s, 5);
      if (p.crime.record >= 3) {
        adjust(s, { happiness: -12 });
        return `${o.lose} With ${p.crime.record} offenses on your record, a judge sent you to juvenile detention for six months.`;
````

### Step 3.4 of 9: Edit `js/crime.js` (FIND starts at line 43)

Open `js/crime.js`, go to line 43, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    }
    return `${o.lose} Your parents grounded you.`;
  }
  // Adults
  if (o.serious) {
    p.crime.record++;
    if (p.crime.record >= 2 && chance(0.6)) {
      const years = rand(1, 2);
      sendToPrison(s, years, o.label.toLowerCase());
      return `${o.lose} With prior offenses, the judge sentenced you to ${years} year${years > 1 ? 's' : ''} in prison.`;
    }
    const fine = Math.min(Math.max(0, p.money), 750);
    p.money -= fine;
    return `${o.lose} You were arrested and fined ${fmtMoney(fine)}. It's on your record now.`;
  }
  return `${o.lose} You got away with a warning.`;
}
````

REPLACE WITH:

````js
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
````

### Step 3.5 of 9: Edit `js/crime.js` (FIND starts at line 121)

Open `js/crime.js`, go to line 121, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  { id: 'yard_fight', label: 'Fight in the yard', desc: 'Respect inside comes at a price.',
    run: s => { if (statCheck(s.person.stats.fitness, 55)) { adjust(s, { crime: 4, karma: -3 }); return 'You won a fight in the yard. Nobody messes with you now.'; } adjust(s, { health: -12, crime: 1 }); return 'You lost a fight in the yard and spent a week in the infirmary.'; } },
  { id: 'escape', label: 'Attempt an escape', desc: 'If it fails, you get more time.',
    run: s => { const p = s.person; if (statCheck(p.stats.crime + p.stats.smarts / 3, 85)) { p.prison = null; p.crime.record++; adjust(s, { happiness: 15, crime: 8 }); return 'You slipped out during a laundry run. You are free, and wanted.'; } p.prison.yearsLeft += 2; p.prison.total += 2; adjust(s, { health: -5, happiness: -8 }); return 'The guards caught you at the fence. Two years were added to your sentence.'; } }
];
for (const a of PRISON_ACTIVITIES) ACTIVITIES.push(Object.assign({ group: 'Prison Life', minAge: 0, prisonOnly: true }, a));

````

REPLACE WITH:

````js
  { id: 'yard_fight', label: 'Fight in the yard', desc: 'Respect inside comes at a price.',
    run: s => { if (statCheck(s.person.stats.fitness, 55)) { adjust(s, { crime: 4, karma: -3 }); return 'You won a fight in the yard. Nobody messes with you now.'; } adjust(s, { health: -12, crime: 1 }); return 'You lost a fight in the yard and spent a week in the infirmary.'; } },
  { id: 'escape', label: 'Attempt an escape', desc: 'If it fails, you get more time.',
    run: s => { const p = s.person; if (statCheck(p.stats.crime + p.stats.smarts / 3, 85)) { p.prison = null; recordOffense(s, 'escaping from prison', 2); addLawHeat(s, 40); adjust(s, { happiness: 15, crime: 8 }); return 'You slipped out during a laundry run. You are free, and wanted.'; } p.prison.yearsLeft += 2; p.prison.total += 2; adjust(s, { health: -5, happiness: -8 }); return 'The guards caught you at the fence. Two years were added to your sentence.'; } }
];
for (const a of PRISON_ACTIVITIES) ACTIVITIES.push(Object.assign({ group: 'Prison Life', minAge: 0, prisonOnly: true }, a));

````

### Step 3.6 of 9: Edit `js/crime.js` (FIND starts at line 265)

Open `js/crime.js`, go to line 265, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  state.player.heat.pd = 0;
  state.player.heat.feds = 0;
  state.player.cash.dirty = 0;
  p.crime.record++;
  sendToPrison(s, years, feds ? 'federal racketeering charges' : 'organized crime');
  return years;
}

````

REPLACE WITH:

````js
  state.player.heat.pd = 0;
  state.player.heat.feds = 0;
  state.player.cash.dirty = 0;
  // The case goes to court (law.js): a lawyer or a plea deal can cut the years.
  openCase(s, feds ? 'federal racketeering' : 'organized crime', 3, { years });
  return years;
}

````

### Step 3.7 of 9: Edit `js/crime.js` (FIND starts at line 284)

Open `js/crime.js`, go to line 284, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
      return; // the mafia game shows its own victory screen
    case 'arrest': {
      const years = crimeArrest(s, state);
      exitCrimeView({ title: 'Busted', text: `You were arrested and sentenced to ${years} years in prison. Your dirty cash was seized.` });
      return;
    }
    case 'death':
````

REPLACE WITH:

````js
      return; // the mafia game shows its own victory screen
    case 'arrest': {
      const years = crimeArrest(s, state);
      exitCrimeView({ title: 'Busted', text: `You were arrested. Your dirty cash was seized, and you face up to ${years} years in prison. Your case goes to court.` });
      return;
    }
    case 'death':
````

### Step 3.8 of 9: Edit `js/actions.js` (FIND starts at line 237)

Open `js/actions.js`, go to line 237, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  const blocker = meetsJobRequirements(s, career);
  if (blocker) return { ok: false, text: `Application rejected: ${blocker}.` };
  // Background checks: a criminal record makes employers nervous.
  if (!statCheck((p.stats.smarts + p.stats.looks) / 2 + 15 - p.crime.record * 8, 50)) {
    const text = `You interviewed for ${career.ladder[0]} but didn't get the job.`;
    log(s, text, 'career');
    return { ok: true, text };
````

REPLACE WITH:

````js
  const blocker = meetsJobRequirements(s, career);
  if (blocker) return { ok: false, text: `Application rejected: ${blocker}.` };
  // Background checks: a criminal record makes employers nervous.
  const heatPenalty = p.law && p.law.heat > 40 ? 10 : 0;
  if (!statCheck((p.stats.smarts + p.stats.looks) / 2 + 15 - p.crime.record * 8 - heatPenalty, 50)) {
    const text = `You interviewed for ${career.ladder[0]} but didn't get the job.`;
    log(s, text, 'career');
    return { ok: true, text };
````

### Step 3.9 of 9: Edit `js/main.js` (FIND starts at line 83)

Open `js/main.js`, go to line 83, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
}

function uiActivity(id) { commit(doActivity(G, id)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

REPLACE WITH:

````js
}

function uiActivity(id) { commit(doActivity(G, id)); }
function uiLawLieLow() { commit(lieLow(G)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

## Verify this phase

Run these from the repository root.

1. Syntax check. Every line must print nothing:

   ```bash
   for f in js/*.js legacy/js/embed.js; do node --check "$f"; done
   ```

2. Start a local server (leave it running in the background):

   ```bash
   python3 -m http.server 8930 > /tmp/sc_server.log 2>&1 &
   ```

3. Smoke test. It plays the game through the real UI, opens every tab, simulates 40 random lives, and loads an old save. It must end with `Console errors: 0 []` and print no `FAIL:` lines:

   ```bash
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p3.js
   ```

4. Phase 3 checks (run by the smoke test through `checks/p3.js`):
   - A failed burglary opens the court event with Fight, Plea and Hire-a-lawyer choices.
   - Hiring a lawyer shows the court again. A plea records the offense and gives probation.
   - Heat 95 means an arrest at the next Age Up.
   - A mafia arrest opens a tier 3 case, and a plea halves the years.
   - The Law tab renders, and "Lie low" works once per year.
   - In the real embedded mafia game, accepting arrest shows the court in the life sim.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 3: law system, courts and the merged crime path"
```
