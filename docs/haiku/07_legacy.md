# Phase 7: Legacy: will, legacy score, life goals, legacy actions, This Year panel

**Goal.** Make every life count toward a dynasty and give players direction each year.

**What this phase builds**

- `js/legacy.js`, which contains:
  - **A life goal** chosen at 16 from 7 (get rich, big family, scholar, reach the top, be loved, property owner, run the city). Reaching it gives +20 Happiness and +100 Legacy. An unfinished goal passes to the heir.
  - **A will.** The primary heir gets 60% of the estate if you continue as them.
  - **The Legacy Score**, counted at death with a full breakdown and added to the dynasty total.
  - **Legacy actions** (60+): memoir, mentoring, family history, charity.
  - **A "This year" panel** on the Life tab listing what you could still do before aging up.
- `js/ui.js`: shows the This year panel (Life), the Legacy and Will cards (More), and the Legacy Score breakdown (death screen).
- `js/sim.js`: records which child you continue as (for the will).

**Files touched:** `js/legacy.js` (new), `index.html`, `js/sim.js`, `js/ui.js`, `js/main.js`, `css/style.css`.

**Requires:** Phases 1-6 finished and committed.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 7.1 of 8: Create `js/legacy.js` (new file, 220 lines)

Use the **Write** tool to create `js/legacy.js` with exactly this content (everything between the fences, nothing else):

````js
/* ============================================================
   SECOND CHANCE - legacy: will, legacy score, life goals,
   legacy actions and the "This year" panel.

   - Will: name a primary heir. If you continue as that child they
     get 60% of the estate (100% if an only child); the others share
     the rest.
   - Legacy Score is counted at death and added to the dynasty total.
   - Life goal: chosen at 16. Reaching it gives +100 legacy and a big
     happiness boost. An unfinished goal passes to your heir.
   - Legacy actions (60+): memoir, mentoring, family history, charity.
   - "This year" panel: what you could still do before aging up.
   State: p.will = { heirId }, p.goal = { id, done }, p.legacyBonus,
          p.prisonYears, s.legacyTotal
   ============================================================ */

const LIFE_GOALS = [
  { id: 'rich', label: 'Get rich', desc: 'Reach a net worth of $1,000,000.', check: s => netWorth(s) >= 1000000 },
  { id: 'family', label: 'Raise a big family', desc: 'Have 3 children.', check: s => s.people.filter(n => n.role === 'child').length >= 3 },
  { id: 'scholar', label: 'Be a scholar', desc: 'Earn a college degree and reach 80 Smarts.', check: s => s.person.education.level === 'college' && s.person.stats.smarts >= 80 },
  { id: 'boss', label: 'Reach the top', desc: 'Reach the highest level of any career.', check: s => { const j = s.person.job; return !!j && j.level >= CAREERS_BY_ID[j.careerId].ladder.length - 1; } },
  { id: 'beloved', label: 'Be loved', desc: 'Reach 85 Karma with 4 people close to you (80+).', check: s => s.person.stats.karma >= 85 && s.people.filter(n => n.alive && n.closeness >= 80).length >= 4 },
  { id: 'homeowner', label: 'Property owner', desc: 'Own 2 homes at once.', check: s => (s.person.homes || []).length >= 2 },
  { id: 'kingpin', label: 'Run the city', desc: 'Take over every district in your criminal career.', check: s => !!s.person.crime.victoryLogged }
];
const LIFE_GOALS_BY_ID = Object.fromEntries(LIFE_GOALS.map(g => [g.id, g]));

/* ---------------- Legacy score ---------------- */

function legacyBreakdown(s) {
  const p = s.person;
  const rows = [];
  const add = (label, pts) => { if (pts) rows.push([label, Math.round(pts)]); };
  add('College degree', p.education.level === 'college' ? 60 : 0);
  add('Married', s.people.some(n => n.role === 'spouse') ? 40 : 0);
  add('Owned a home', (p.homes || []).length ? 30 : 0);
  add('Homes owned (50 each)', (p.homes || []).length * 50);
  add('Children (30 each)', s.people.filter(n => n.role === 'child').length * 30);
  add('Clean record', p.crime.record === 0 ? 50 : 0);
  add('Years lived', Math.min(p.age, 80));
  add('Net worth', clamp(netWorth(s) / 5000, 0, 400));
  add('Karma', Math.max(0, p.stats.karma - 50) * 2);
  if (p.hobbies) add('Hobbies mastered (level 5+)', Object.values(p.hobbies.levels).filter(l => l >= 5).length * 20);
  add('Life goal reached', p.goal && p.goal.done ? 100 : 0);
  add('Legacy actions', p.legacyBonus || 0);
  if (p.law) {
    const pen = { 1: 8, 2: 20, 3: 35 };
    add('Crimes on record', -p.law.offenses.reduce((t, o) => t + (pen[o.tier] || 8), 0));
  }
  add('Years in prison', -(p.prisonYears || 0) * 15);
  return rows;
}

function legacyScore(s) {
  return legacyBreakdown(s).reduce((t, r) => t + r[1], 0);
}

/* ---------------- Will and goals ---------------- */

function setWill(s, heirId) {
  const p = s.person;
  const child = s.people.find(n => n.id === heirId && n.alive && n.role === 'child');
  if (!child) return { ok: false, text: 'Choose one of your living children.' };
  p.will = { heirId };
  const text = `You updated your will. ${child.first} is your primary heir.`;
  log(s, text, 'family');
  return { ok: true, text };
}

function pickGoal(s, id) {
  const g = LIFE_GOALS_BY_ID[id];
  if (!g) return 'You decided to figure out your goals later.';
  s.person.goal = { id, done: false };
  return `Your life goal: ${g.label.toLowerCase()}. ${g.desc}`;
}

/* ---------------- Legacy actions (60+) ---------------- */

defineActionGroup('Legacy', { order: 85, cap: 1, desc: 'Leave something behind.' });

const LEGACY_ACTIVITIES = [
  { id: 'memoir', group: 'Legacy', label: 'Write your memoir', desc: 'Creative and legacy.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 25; adjust(s, { creative: 3, happiness: 3 }); return 'You wrote your life story. Your grandchildren will read it someday.'; } },
  { id: 'mentor', group: 'Legacy', label: 'Mentor someone young', desc: 'Karma and legacy.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 15; adjust(s, { karma: 5, happiness: 3 }); return 'You mentored a young person through a hard year.'; } },
  { id: 'family_history', group: 'Legacy', label: 'Record family history', desc: 'Legacy for the next generation.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 10; s.people.filter(n => n.alive && n.role === 'child').forEach(n => adjustCloseness(n, 4)); return 'You put together the family tree and its stories.'; } },
  { id: 'charity', group: 'Legacy', label: 'Large charitable donation', desc: 'Give away 10% of your cash.', minAge: 60, cond: s => s.person.money >= 1000,
    run: s => { const amt = Math.round(s.person.money * 0.1); s.person.money -= amt; s.person.legacyBonus = (s.person.legacyBonus || 0) + Math.min(100, Math.round(amt / 2000) + 10); adjust(s, { karma: 10, happiness: 5 }); return `You donated ${fmtMoney(amt)} to charity.`; } }
];
for (const a of LEGACY_ACTIVITIES) ACTIVITIES.push(a);

/* ---------------- Events ---------------- */

const LEGACY_EVENTS = [
  {
    id: 'pick_goal', milestone: true,
    title: 'What do you want from life?',
    text: 'You are 16, and people keep asking what you want to do with your life. What is your big dream?',
    choices: LIFE_GOALS.map(g => ({ label: `${g.label}: ${g.desc}`, effect: s => pickGoal(s, g.id) }))
      .concat([{ label: 'Decide later', effect: s => pickGoal(s, null) }])
  }
];
for (const ev of LEGACY_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}

/* ---------------- Yearly upkeep and heirs ---------------- */

registerSystem({
  id: 'legacy',
  order: 90,
  init(s) {
    s.legacyTotal = 0;
    s.person.will = null;
    s.person.goal = null;
    s.person.legacyBonus = 0;
    s.person.prisonYears = 0;
  },
  migrate(s) {
    if (s.legacyTotal === undefined) s.legacyTotal = 0;
    const p = s.person;
    if (p.will === undefined) p.will = null;
    if (p.goal === undefined) p.goal = null;
    if (p.legacyBonus === undefined) p.legacyBonus = 0;
    if (p.prisonYears === undefined) p.prisonYears = 0;
  },
  year(s) {
    const p = s.person;
    if (p.prison) p.prisonYears = (p.prisonYears || 0) + 1;
    if (p.age === 16 && !p.goal && !s.eventQueue.includes('pick_goal')) s.eventQueue.push('pick_goal');
    if (p.goal && !p.goal.done) {
      const g = LIFE_GOALS_BY_ID[p.goal.id];
      if (g && g.check(s)) {
        p.goal.done = true;
        adjust(s, { happiness: 20 });
        log(s, `You achieved your life goal: ${g.label.toLowerCase()}!`, 'milestone');
      }
    }
  },
  heir(oldS, ns) {
    const op = oldS.person;
    const score = legacyScore(oldS);
    const last = oldS.lineage[oldS.lineage.length - 1];
    if (last) last.legacy = score;
    ns.legacyTotal = (oldS.legacyTotal || 0) + score;
    ns.person.will = null;
    ns.person.legacyBonus = 0;
    ns.person.prisonYears = 0;
    // An unfinished dream passes down.
    ns.person.goal = op.goal && !op.goal.done ? { id: op.goal.id, done: false } : null;
    if (ns.person.goal) log(ns, `You carry on ${op.first}'s unfinished dream: ${LIFE_GOALS_BY_ID[ns.person.goal.id].label.toLowerCase()}.`, 'milestone');
    // The will: the primary heir gets 60% (all of it if an only child).
    const heirs = heirsOf(oldS);
    if (op.will && heirs.length > 1 && heirs.some(h => h.id === op.will.heirId)) {
      const estate = Math.max(0, op.money - op.debt) * 0.8;
      const even = Math.round(estate / heirs.length);
      const isPrimary = ns.person.childId === op.will.heirId;
      const share = isPrimary ? Math.round(estate * 0.6) : Math.round(estate * 0.4 / (heirs.length - 1));
      ns.person.money += share - even;
      log(ns, isPrimary ? `${op.first}'s will named you primary heir.` : `${op.first}'s will named a sibling as primary heir.`, 'money');
    }
  }
});

/* ---------------- UI pieces (called from ui.js) ---------------- */

// Life tab: what you could still do this year.
function renderThisYear() {
  const p = G.person;
  if (!p.alive || p.age < 5) return '';
  const tips = [];
  const groups = {};
  for (const a of availableActivities(G)) groups[a.group] = true;
  const open = Object.keys(groups).filter(g => groupCap(g) > 0 && !groupFull(G, g));
  if (open.length) tips.push(`Actions left: ${open.slice(0, 4).join(', ')}${open.length > 4 ? '...' : ''}`);
  if (p.age >= 18 && !p.job && !p.retired && !p.prison && !p.education.enrolled) tips.push('You have no job. Check the Work tab.');
  if (p.debt > 20000) tips.push(`Your debt is ${fmtMoney(p.debt)}. Paying it down saves interest.`);
  const lover = partnerOf(G);
  if (lover && lover.closeness < 40) tips.push(`Things with ${esc(lover.first)} are rocky. Try a date or a talk.`);
  if (p.law && p.law.heat > 60) tips.push('Your heat is high. Lie low before the police come for you.');
  if (p.hobbies && p.age >= 8 && p.hobbies.active.length < hobbySlots(G) && !p.prison) tips.push('You have a free hobby slot (Lifestyle tab).');
  if (p.medical && p.medical.conditions.some(c => c.known && !c.treated)) tips.push('You have an untreated health condition (Lifestyle tab).');
  if (p.goal && !p.goal.done) tips.push(`Life goal: ${LIFE_GOALS_BY_ID[p.goal.id].desc}`);
  if (p.age >= 60 && !p.will && heirsOf(G).length > 1) tips.push('You have no will yet (More tab).');
  if (!tips.length) return '';
  return `<div class="card this-year"><h2>This year</h2>${tips.map(t => `<div class="tip">${t}</div>`).join('')}</div>`;
}

// More tab: goal, will, dynasty.
function renderLegacyCard() {
  const p = G.person;
  const g = p.goal ? LIFE_GOALS_BY_ID[p.goal.id] : null;
  const goalHtml = g
    ? `<div class="kv"><span class="muted">Life goal</span><span>${g.label}${p.goal.done ? ' (done)' : ''}</span></div><div class="muted small">${g.desc}</div>`
    : p.age >= 16
      ? `<div class="muted small">No life goal yet.</div><div class="chip-row">${LIFE_GOALS.map(x => `<button class="chip" onclick="uiPickGoal('${x.id}')">${x.label}</button>`).join('')}</div>`
      : '<div class="muted small">You choose a life goal at 16.</div>';
  const kids = heirsOf(G);
  const willHtml = kids.length
    ? `<div class="muted small">Your primary heir gets 60% of your estate if you continue as them.</div><div class="chip-row">${kids.map(k => `<button class="chip ${p.will && p.will.heirId === k.id ? 'chip-on' : ''}" onclick="uiSetWill('${k.id}')">${esc(k.first)}</button>`).join('')}</div>`
    : '<div class="muted small">You need children to write a will.</div>';
  return `
    <div class="card">
      <h2>Legacy</h2>
      <div class="kv"><span class="muted">Legacy score so far</span><span>${legacyScore(G)}</span></div>
      <div class="kv"><span class="muted">Dynasty total</span><span>${G.legacyTotal || 0}</span></div>
      ${goalHtml}
    </div>
    <div class="card"><h2>Will</h2>${willHtml}</div>
  `;
}

// Death screen: how this life scored.
function renderLegacySummary() {
  const rows = legacyBreakdown(G).map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span class="${v < 0 ? 'debt' : ''}">${v > 0 ? '+' : ''}${v}</span></div>`).join('');
  return `<div class="card"><h2>Legacy score: ${legacyScore(G)}</h2>${rows}
    <div class="muted small">Dynasty total after this life: ${(G.legacyTotal || 0) + legacyScore(G)}</div></div>`;
}
````

### Step 7.2 of 8: Edit `index.html` (FIND starts at line 22)

Open `index.html`, go to line 22, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <script src="js/lifestyle.js"></script>
  <script src="js/love.js"></script>
  <script src="js/money.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

REPLACE WITH:

````html
  <script src="js/lifestyle.js"></script>
  <script src="js/love.js"></script>
  <script src="js/money.js"></script>
  <script src="js/legacy.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

### Step 7.3 of 8: Edit `js/sim.js` (FIND starts at line 467)

Open `js/sim.js`, go to line 467, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js

  log(ns, `You are ${child.first} ${child.last}, child of ${old.first}. Generation ${ns.generation} begins at age ${child.age}.`, 'milestone');
  if (share > 0) log(ns, `You inherited ${fmtMoney(share)} from ${old.first}'s estate.`, 'money');
  runHook('heir', s, ns);
  refreshJobBoard(ns);
  return ns;
````

REPLACE WITH:

````js

  log(ns, `You are ${child.first} ${child.last}, child of ${old.first}. Generation ${ns.generation} begins at age ${child.age}.`, 'milestone');
  if (share > 0) log(ns, `You inherited ${fmtMoney(share)} from ${old.first}'s estate.`, 'money');
  ns.person.childId = child.id; // which child you continue as (used by the will)
  runHook('heir', s, ns);
  refreshJobBoard(ns);
  return ns;
````

### Step 7.4 of 8: Edit `js/ui.js` (FIND starts at line 210)

Open `js/ui.js`, go to line 210, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
      <button class="btn-primary age-btn" onclick="uiAgeUp()">Age Up <span class="small">(${p.age} &rarr; ${p.age + 1})</span></button>
      <div class="muted small center">Do your activities first, then age up to see what the next year brings.</div>
    </div>
    <div class="card">${lines}</div>
    <div class="card">
      <h2>Your Story</h2>
````

REPLACE WITH:

````js
      <button class="btn-primary age-btn" onclick="uiAgeUp()">Age Up <span class="small">(${p.age} &rarr; ${p.age + 1})</span></button>
      <div class="muted small center">Do your activities first, then age up to see what the next year brings.</div>
    </div>
    ${typeof renderThisYear === 'function' ? renderThisYear() : ''}
    <div class="card">${lines}</div>
    <div class="card">
      <h2>Your Story</h2>
````

### Step 7.5 of 8: Edit `js/ui.js` (FIND starts at line 401)

Open `js/ui.js`, go to line 401, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    <div class="muted small">${l.born}&ndash;${l.died} &middot; died at ${l.age} (${l.cause}) &middot; ${l.job} &middot; net worth ${fmtMoney(l.netWorth)}</div></div></div>
  `).join('') : '<div class="muted">You are the first of your line.</div>';
  return `
    <div class="card"><h2>Family Line</h2>${lineage}</div>
    <div class="card">
      <h2>Game</h2>
````

REPLACE WITH:

````js
    <div class="muted small">${l.born}&ndash;${l.died} &middot; died at ${l.age} (${l.cause}) &middot; ${l.job} &middot; net worth ${fmtMoney(l.netWorth)}</div></div></div>
  `).join('') : '<div class="muted">You are the first of your line.</div>';
  return `
    ${typeof renderLegacyCard === 'function' ? renderLegacyCard() : ''}
    <div class="card"><h2>Family Line</h2>${lineage}</div>
    <div class="card">
      <h2>Game</h2>
````

### Step 7.6 of 8: Edit `js/ui.js` (FIND starts at line 464)

Open `js/ui.js`, go to line 464, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
        <p class="epitaph">${epitaph(p)}</p>
        ${rows}
      </div>
      <div class="card">${heirButtons}</div>
      <div class="card">
        <div class="row wrap"><button onclick="uiNewLife(true)">Start a new life</button><button onclick="uiToggleLog()">${LOG_EXPANDED ? 'Hide' : 'Read'} your story</button></div>
````

REPLACE WITH:

````js
        <p class="epitaph">${epitaph(p)}</p>
        ${rows}
      </div>
      ${typeof renderLegacySummary === 'function' ? renderLegacySummary() : ''}
      <div class="card">${heirButtons}</div>
      <div class="card">
        <div class="row wrap"><button onclick="uiNewLife(true)">Start a new life</button><button onclick="uiToggleLog()">${LOG_EXPANDED ? 'Hide' : 'Read'} your story</button></div>
````

### Step 7.7 of 8: Edit `js/main.js` (FIND starts at line 97)

Open `js/main.js`, go to line 97, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function uiMoveInto(id) { commit(moveInto(G, id)); }
function uiToggleRent(id) { commit(toggleRent(G, id)); }
function uiSellHome(id) { if (confirm('Sell this home?')) commit(sellHome(G, id)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

REPLACE WITH:

````js
function uiMoveInto(id) { commit(moveInto(G, id)); }
function uiToggleRent(id) { commit(toggleRent(G, id)); }
function uiSellHome(id) { if (confirm('Sell this home?')) commit(sellHome(G, id)); }
function uiSetWill(id) { commit(setWill(G, id)); }
function uiPickGoal(id) { commit({ text: pickGoal(G, id) }); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

### Step 7.8 of 8: Edit `css/style.css` (FIND starts at line 191)

Open `css/style.css`, go to line 191, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````css
.group-head { margin-top: 0; margin-bottom: 8px; }
.chip-on { background: var(--accent); border-color: var(--accent); color: #fff; }
.log-filters { margin-bottom: 8px; }
````

REPLACE WITH:

````css
.group-head { margin-top: 0; margin-bottom: 8px; }
.chip-on { background: var(--accent); border-color: var(--accent); color: #fff; }
.log-filters { margin-bottom: 8px; }

/* ---------- This year panel ---------- */
.this-year { border-color: var(--accent); }
.this-year .tip { padding: 5px 0 5px 10px; border-left: 2px solid var(--accent); margin: 4px 0; font-size: 0.9rem; }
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
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p7.js
   ```

4. Phase 7 checks (run by the smoke test through `checks/p7.js`):
   - At 16 the "What do you want from life?" event appears. Picking the family goal and having 3 children completes it.
   - At 60 the memoir works and the Legacy category allows one action a year.
   - The death screen shows the Legacy Score. Continuing as the primary heir gives 60% of 80% of the estate.
   - The dynasty total grows by the life's score. The More tab shows the Legacy card, and the Life tab shows the This year panel.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 7: will, legacy score, life goals and This Year panel"
```
