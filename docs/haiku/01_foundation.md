# Phase 1: Foundation: registries, Actions tiles, Creative and IQ, keyboard Age Up, log filters

**Goal.** Prepare the code so every later feature is one new file plus one `<script>` tag, and make the Actions tab work like a category menu.

**What this phase builds**

- `js/registry.js`: four registries (`registerSystem` for yearly hooks, `registerTab` for bottom-nav tabs, `registerStatus` for Life-tab status lines, `defineActionGroup` for action categories).
- Hook calls in the four core places: new life (`init`), loading a save (`migrate`), Age Up (`year`, right after `yearPeople`), and continuing as an heir (`heir`).
- A new **Creative** stat and a hidden **IQ** (70-145) that caps Smarts and is revealed at age 8.
- The Activities tab becomes **Actions**: a grid of category tiles (Study, Exercise, Socialise and so on). Tapping a tile lists its options. Each category has a yearly limit (`cap`), tracked in `s.groupUsed`.
- Tab renames: Activities shows as "Actions", Career as "Work", Settings as "More". Tab ids stay the same.
- Filter chips on the life story: All, Important, Money, People, Health, Work.
- Space or Enter ages up on desktop.

**Files touched:** `index.html`, `js/registry.js` (new), `js/data.js`, `js/state.js`, `js/sim.js`, `js/actions.js`, `js/ui.js`, `js/main.js`, `css/style.css`.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 1.1 of 28: Create `js/registry.js` (new file, 70 lines)

Use the **Write** tool to create `js/registry.js` with exactly this content (everything between the fences, nothing else):

````js
/* ============================================================
   SECOND CHANCE - registries
   Systems, tabs, status lines and action groups register
   themselves here, so a new feature is one new file plus one
   <script> tag instead of edits all over the code.
   ============================================================ */

/* ---------------- Systems (yearly hooks) ----------------
   registerSystem({
     id: 'law',
     order: 20,                 // lower runs first
     init(s)        { ... },    // new life: add your state fields
     migrate(s)     { ... },    // loading a save: fill missing fields
     year(s)        { ... },    // every Age Up, after yearPeople
     heir(oldS, newS) { ... }   // continuing as a child
   });
*/
const SYSTEMS = [];

function registerSystem(sys) {
  SYSTEMS.push(sys);
  SYSTEMS.sort((a, b) => (a.order || 50) - (b.order || 50));
}

function runHook(name, a, b) {
  for (const sys of SYSTEMS) {
    if (typeof sys[name] === 'function') sys[name](a, b);
  }
}

/* ---------------- Extra bottom-nav tabs ----------------
   registerTab({ id: 'law', label: 'Law', order: 60,
                 show: s => true, render: () => '<div class="card">...</div>' });
   Base tab orders: Life 10, Actions 20, People 30, Work 40, More 90.
*/
const EXTRA_TABS = [];

function registerTab(tab) {
  EXTRA_TABS.push(tab);
  EXTRA_TABS.sort((a, b) => (a.order || 50) - (b.order || 50));
}

/* ---------------- Status lines on the Life tab ----------------
   registerStatus(s => ['Heat', '42 (Suspected)'])   // return null to hide
*/
const STATUS_LINES = [];

function registerStatus(fn) {
  STATUS_LINES.push(fn);
}

/* ---------------- Action groups (category tiles) ----------------
   defineActionGroup('Exercise', { order: 30, cap: 2, desc: '...' })
   cap = how many actions from this group per year (0 = no limit).
*/
const ACTION_GROUPS = {};

function defineActionGroup(name, opts) {
  ACTION_GROUPS[name] = Object.assign({ order: 50, cap: 0, desc: '' }, ACTION_GROUPS[name] || {}, opts || {});
}

function groupCap(name) {
  const g = ACTION_GROUPS[name];
  return g ? g.cap : 0;
}

function groupOrder(name) {
  const g = ACTION_GROUPS[name];
  return g ? g.order : 50;
}
````

### Step 1.2 of 28: Edit `index.html` (FIND starts at line 10)

Open `index.html`, go to line 10, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <div id="app"></div>

  <script src="js/util.js"></script>
  <script src="js/data.js"></script>
  <script src="js/state.js"></script>
  <script src="js/sim.js"></script>
````

REPLACE WITH:

````html
  <div id="app"></div>

  <script src="js/util.js"></script>
  <script src="js/registry.js"></script>
  <script src="js/data.js"></script>
  <script src="js/state.js"></script>
  <script src="js/sim.js"></script>
````

### Step 1.3 of 28: Edit `js/data.js` (FIND starts at line 24)

Open `js/data.js`, go to line 24, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  { id: 'smarts',    label: 'Smarts' },
  { id: 'looks',     label: 'Looks' },
  { id: 'fitness',   label: 'Fitness' },
  { id: 'stress',    label: 'Stress', inverse: true },
  { id: 'karma',     label: 'Karma' },
  { id: 'crime',     label: 'Street Smarts' }
];
const STAT_IDS = ['health', 'happiness', 'smarts', 'looks', 'fitness', 'stress', 'karma', 'crime'];

const MONTHS_PER_YEAR = 12; // mafia turns per year of life

````

REPLACE WITH:

````js
  { id: 'smarts',    label: 'Smarts' },
  { id: 'looks',     label: 'Looks' },
  { id: 'fitness',   label: 'Fitness' },
  { id: 'creative',  label: 'Creative' },
  { id: 'stress',    label: 'Stress', inverse: true },
  { id: 'karma',     label: 'Karma' },
  { id: 'crime',     label: 'Street Smarts' }
];
const STAT_IDS = ['health', 'happiness', 'smarts', 'looks', 'fitness', 'stress', 'karma', 'crime', 'creative'];

// IQ is fixed at birth and caps how high Smarts can go.
function smartsCap(iq) {
  if (!iq) return 100;
  if (iq >= 130) return 95;
  if (iq >= 120) return 88;
  if (iq >= 110) return 80;
  if (iq >= 90) return 72;
  if (iq >= 80) return 62;
  return 50;
}

// Bell-curve IQ between 70 and 145 (mean 100).
function rollIQ() {
  const z = (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;
  return clamp(Math.round(100 + 15 * z), 70, 145);
}

const MONTHS_PER_YEAR = 12; // mafia turns per year of life

````

### Step 1.4 of 28: Edit `js/state.js` (FIND starts at line 62)

Open `js/state.js`, go to line 62, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function freshPlayer(opts) {
  const gender = opts.gender || pick(['male', 'female', 'nonbinary']);
  const bg = BACKGROUNDS[opts.background];
  return {
    first: opts.first || firstNameFor(gender),
    last: opts.last,
````

REPLACE WITH:

````js
function freshPlayer(opts) {
  const gender = opts.gender || pick(['male', 'female', 'nonbinary']);
  const bg = BACKGROUNDS[opts.background];
  const iq = rollIQ();
  return {
    first: opts.first || firstNameFor(gender),
    last: opts.last,
````

### Step 1.5 of 28: Edit `js/state.js` (FIND starts at line 75)

Open `js/state.js`, go to line 75, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    stats: {
      health: rand(80, 100),
      happiness: clamp(rand(60, 85) + bg.happiness, 0, 100),
      smarts: rand(20, 85),
      looks: rand(20, 85),
      fitness: rand(40, 70),
      stress: rand(5, 20),
      karma: 50,
      crime: 0
    },
    money: 0,
    debt: 0,
    education: { level: 'none', enrolled: null, grades: 0, major: null, collegeYears: 0 },
````

REPLACE WITH:

````js
    stats: {
      health: rand(80, 100),
      happiness: clamp(rand(60, 85) + bg.happiness, 0, 100),
      smarts: Math.min(rand(20, 85), smartsCap(iq)),
      looks: rand(20, 85),
      fitness: rand(40, 70),
      stress: rand(5, 20),
      karma: 50,
      crime: 0,
      creative: rand(15, 60)
    },
    iq,
    money: 0,
    debt: 0,
    education: { level: 'none', enrolled: null, grades: 0, major: null, collegeYears: 0 },
````

### Step 1.6 of 28: Edit `js/state.js` (FIND starts at line 120)

Open `js/state.js`, go to line 120, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    people: [],
    log: [],
    used: {},            // actionKey -> true, reset every year
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},    // eventId -> age last seen
````

REPLACE WITH:

````js
    people: [],
    log: [],
    used: {},            // actionKey -> true, reset every year
    groupUsed: {},       // action group -> actions used this year
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},    // eventId -> age last seen
````

### Step 1.7 of 28: Edit `js/state.js` (FIND starts at line 148)

Open `js/state.js`, go to line 148, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  const p = s.person;
  log(s, `You were born in ${p.city} to a ${bg.label.toLowerCase()}. Your name is ${p.first} ${p.last}.`, 'milestone');
  refreshJobBoard(s);
  return s;
}

````

REPLACE WITH:

````js
  const p = s.person;
  log(s, `You were born in ${p.city} to a ${bg.label.toLowerCase()}. Your name is ${p.first} ${p.last}.`, 'milestone');
  refreshJobBoard(s);
  runHook('init', s);
  return s;
}

````

### Step 1.8 of 28: Edit `js/state.js` (FIND starts at line 175)

Open `js/state.js`, go to line 175, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  for (const [k, v] of Object.entries(changes)) {
    if (k === 'money') p.money += v;
    else if (k === 'debt') p.debt = Math.max(0, p.debt + v);
    else if (STAT_IDS.includes(k)) p.stats[k] = clamp(p.stats[k] + v, 0, 100);
  }
}
````

REPLACE WITH:

````js
  for (const [k, v] of Object.entries(changes)) {
    if (k === 'money') p.money += v;
    else if (k === 'debt') p.debt = Math.max(0, p.debt + v);
    else if (k === 'smarts' && v > 0) {
      // Gains stop at the IQ cap; a value already above it (old saves) is kept.
      p.stats.smarts = Math.max(p.stats.smarts, Math.min(p.stats.smarts + v, smartsCap(p.iq)));
    }
    else if (STAT_IDS.includes(k)) p.stats[k] = clamp(p.stats[k] + v, 0, 100);
  }
}
````

### Step 1.9 of 28: Edit `js/state.js` (FIND starts at line 222)

Open `js/state.js`, go to line 222, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function migrate(s) {
  if (!s || !s.person) return null;
  s.used = s.used || {};
  s.eventQueue = s.eventQueue || [];
  s.eventHistory = s.eventHistory || {};
  s.jobBoard = s.jobBoard || [];
````

REPLACE WITH:

````js
function migrate(s) {
  if (!s || !s.person) return null;
  s.used = s.used || {};
  s.groupUsed = s.groupUsed || {};
  s.eventQueue = s.eventQueue || [];
  s.eventHistory = s.eventHistory || {};
  s.jobBoard = s.jobBoard || [];
````

### Step 1.10 of 28: Edit `js/state.js` (FIND starts at line 232)

Open `js/state.js`, go to line 232, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if (p.stats.karma === undefined) p.stats.karma = 50;
  p.crime = Object.assign(freshCrime(), p.crime || {});
  if (p.prison === undefined) p.prison = null;
  s.version = SAVE_VERSION;
  return s;
}
````

REPLACE WITH:

````js
  if (p.stats.karma === undefined) p.stats.karma = 50;
  p.crime = Object.assign(freshCrime(), p.crime || {});
  if (p.prison === undefined) p.prison = null;
  if (p.stats.creative === undefined) p.stats.creative = rand(15, 60);
  if (!p.iq) p.iq = rollIQ();
  runHook('migrate', s);
  s.version = SAVE_VERSION;
  return s;
}
````

### Step 1.11 of 28: Edit `js/sim.js` (FIND starts at line 9)

Open `js/sim.js`, go to line 9, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if (!p.alive || s.pendingEvent) return;

  s.used = {};
  s.banner = null;
  p.age++;
  s.year++;
````

REPLACE WITH:

````js
  if (!p.alive || s.pendingEvent) return;

  s.used = {};
  s.groupUsed = {};
  s.banner = null;
  p.age++;
  s.year++;
````

### Step 1.12 of 28: Edit `js/sim.js` (FIND starts at line 23)

Open `js/sim.js`, go to line 23, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  yearMoney(s);
  yearBody(s);
  yearPeople(s);

  if (checkDeath(s)) return;

````

REPLACE WITH:

````js
  yearMoney(s);
  yearBody(s);
  yearPeople(s);
  runHook('year', s);

  if (checkDeath(s)) return;

````

### Step 1.13 of 28: Edit `js/sim.js` (FIND starts at line 370)

Open `js/sim.js`, go to line 370, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if (p.age === 18) {
    log(s, 'You turned 18. You are legally an adult.', 'milestone');
  }
}

/* ---------------- Continue as heir ---------------- */
````

REPLACE WITH:

````js
  if (p.age === 18) {
    log(s, 'You turned 18. You are legally an adult.', 'milestone');
  }
  if (p.age === 8 && !p.flags.iqKnown) {
    p.flags.iqKnown = true;
    log(s, `Your school tested your IQ: ${p.iq}.`, 'school');
  }
}

/* ---------------- Continue as heir ---------------- */
````

### Step 1.14 of 28: Edit `js/sim.js` (FIND starts at line 418)

Open `js/sim.js`, go to line 418, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    people: [],
    log: [],
    used: {},
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},
````

REPLACE WITH:

````js
    people: [],
    log: [],
    used: {},
    groupUsed: {},
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},
````

### Step 1.15 of 28: Edit `js/sim.js` (FIND starts at line 429)

Open `js/sim.js`, go to line 429, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  };

  // Children take after their parent a little.
  for (const k of ['smarts', 'looks']) {
    ns.person.stats[k] = clamp(Math.round((ns.person.stats[k] + old.stats[k]) / 2 + rand(-8, 8)), 5, 95);
  }
  ns.person.money = share;

  // A criminal operation can be handed down to the next generation.
````

REPLACE WITH:

````js
  };

  // Children take after their parent a little.
  ns.person.iq = clamp(Math.round((ns.person.iq + (old.iq || 100)) / 2 + rand(-8, 8)), 70, 145);
  if (ns.person.age >= 8) ns.person.flags.iqKnown = true;
  for (const k of ['smarts', 'looks', 'creative']) {
    ns.person.stats[k] = clamp(Math.round((ns.person.stats[k] + (old.stats[k] || 30)) / 2 + rand(-8, 8)), 5, 95);
  }
  ns.person.stats.smarts = Math.min(ns.person.stats.smarts, smartsCap(ns.person.iq));
  ns.person.money = share;

  // A criminal operation can be handed down to the next generation.
````

### Step 1.16 of 28: Edit `js/sim.js` (FIND starts at line 461)

Open `js/sim.js`, go to line 461, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js

  log(ns, `You are ${child.first} ${child.last}, child of ${old.first}. Generation ${ns.generation} begins at age ${child.age}.`, 'milestone');
  if (share > 0) log(ns, `You inherited ${fmtMoney(share)} from ${old.first}'s estate.`, 'money');
  refreshJobBoard(ns);
  return ns;
}
````

REPLACE WITH:

````js

  log(ns, `You are ${child.first} ${child.last}, child of ${old.first}. Generation ${ns.generation} begins at age ${child.age}.`, 'milestone');
  if (share > 0) log(ns, `You inherited ${fmtMoney(share)} from ${old.first}'s estate.`, 'money');
  runHook('heir', s, ns);
  refreshJobBoard(ns);
  return ns;
}
````

### Step 1.17 of 28: Edit `js/actions.js` (FIND starts at line 7)

Open `js/actions.js`, go to line 7, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function usedThisYear(s, key) { return !!s.used[key]; }
function markUsed(s, key) { s.used[key] = true; }

/* ---------------- Activities ---------------- */

const ACTIVITIES = [
  // Baby & toddler
  { id: 'nap', group: 'Mind & Body', label: 'Nap', desc: 'Sleep like a baby.', minAge: 0, maxAge: 3,
    run: s => { adjust(s, { health: 2, happiness: 2 }); return 'You took a long, glorious nap.'; } },
  { id: 'cry', group: 'Social', label: 'Cry for attention', desc: 'Works every time.', minAge: 0, maxAge: 3,
    run: s => { parents(s).forEach(n => adjustCloseness(n, 2)); adjust(s, { happiness: 3 }); return 'You cried until someone picked you up. Success.'; } },
  { id: 'play', group: 'Leisure', label: 'Play', desc: 'Run around, make a mess.', minAge: 1, maxAge: 12,
    run: s => { adjust(s, { happiness: 5, fitness: 2 }); return 'You played until you were exhausted.'; } },

  // Mind & Body
  { id: 'study', group: 'Mind & Body', label: 'Study', desc: 'Smarts up, grades up, a little stress.', minAge: 5,
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 6, 0, 100); adjust(s, { smarts: rand(1, 3), stress: 2 }); return e.enrolled ? 'You hit the books. Your grades improved.' : 'You spent the year learning new things.'; } },
  { id: 'read', group: 'Mind & Body', label: 'Read a book', desc: 'A quiet way to get smarter.', minAge: 4,
    run: s => { adjust(s, { smarts: rand(1, 2), happiness: 1, stress: -2 }); return `You read ${pick(['a mystery novel', 'a history book', 'a biography', 'a sci-fi epic', 'a self-help book'])}.`; } },
  { id: 'workout', group: 'Mind & Body', label: 'Work out', desc: 'Fitness and health up, stress down.', minAge: 12,
    run: s => { adjust(s, { fitness: rand(2, 5), health: 1, stress: -3 }); return 'You worked out regularly all year.'; } },
  { id: 'meditate', group: 'Mind & Body', label: 'Meditate', desc: 'Big stress relief.', minAge: 12,
    run: s => { adjust(s, { stress: -rand(8, 12), happiness: 2 }); return 'You built a daily meditation habit.'; } },
  { id: 'doctor', group: 'Mind & Body', label: 'See a doctor', desc: 'Health up. $200 for adults.', minAge: 0, cost: s => s.person.age >= 18 ? 200 : 0,
    run: s => { adjust(s, { health: rand(4, 10) }); return s.person.flags.smoker ? 'The doctor patched you up and begged you to quit smoking.' : 'The doctor gave you a clean bill of health.'; } },
  { id: 'quit_smoking', group: 'Mind & Body', label: 'Try to quit smoking', desc: 'Hard, but worth it.', minAge: 13, cond: s => s.person.flags.smoker,
    run: s => { if (chance(0.4)) { s.person.flags.smoker = false; adjust(s, { health: 4, happiness: 3 }); return 'You quit smoking for good!'; } adjust(s, { stress: 4 }); return 'You lasted three weeks before lighting up again.'; } },

  // Social
  { id: 'make_friend', group: 'Social', label: 'Make a friend', desc: 'Put yourself out there.', minAge: 4,
    run: s => { if (statCheck((s.person.stats.happiness + s.person.stats.looks) / 2, 45)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 4, 99), closeness: 55 }); adjust(s, { happiness: 4 }); return `You met ${f.first} and hit it off.`; } return "You tried to make a friend, but it didn't click."; } },
  { id: 'date', group: 'Social', label: 'Go on a date', desc: 'Find a partner.', minAge: 16, cond: s => !partnerOf(s),
    run: s => { if (statCheck(s.person.stats.looks, 50)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-4, 4), 16, 99), closeness: 60 }); adjust(s, { happiness: 8 }); return `You went on a date with ${n.first}. It went great. You're officially together!`; } adjust(s, { happiness: -3 }); return pick(['Your date spent the whole night on their phone.', 'Your date never showed up.', 'There was zero chemistry.']); } },
  { id: 'volunteer', group: 'Social', label: 'Volunteer', desc: 'Karma and happiness up.', minAge: 10,
    run: s => { adjust(s, { karma: 4, happiness: 3 }); return `You volunteered at ${pick(['a food bank', 'an animal shelter', 'a senior center', 'a community garden'])}.`; } },

  // Leisure
  { id: 'party', group: 'Leisure', label: 'Go out partying', desc: 'Fun now, regret later.', minAge: 16, maxAge: 45,
    run: s => { adjust(s, { happiness: 6, stress: -5, health: -2 }); if (!partnerOf(s) && chance(0.15)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-3, 3), 16, 99), closeness: 50 }); return `You met ${n.first} on the dance floor. You're seeing each other now.`; } return 'You had a wild night out.'; } },
  { id: 'vacation', group: 'Leisure', label: 'Take a vacation', desc: 'Happiness up, stress way down. $2,500.', minAge: 18, cost: () => 2500,
    run: s => { adjust(s, { happiness: 12, stress: -20 }); return `You took a trip to ${pick(['the mountains', 'a tropical island', 'a big European city', 'a quiet lake cabin', 'a desert road trip'])}.`; } },
````

REPLACE WITH:

````js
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
  { id: 'workout', group: 'Exercise', label: 'Work out', desc: 'Fitness and health up, stress down.', minAge: 12,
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
  { id: 'volunteer', group: 'Volunteer', label: 'Volunteer', desc: 'Karma and happiness up.', minAge: 10,
    run: s => { adjust(s, { karma: 4, happiness: 3 }); return `You volunteered at ${pick(['a food bank', 'an animal shelter', 'a senior center', 'a community garden'])}.`; } },

  // Leisure
  { id: 'party', group: 'Socialise', label: 'Go out partying', desc: 'Fun now, regret later.', minAge: 16, maxAge: 45,
    run: s => { adjust(s, { happiness: 6, stress: -5, health: -2 }); if (!partnerOf(s) && chance(0.15)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-3, 3), 16, 99), closeness: 50 }); return `You met ${n.first} on the dance floor. You're seeing each other now.`; } return 'You had a wild night out.'; } },
  { id: 'vacation', group: 'Leisure', label: 'Take a vacation', desc: 'Happiness up, stress way down. $2,500.', minAge: 18, cost: () => 2500,
    run: s => { adjust(s, { happiness: 12, stress: -20 }); return `You took a trip to ${pick(['the mountains', 'a tropical island', 'a big European city', 'a quiet lake cabin', 'a desert road trip'])}.`; } },
````

### Step 1.18 of 28: Edit `js/actions.js` (FIND starts at line 97)

Open `js/actions.js`, go to line 97, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if (!a) return { ok: false, text: "You can't do that right now." };
  const key = 'act_' + id;
  if (usedThisYear(s, key)) return { ok: false, text: "You've already done that this year." };
  const cost = a.cost ? a.cost(s) : 0;
  if (cost > s.person.money) return { ok: false, text: `You need ${fmtMoney(cost)} for that.` };
  if (cost) s.person.money -= cost;
  markUsed(s, key);
  const text = a.run(s);
  log(s, text, 'action');
  return { ok: true, text };
````

REPLACE WITH:

````js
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
  const text = a.run(s);
  log(s, text, 'action');
  return { ok: true, text };
````

### Step 1.19 of 28: Edit `js/ui.js` (FIND starts at line 5)

Open `js/ui.js`, go to line 5, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
let TAB = 'life';
let START_MODE = 'menu'; // menu | custom
let LOG_EXPANDED = false;

const TABS = [
  { id: 'life', label: 'Life' },
  { id: 'activities', label: 'Activities' },
  { id: 'people', label: 'People' },
  { id: 'career', label: 'Career' },
  { id: 'settings', label: 'Settings' }
];

function render() {
  const app = document.getElementById('app');
  const oldModal = document.getElementById('modal-root');
````

REPLACE WITH:

````js
let TAB = 'life';
let START_MODE = 'menu'; // menu | custom
let LOG_EXPANDED = false;
let ACTION_GROUP = null; // the open category on the Actions tab, or null for the tile grid
let LOG_FILTER = 'all';

const TABS = [
  { id: 'life', label: 'Life', order: 10 },
  { id: 'activities', label: 'Actions', order: 20 },
  { id: 'people', label: 'People', order: 30 },
  { id: 'career', label: 'Work', order: 40 },
  { id: 'settings', label: 'More', order: 90 }
];

// Which log tags each filter chip shows.
const LOG_FILTERS = {
  all: { label: 'All', tags: null },
  important: { label: 'Important', tags: ['milestone', 'death', 'event', 'crime', 'love'] },
  money: { label: 'Money', tags: ['money'] },
  people: { label: 'People', tags: ['social', 'love', 'family', 'death'] },
  health: { label: 'Health', tags: ['health'] },
  work: { label: 'Work', tags: ['career', 'school'] }
};

function render() {
  const app = document.getElementById('app');
  const oldModal = document.getElementById('modal-root');
````

### Step 1.20 of 28: Edit `js/ui.js` (FIND starts at line 135)

Open `js/ui.js`, go to line 135, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
}

function navTabs() {
  if (!crimeTabAvailable()) return TABS;
  const tabs = TABS.slice();
  tabs.splice(4, 0, { id: 'crime', label: 'Crime' });
  return tabs;
}

function renderNav() {
````

REPLACE WITH:

````js
}

function navTabs() {
  const tabs = TABS.slice();
  for (const t of EXTRA_TABS) {
    if (!t.show || t.show(G)) tabs.push(t);
  }
  if (crimeTabAvailable()) tabs.push({ id: 'crime', label: 'Crime', order: 70 });
  return tabs.sort((a, b) => a.order - b.order);
}

function renderNav() {
````

### Step 1.21 of 28: Edit `js/ui.js` (FIND starts at line 162)

Open `js/ui.js`, go to line 162, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'settings': return renderSettings();
    default: return renderLife();
  }
}

````

REPLACE WITH:

````js
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'settings': return renderSettings();
    case 'life': return renderLife();
    default: {
      const extra = EXTRA_TABS.find(t => t.id === TAB && (!t.show || t.show(G)));
      if (extra) return extra.render();
      TAB = 'life';
      return renderLife();
    }
  }
}

````

### Step 1.22 of 28: Edit `js/ui.js` (FIND starts at line 194)

Open `js/ui.js`, go to line 194, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  const lines = [['Education', edu], ['Work', work], ['Home', p.prison ? 'Prison cell' : home], ['Love', love]];
  if (p.crime.career && p.crime.state) lines.push(['Crime', `${p.crime.state.player.rank} &middot; ${p.crime.monthsLeft}/${MONTHS_PER_YEAR} months left`]);
  if (p.crime.record > 0) lines.push(['Record', `${p.crime.record} offense${p.crime.record > 1 ? 's' : ''}`]);
  return lines;
}

````

REPLACE WITH:

````js
  const lines = [['Education', edu], ['Work', work], ['Home', p.prison ? 'Prison cell' : home], ['Love', love]];
  if (p.crime.career && p.crime.state) lines.push(['Crime', `${p.crime.state.player.rank} &middot; ${p.crime.monthsLeft}/${MONTHS_PER_YEAR} months left`]);
  if (p.crime.record > 0) lines.push(['Record', `${p.crime.record} offense${p.crime.record > 1 ? 's' : ''}`]);
  if (p.flags.iqKnown) lines.push(['IQ', `${p.iq} (Smarts can reach ${smartsCap(p.iq)})`]);
  for (const fn of STATUS_LINES) {
    const line = fn(G);
    if (line) lines.push(line);
  }
  return lines;
}

````

### Step 1.23 of 28: Edit `js/ui.js` (FIND starts at line 213)

Open `js/ui.js`, go to line 213, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    <div class="card">${lines}</div>
    <div class="card">
      <h2>Your Story</h2>
      ${renderLog()}
    </div>
  `;
````

REPLACE WITH:

````js
    <div class="card">${lines}</div>
    <div class="card">
      <h2>Your Story</h2>
      <div class="chip-row log-filters">${Object.entries(LOG_FILTERS).map(([id, f]) =>
        `<button class="chip ${LOG_FILTER === id ? 'chip-on' : ''}" onclick="uiLogFilter('${id}')">${f.label}</button>`).join('')}</div>
      ${renderLog()}
    </div>
  `;
````

### Step 1.24 of 28: Edit `js/ui.js` (FIND starts at line 222)

Open `js/ui.js`, go to line 222, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js

function renderLog() {
  const byAge = new Map();
  for (const entry of G.log) {
    if (!byAge.has(entry.age)) byAge.set(entry.age, []);
    byAge.get(entry.age).push(entry);
  }
````

REPLACE WITH:

````js

function renderLog() {
  const byAge = new Map();
  const tags = (LOG_FILTERS[LOG_FILTER] || LOG_FILTERS.all).tags;
  for (const entry of G.log) {
    if (tags && !tags.includes(entry.tag)) continue;
    if (!byAge.has(entry.age)) byAge.set(entry.age, []);
    byAge.get(entry.age).push(entry);
  }
````

### Step 1.25 of 28: Edit `js/ui.js` (FIND starts at line 237)

Open `js/ui.js`, go to line 237, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    </div>
  `).join('');
  const more = ages.length > 8 ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${ages.length} years`}</button>` : '';
  return html + more;
}

/* ---------------- Activities tab ---------------- */

function renderActivities() {
  const acts = availableActivities(G);
  const groups = {};
  for (const a of acts) (groups[a.group] = groups[a.group] || []).push(a);
  const body = Object.entries(groups).map(([g, list]) => `
    <div class="card">
      <h2>${g}</h2>
      ${list.map(a => {
        const used = usedThisYear(G, 'act_' + a.id);
        return `<div class="item">
          <div class="item-info"><div class="item-title">${a.label}</div><div class="muted small">${a.desc}</div></div>
          ${used ? '<span class="muted small done">Done this year</span>' : `<button onclick="uiActivity('${a.id}')">Do it</button>`}
        </div>`;
      }).join('')}
    </div>
  `).join('');
  return `<p class="muted small pad">Each activity can be done once per year.</p>${body}`;
}

/* ---------------- People tab ---------------- */
````

REPLACE WITH:

````js
    </div>
  `).join('');
  const more = ages.length > 8 ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${ages.length} years`}</button>` : '';
  return (html || '<div class="muted small">Nothing here yet.</div>') + more;
}

/* ---------------- Activities tab ---------------- */

function groupLimitLabel(group) {
  const cap = groupCap(group);
  return cap ? `${groupUsedCount(G, group)}/${cap} this year` : 'No limit';
}

function renderActivities() {
  const acts = availableActivities(G);
  const groups = {};
  for (const a of acts) (groups[a.group] = groups[a.group] || []).push(a);
  if (ACTION_GROUP && !groups[ACTION_GROUP]) ACTION_GROUP = null;

  if (!ACTION_GROUP) {
    const names = Object.keys(groups).sort((a, b) => groupOrder(a) - groupOrder(b));
    const tiles = names.map(g => {
      const full = groupFull(G, g);
      const info = ACTION_GROUPS[g] || {};
      return `<button class="tile ${full ? 'tile-full' : ''}" onclick="uiActionGroup('${g}')">
        <span class="tile-title">${g}</span>
        <span class="tile-desc muted small">${info.desc || ''}</span>
        <span class="tile-count small ${full ? 'warn' : ''}">${groupLimitLabel(g)} &middot; ${groups[g].length} option${groups[g].length > 1 ? 's' : ''}</span>
      </button>`;
    }).join('');
    return `<p class="muted small pad">Pick a category. Each option can be done once per year, and most categories have a yearly limit.</p>
      <div class="tile-grid">${tiles}</div>`;
  }

  const list = groups[ACTION_GROUP];
  const full = groupFull(G, ACTION_GROUP);
  const rows = list.map(a => {
    const used = usedThisYear(G, 'act_' + a.id);
    const cost = a.cost ? a.cost(G) : 0;
    let action;
    if (used) action = '<span class="muted small done">Done this year</span>';
    else if (full) action = '<span class="muted small done">Limit reached</span>';
    else action = `<button onclick="uiActivity('${a.id}')">${cost ? fmtMoney(cost) : 'Do it'}</button>`;
    return `<div class="item">
      <div class="item-info"><div class="item-title">${a.label}</div><div class="muted small">${a.desc}</div></div>
      ${action}
    </div>`;
  }).join('');
  return `
    <div class="card">
      <div class="row group-head">
        <button onclick="uiActionGroup(null)">&larr; All</button>
        <span class="small ${full ? 'warn' : 'muted'}">${groupLimitLabel(ACTION_GROUP)}</span>
      </div>
      <h2>${ACTION_GROUP}</h2>
      ${rows}
    </div>`;
}

/* ---------------- People tab ---------------- */
````

### Step 1.26 of 28: Edit `js/main.js` (FIND starts at line 39)

Open `js/main.js`, go to line 39, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  }));
}

function uiTab(id) { TAB = id; render(); window.scrollTo(0, 0); }
function uiDismissBanner() { G.banner = null; render(); }
function uiToggleLog() { LOG_EXPANDED = !LOG_EXPANDED; render(); }

function uiAgeUp() {
  ageUp(G);
  LOG_EXPANDED = false;
  saveGame();
  if (TAB !== 'life') TAB = 'life';
  render();
````

REPLACE WITH:

````js
  }));
}

function uiTab(id) { TAB = id; ACTION_GROUP = null; render(); window.scrollTo(0, 0); }
function uiActionGroup(name) { ACTION_GROUP = name; render(); window.scrollTo(0, 0); }
function uiLogFilter(id) { LOG_FILTER = id; LOG_EXPANDED = false; render(); }
function uiDismissBanner() { G.banner = null; render(); }
function uiToggleLog() { LOG_EXPANDED = !LOG_EXPANDED; render(); }

function uiAgeUp() {
  if (!G || !G.person.alive || G.pendingEvent) return;
  ageUp(G);
  LOG_EXPANDED = false;
  ACTION_GROUP = null;
  saveGame();
  if (TAB !== 'life') TAB = 'life';
  render();
````

### Step 1.27 of 28: Edit `js/main.js` (FIND starts at line 117)

Open `js/main.js`, go to line 117, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  render();
}

window.addEventListener('DOMContentLoaded', () => {
  document.title = GAME_TITLE;
  render();
````

REPLACE WITH:

````js
  render();
}

// Space or Enter ages up (desktop), unless you're typing or pressing a button.
window.addEventListener('keydown', e => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  const tag = (e.target && e.target.tagName) || '';
  if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(tag)) return;
  if (!G || !G.person.alive || G.pendingEvent || TAB === 'crime') return;
  e.preventDefault();
  uiAgeUp();
});

window.addEventListener('DOMContentLoaded', () => {
  document.title = GAME_TITLE;
  render();
````

### Step 1.28 of 28: Edit `css/style.css` (FIND starts at line 176)

Open `css/style.css`, go to line 176, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````css
}
.crime-bar button { min-height: 34px; padding: 6px 12px; }
.crime-frame, #crime-frame { flex: 1; width: 100%; border: 0; background: var(--bg); }
````

REPLACE WITH:

````css
}
.crime-bar button { min-height: 34px; padding: 6px 12px; }
.crime-frame, #crime-frame { flex: 1; width: 100%; border: 0; background: var(--bg); }

/* ---------- Action tiles ---------- */
.tile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tile {
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
  text-align: left; padding: 12px; min-height: 92px;
  background: var(--panel); border: 1px solid var(--border); border-radius: 12px;
}
.tile-title { font-weight: 700; font-size: 1rem; }
.tile-desc { line-height: 1.3; }
.tile-count { margin-top: auto; color: var(--accent); }
.tile-full { opacity: 0.6; }
.group-head { margin-top: 0; margin-bottom: 8px; }
.chip-on { background: var(--accent); border-color: var(--accent); color: #fff; }
.log-filters { margin-bottom: 8px; }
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
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p1.js
   ```

4. Phase 1 checks (included in the smoke test above through `checks/p1.js`):
   - The Actions tab shows category tiles, and the Study tile allows at most 3 actions a year.
   - Pressing Space ages up.
   - At age 10 the Life tab shows an IQ line.
   - The bottom bar reads Life, Actions, People, Work, More.
   - The life story has 6 filter chips.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 1: registries, action categories, Creative and IQ, log filters"
```
