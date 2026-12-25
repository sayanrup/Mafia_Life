# Phase 5: Love and memory: partner traits, trust, passion, dates, grudges, affairs, family time

**Goal.** Make relationships feel alive. Partners have personalities, relationships go through stages, and people remember how you treat them.

**What this phase builds**

- `js/love.js`, which contains:
  - **Partner details.** Partners and spouses get a personality trait (Nurturing, Loyal, Jealous and 7 more), a Trust meter and a Passion meter.
  - **Love decay by stage:** honeymoon -1, settling -2, the danger zone (years 4-7) -3, long-term -2, plus trait and meter effects.
  - **New partner actions:** coffee date, dinner date, weekend away, romantic gesture, talk it out, couples therapy.
  - **Affairs.** Low love can bring temptation, and an affair is found out 30% of the time each year.
  - **Grudges and favors.** Arguing creates a grudge until you apologize, with a "Still angry" event. People who love you offer money when you're broke.
  - **Family time and friends night** buttons on the People tab.
- `js/actions.js`: two small registries (`PERSON_ACTION_HOOKS`, `PERSON_ACTION_HANDLERS`) so other files can add person actions, and arguments now create grudges.
- `js/ui.js`: person cards show trait, Trust and Passion; the People tab shows the group-time buttons.

**Files touched:** `js/love.js` (new), `index.html`, `js/actions.js`, `js/ui.js`, `js/main.js`.

**Requires:** Phases 1-4 finished and committed.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 5.1 of 9: Create `js/love.js` (new file, 255 lines)

Use the **Write** tool to create `js/love.js` with exactly this content (everything between the fences, nothing else):

````js
/* ============================================================
   SECOND CHANCE - love and the people who remember you
   - Partners and spouses get a personality trait, Trust and
     Passion. Love (closeness) decays by relationship stage:
     honeymoon, settling, the danger zone (years 4-7), long-term.
   - Date types, romantic gestures, talking it out, couples therapy.
   - Affairs: low love tempts you; secrets get found out.
   - Grudges: people remember arguments until you apologize.
   - Favors: people who love you help when you're broke.
   - Family time and friends night: time with everyone at once.
   ============================================================ */

const PARTNER_TRAITS = [
  { id: 'nurturing', label: 'Nurturing', love: 2 },
  { id: 'loyal', label: 'Loyal', love: 2 },
  { id: 'funny', label: 'Funny', love: 1 },
  { id: 'adventurous', label: 'Adventurous', love: 0 },
  { id: 'intellectual', label: 'Intellectual', love: 0 },
  { id: 'creative', label: 'Creative', love: 0 },
  { id: 'ambitious', label: 'Ambitious', love: -1 },
  { id: 'reserved', label: 'Reserved', love: -1 },
  { id: 'independent', label: 'Independent', love: -1 },
  { id: 'jealous', label: 'Jealous', love: -2 }
];
const PARTNER_TRAITS_BY_ID = Object.fromEntries(PARTNER_TRAITS.map(t => [t.id, t]));

const DATE_TYPES = [
  { id: 'date_coffee', label: 'Coffee date', cost: 30, base: 0.55, love: [3, 6], passion: 3 },
  { id: 'date_dinner', label: 'Dinner date', cost: 200, base: 0.65, love: [5, 9], passion: 6 },
  { id: 'date_weekend', label: 'Weekend away', cost: 3000, base: 0.85, love: [10, 15], passion: 12 }
];

function isLover(n) {
  return n.alive && (n.role === 'partner' || n.role === 'spouse');
}

// Partners met before this phase (or created by events) get their love fields here.
function ensureLove(n) {
  if (!n.trait) n.trait = pick(PARTNER_TRAITS).id;
  if (n.trust === undefined) n.trust = rand(55, 75);
  if (n.passion === undefined) n.passion = rand(60, 85);
}

function loveStage(n) {
  if (n.together <= 1) return { label: 'Honeymoon', decay: -1 };
  if (n.together <= 3) return { label: 'Settling in', decay: -2 };
  if (n.together <= 7) return { label: 'The danger zone', decay: -3 };
  return { label: 'Long-term', decay: -2 };
}

function loveTier(v) {
  if (v >= 80) return 'Thriving';
  if (v >= 55) return 'Stable';
  if (v >= 35) return 'Strained';
  if (v >= 15) return 'Troubled';
  return 'Crisis';
}

/* ---------------- Extra person actions ---------------- */

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.prison) return;
  if (isLover(n)) {
    ensureLove(n);
    for (const d of DATE_TYPES) acts.push({ id: d.id, label: `${d.label} (${fmtMoney(d.cost)})` });
    acts.push({ id: 'romance', label: 'Romantic gesture ($100)' });
    acts.push({ id: 'talk', label: 'Talk it out' });
    if (n.closeness < 55) acts.push({ id: 'therapy', label: 'Couples therapy ($1,500)' });
  }
  if ((n.grudge || 0) > 0) acts.push({ id: 'apologize', label: 'Apologize' });
});

for (const d of DATE_TYPES) {
  PERSON_ACTION_HANDLERS[d.id] = (s, n) => {
    const p = s.person;
    if (p.money < d.cost) return { ok: false, text: `A ${d.label.toLowerCase()} costs ${fmtMoney(d.cost)}.` };
    p.money -= d.cost;
    ensureLove(n);
    const odds = clamp(d.base + (p.stats.looks - 50) / 300 + (p.stats.happiness - 50) / 300, 0.2, 0.95);
    if (chance(odds)) {
      adjustCloseness(n, rand(d.love[0], d.love[1]));
      n.passion = clamp(n.passion + d.passion, 0, 100);
      adjust(s, { happiness: 4, stress: -3 });
      return `Your ${d.label.toLowerCase()} with ${n.first} was wonderful.`;
    }
    adjustCloseness(n, -3);
    return `Your ${d.label.toLowerCase()} with ${n.first} fell flat. You barely talked.`;
  };
}

PERSON_ACTION_HANDLERS.romance = (s, n) => {
  const p = s.person;
  if (p.money < 100) return { ok: false, text: 'A romantic gesture costs $100.' };
  p.money -= 100;
  ensureLove(n);
  n.passion = clamp(n.passion + 8, 0, 100);
  adjustCloseness(n, rand(2, 5));
  return `You surprised ${n.first} with ${pick(['flowers', 'a candlelit dinner', 'a handwritten letter', 'breakfast in bed', 'a night of stargazing'])}.`;
};

PERSON_ACTION_HANDLERS.talk = (s, n) => {
  ensureLove(n);
  n.trust = clamp(n.trust + 8, 0, 100);
  n.grudge = 0;
  adjustCloseness(n, 2);
  return `You and ${n.first} had a long, honest talk. It cleared the air.`;
};

PERSON_ACTION_HANDLERS.therapy = (s, n) => {
  const p = s.person;
  if (p.money < 1500) return { ok: false, text: 'Couples therapy costs $1,500.' };
  p.money -= 1500;
  ensureLove(n);
  adjustCloseness(n, rand(8, 14));
  n.trust = clamp(n.trust + 10, 0, 100);
  return `Couples therapy helped you and ${n.first} understand each other again.`;
};

PERSON_ACTION_HANDLERS.apologize = (s, n) => {
  n.grudge = 0;
  adjustCloseness(n, rand(5, 10));
  adjust(s, { karma: 1 });
  return `You apologized to ${n.first}. They forgave you.`;
};

/* ---------------- Time with everyone ---------------- */

const EVERYONE_GROUPS = {
  family: { label: 'Family time', roles: ['mother', 'father', 'sibling', 'child', 'spouse', 'partner'] },
  friends: { label: 'Friends night', roles: ['friend'] }
};

function timeWithEveryone(s, group) {
  const g = EVERYONE_GROUPS[group];
  if (!g) return { ok: false, text: 'Unknown group.' };
  if (s.person.prison) return { ok: false, text: "You can't do that from prison." };
  const key = 'everyone_' + group;
  if (usedThisYear(s, key)) return { ok: false, text: `You already had ${g.label.toLowerCase()} this year.` };
  const people = s.people.filter(n => n.alive && g.roles.includes(n.role));
  if (!people.length) return { ok: false, text: group === 'friends' ? 'You have no friends to invite yet.' : 'There is no family around.' };
  markUsed(s, key);
  people.forEach(n => adjustCloseness(n, rand(3, 6)));
  adjust(s, { happiness: 4, stress: -3 });
  const text = group === 'friends'
    ? `You got all your friends together for a night out (${people.length} people).`
    : `You had a big family get-together (${people.length} people).`;
  log(s, text, 'social');
  return { ok: true, text };
}

function renderPeopleTools() {
  if (G.person.age < 6) return '';
  const btn = id => usedThisYear(G, 'everyone_' + id)
    ? `<span class="muted small done">${EVERYONE_GROUPS[id].label}: done</span>`
    : `<button onclick="uiEveryone('${id}')">${EVERYONE_GROUPS[id].label}</button>`;
  return `<div class="card"><div class="row wrap">${btn('family')}${btn('friends')}</div>
    <div class="muted small">Spend time with everyone at once. People drift apart unless you keep in touch.</div></div>`;
}

function personCardExtra(n) {
  if (!n.alive) return '';
  let html = '';
  if (isLover(n)) {
    ensureLove(n);
    const t = PARTNER_TRAITS_BY_ID[n.trait];
    html += `<div class="muted small">${t ? t.label : ''} &middot; ${loveTier(n.closeness)} &middot; ${loveStage(n).label}</div>`;
    html += statBar('Trust', n.trust) + statBar('Passion', n.passion);
  }
  if ((n.grudge || 0) > 0) html += `<div class="warn small">Holding a grudge</div>`;
  return html;
}

/* ---------------- Events ---------------- */

const LOVE_EVENTS = [
  {
    id: 'affair_temptation', milestone: true,
    title: 'Temptation',
    text: s => { const n = partnerOf(s); return `Things with ${n ? n.first : 'your partner'} have been cold. Someone at a party makes it very clear they're interested in you.`; },
    choices: [
      { label: 'Have an affair', effect: s => { s.person.flags.affair = true; adjust(s, { happiness: 5, karma: -6, stress: 4 }); return 'You started an affair. It feels exciting, and dangerous.'; } },
      { label: 'Stay faithful', effect: s => { const n = partnerOf(s); if (n) adjustCloseness(n, 3); adjust(s, { karma: 3 }); return 'You walked away. Your relationship is worth fighting for.'; } }
    ]
  },
  {
    id: 'grudge', minAge: 8, maxAge: 99, weight: 2, cooldown: 3,
    cond: s => s.people.some(n => n.alive && (n.grudge || 0) >= 2),
    setup: s => { const n = s.people.filter(x => x.alive && (x.grudge || 0) >= 2).sort((a, b) => b.grudge - a.grudge)[0]; return { id: n.id, name: n.first, role: roleLabel(n).toLowerCase() }; },
    title: 'Still angry',
    text: (s, c) => `Your ${c.role}, ${c.name}, hasn't forgiven you for your last few fights. Things are tense whenever you're in the same room.`,
    choices: [
      { label: 'Apologize', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) { n.grudge = 0; adjustCloseness(n, 10); } return `You apologized to ${c.name}. They were relieved.`; } },
      { label: 'Let them stew', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, -10); adjust(s, { stress: 3 }); return `You let ${c.name} stew. The silence is getting louder.`; } }
    ]
  },
  {
    id: 'favor', minAge: 18, maxAge: 99, cooldown: 6,
    cond: s => s.person.money < 2000 && s.people.some(n => n.alive && n.closeness >= 85 && n.role !== 'child'),
    setup: s => { const n = pick(s.people.filter(x => x.alive && x.closeness >= 85 && x.role !== 'child')); return { id: n.id, name: n.first, amount: rand(5, 30) * 100 }; },
    title: 'A helping hand',
    text: (s, c) => `${c.name} noticed you're struggling and offers you ${fmtMoney(c.amount)}, no strings attached.`,
    choices: [
      { label: 'Accept gratefully', effect: (s, c) => { adjust(s, { money: c.amount, happiness: 4 }); const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, -2); return `You accepted ${fmtMoney(c.amount)} from ${c.name}.`; } },
      { label: 'Politely decline', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, 3); return `You thanked ${c.name} but said you'd manage.`; } }
    ]
  }
];
for (const ev of LOVE_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}

/* ---------------- Yearly upkeep ---------------- */

registerSystem({
  id: 'love',
  order: 40,
  migrate(s) {
    for (const n of s.people) if (isLover(n)) ensureLove(n);
  },
  year(s) {
    const p = s.person;
    for (const n of s.people) {
      if (!n.alive) continue;
      // People slowly let go of old fights.
      if ((n.grudge || 0) > 0 && chance(0.4)) n.grudge--;
      if (!isLover(n)) continue;
      ensureLove(n);
      // yearPeople already applied -3 (partner) or -2 (spouse); correct it to the stage's decay.
      const core = n.role === 'partner' ? -3 : -2;
      let delta = loveStage(n).decay - core;
      delta += (PARTNER_TRAITS_BY_ID[n.trait] || { love: 0 }).love;
      if (n.trust < 30) delta -= 2;
      if (n.passion < 20) delta -= 1;
      if (n.passion >= 70) delta += 1;
      if (p.stats.stress > 70) delta -= 3;
      adjustCloseness(n, delta);
      n.passion = clamp(n.passion - 2 - (n.together >= 3 ? 1 : 0), 0, 100);
      if (n.trust < 60) n.trust = clamp(n.trust + 1, 0, 100);
    }
    const lover = partnerOf(s);
    if (!lover) { p.flags.affair = false; return; }
    // A secret affair gets found out sooner or later.
    if (p.flags.affair && chance(0.3)) {
      p.flags.affair = false;
      lover.trust = 5;
      adjustCloseness(lover, -30);
      adjust(s, { happiness: -10, stress: 10 });
      log(s, `${lover.first} found out about your affair.`, 'love');
    } else if (!p.flags.affair && !p.prison) {
      const odds = lover.closeness < 15 ? 0.1 : lover.closeness < 35 ? 0.07 : lover.closeness < 55 ? 0.04 : 0;
      if (odds && chance(odds) && !s.eventQueue.includes('affair_temptation')) s.eventQueue.push('affair_temptation');
    }
  }
});
````

### Step 5.2 of 9: Edit `index.html` (FIND starts at line 20)

Open `index.html`, go to line 20, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <script src="js/crime.js"></script>
  <script src="js/law.js"></script>
  <script src="js/lifestyle.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

REPLACE WITH:

````html
  <script src="js/crime.js"></script>
  <script src="js/law.js"></script>
  <script src="js/lifestyle.js"></script>
  <script src="js/love.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
</body>
````

### Step 5.3 of 9: Edit `js/actions.js` (FIND starts at line 107)

Open `js/actions.js`, go to line 107, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js

/* ---------------- People ---------------- */

function personActions(s, n) {
  const p = s.person;
  const acts = [];
````

REPLACE WITH:

````js

/* ---------------- People ---------------- */

// Other files can add person actions:
//   PERSON_ACTION_HOOKS.push((s, n, acts) => acts.push({ id, label }))
//   PERSON_ACTION_HANDLERS[id] = (s, n) => 'result text' or { ok: false, text }
const PERSON_ACTION_HOOKS = [];
const PERSON_ACTION_HANDLERS = {};

function personActions(s, n) {
  const p = s.person;
  const acts = [];
````

### Step 5.4 of 9: Edit `js/actions.js` (FIND starts at line 129)

Open `js/actions.js`, go to line 129, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
  if ((n.role === 'spouse' || n.role === 'partner') && p.age >= 18 && p.age <= 48) acts.push({ id: 'baby', label: 'Try for a baby' });
  if (n.role === 'spouse') acts.push({ id: 'divorce', label: 'Divorce' });
  if (n.role === 'ex' && !partnerOf(s)) acts.push({ id: 'reconcile', label: 'Get back together' });
  return acts;
}

````

REPLACE WITH:

````js
  if ((n.role === 'spouse' || n.role === 'partner') && p.age >= 18 && p.age <= 48) acts.push({ id: 'baby', label: 'Try for a baby' });
  if (n.role === 'spouse') acts.push({ id: 'divorce', label: 'Divorce' });
  if (n.role === 'ex' && !partnerOf(s)) acts.push({ id: 'reconcile', label: 'Get back together' });
  for (const hook of PERSON_ACTION_HOOKS) hook(s, n, acts);
  return acts;
}

````

### Step 5.5 of 9: Edit `js/actions.js` (FIND starts at line 175)

Open `js/actions.js`, go to line 175, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    case 'argue':
      adjustCloseness(n, -rand(8, 15));
      adjust(s, { stress: 3 });
      text = `You got into a heated argument with ${n.first}.`;
      break;
    case 'propose':
````

REPLACE WITH:

````js
    case 'argue':
      adjustCloseness(n, -rand(8, 15));
      adjust(s, { stress: 3 });
      n.grudge = (n.grudge || 0) + 1;
      text = `You got into a heated argument with ${n.first}.`;
      break;
    case 'propose':
````

### Step 5.6 of 9: Edit `js/actions.js` (FIND starts at line 222)

Open `js/actions.js`, go to line 222, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
        text = `${n.first} wasn't interested in getting back together.`;
      }
      break;
    default:
      return { ok: false, text: 'Unknown action.' };
  }
  markUsed(s, key);
  log(s, text, 'social');
````

REPLACE WITH:

````js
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
````

### Step 5.7 of 9: Edit `js/ui.js` (FIND starts at line 312)

Open `js/ui.js`, go to line 312, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
          <div class="muted small">${roleLabel(n)} &middot; ${n.alive ? `Age ${n.age}` : 'Deceased'}${n.job ? ` &middot; ${n.job}` : ''}</div></div>
      </div>
      ${n.alive ? statBar('Relationship', n.closeness) : ''}
      ${acts.length ? `<div class="chip-row">${acts.map(a => {
        const used = usedThisYear(G, `p_${n.id}_${a.id}`);
        return `<button class="chip" ${used ? 'disabled' : ''} onclick="uiPerson('${n.id}','${a.id}')">${a.label}</button>`;
````

REPLACE WITH:

````js
          <div class="muted small">${roleLabel(n)} &middot; ${n.alive ? `Age ${n.age}` : 'Deceased'}${n.job ? ` &middot; ${n.job}` : ''}</div></div>
      </div>
      ${n.alive ? statBar('Relationship', n.closeness) : ''}
      ${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}
      ${acts.length ? `<div class="chip-row">${acts.map(a => {
        const used = usedThisYear(G, `p_${n.id}_${a.id}`);
        return `<button class="chip" ${used ? 'disabled' : ''} onclick="uiPerson('${n.id}','${a.id}')">${a.label}</button>`;
````

### Step 5.8 of 9: Edit `js/ui.js` (FIND starts at line 327)

Open `js/ui.js`, go to line 327, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    if (!list.length) return '';
    return `<div class="card"><h2>${g.label}</h2>${list.map(renderPersonCard).join('')}</div>`;
  }).join('');
  return groups || '<div class="card muted">Nobody in your life yet. Try making a friend in Activities.</div>';
}

/* ---------------- Career tab ---------------- */
````

REPLACE WITH:

````js
    if (!list.length) return '';
    return `<div class="card"><h2>${g.label}</h2>${list.map(renderPersonCard).join('')}</div>`;
  }).join('');
  const tools = typeof renderPeopleTools === 'function' ? renderPeopleTools() : '';
  return tools + (groups || '<div class="card muted">Nobody in your life yet. Try making a friend in Actions.</div>');
}

/* ---------------- Career tab ---------------- */
````

### Step 5.9 of 9: Edit `js/main.js` (FIND starts at line 89)

Open `js/main.js`, go to line 89, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
function uiCheckup() { commit(fullCheckup(G)); }
function uiTreat(id) { commit(treatCondition(G, id)); }
function uiInsurance(tier) { commit(setInsurance(G, tier)); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }
````

REPLACE WITH:

````js
function uiCheckup() { commit(fullCheckup(G)); }
function uiTreat(id) { commit(treatCondition(G, id)); }
function uiInsurance(tier) { commit(setInsurance(G, tier)); }
function uiEveryone(group) { commit(timeWithEveryone(G, group)); }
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
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p5.js
   ```

4. Phase 5 checks (run by the smoke test through `checks/p5.js`):
   - A spouse has the date, romance and talk actions, and a trait, Trust and Passion.
   - A dinner date works once per year.
   - Arguing creates a grudge and an Apologize action.
   - A honeymoon spouse with a neutral trait loses exactly 1 love per year.
   - An affair is eventually discovered. Family time works once per year.
   - The People tab shows the Trust bar.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 5: partner traits, dates, grudges and affairs"
```
