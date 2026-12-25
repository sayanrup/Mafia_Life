# Build phase 8: tax, living costs, legacy and balance

All the systems meet here. Careful people were getting rich too easily, because nobody was paying for food.

**Model:** Haiku, low effort. **Steps:** 8. **Files changed:** `js/data.js`, `js/legacy.js`, `js/money.js`, `js/sim.js`, `js/work.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- Income tax in bands and living costs that follow what you earn
- Reminders for a finished book, an empty till, a board that is waiting
- Three new life goals and a legacy score that counts careers, businesses and hits

## How it is put together

- `takeHome` and `livingCost` in `js/data.js` are the only places that know the rates.

## Step 8.1: Edit `js/data.js`, line 118

FIND (starts at line 118):

~~~~js
const TAKE_HOME_RATE = 0.75;
~~~~

REPLACE WITH:

~~~~js
// Income tax: nothing on the first $12,000, then more on each slice.
const TAX_BANDS = [[12000, 0], [50000, 0.2], [150000, 0.32], [Infinity, 0.43]];
function takeHome(gross) {
  let tax = 0;
  let from = 0;
  for (const [to, rate] of TAX_BANDS) {
    if (gross <= from) break;
    tax += (Math.min(gross, to) - from) * rate;
    from = to;
  }
  return Math.round(gross - tax);
}
// Food, bills, transport, clothes. People spend more when they earn more.
function livingCost(s) {
  const p = s.person;
  if (p.age < 18 || p.prison) return 0;
  const income = p.job ? takeHome(jobSalary(p.job)) : p.retired ? p.pension : 0;
  const base = p.housing === 'parents' ? 3500 : 9500;
  const shared = partnerOf(s) && p.housing !== 'parents' ? 0.85 : 1;
  return Math.round((base + Math.max(0, income - 15000) * 0.42) * shared);
}
~~~~

## Step 8.2: Edit `js/legacy.js`, line 23

FIND (starts at line 23):

~~~~js
  { id: 'homeowner', label: 'Property owner', desc: 'Own 2 homes at once.', check: s => (s.person.homes || []).length >= 2 },
~~~~

REPLACE WITH:

~~~~js
  { id: 'homeowner', label: 'Property owner', desc: 'Own 2 homes at once.', check: s => (s.person.homes || []).length >= 2 },
  { id: 'founder', label: 'Build something', desc: 'Grow a business to level 5.', check: s => (s.person.biz || []).some(b => b.level >= 5) },
  { id: 'hit', label: 'Make a hit', desc: 'Have a hit in any hustle.', check: s => s.person.hustles.list.some(h => h.works.some(w => w.result === 'hit' || w.result === 'smash')) },
  { id: 'office', label: 'Hold office', desc: 'Win an election.', check: s => s.person.hustles.list.some(h => h.office >= 0) },
~~~~

## Step 8.3: Edit `js/legacy.js`, line 40

FIND (starts at line 40):

~~~~js
  add('Homes owned (50 each)', (p.homes || []).length * 50);
~~~~

REPLACE WITH:

~~~~js
  add('Property (50 each, up to 6)', Math.min(6, (p.homes || []).length) * 50);
  add('Postgraduate degree', (p.education.postgrad || []).length ? 40 : 0);
  add('Top of a career', p.topJob ? 80 : 0);
  add('Businesses (level x 15)', Math.min(200, (p.biz || []).reduce((t, b) => t + b.level * 15, 0)));
  add('Companies controlled', Math.min(200, controlled(s).length * 40));
  add('Hits (15) and sensations (60)', Math.min(300, p.hustles.list.reduce((t, h) => t + h.works.reduce((u, w) => u + (w.result === 'smash' ? 60 : w.result === 'hit' ? 15 : 0), 0) + Math.max(0, h.office + 1) * 30, 0)));
~~~~

## Step 8.4: Edit `js/legacy.js`, line 194

FIND (starts at line 194):

~~~~js
  if (p.age >= 60 && !p.will && heirsOf(G).length > 1) tips.push('You have no will yet (Settings).');
  if (!tips.length) return '';
  return `<div class="card this-year"><h2>This year</h2>${tips.map(t => `<div class="tip">${t}</div>`).join('')}</div>`;
~~~~

REPLACE WITH:

~~~~js
  if (p.age >= 13 && p.education.enrolled === 'high' && p.education.grades < 45) tips.push('Your grades are low. School has ways to fix that.');
  if (p.job && !p.job.partTime && p.job.progress >= 70) tips.push('You could ask for a promotion.');
  if (p.job && p.job.burnout > 65) tips.push('Work is burning you out. Take it easy for a year.');
  if (p.job && typeof specOf === 'function' && specOf(p.job) && !p.job.partTime && specMovesLeft(G) === SPEC_MOVES) tips.push('You have three moves to make in your career.');
  for (const h of p.hustles.list) if (!h.paused && h.work && h.work.progress >= 100) tips.push(`"${esc(h.work.name)}" is ready. Polish it, or let it go.`);
  for (const b of p.biz) if (b.cash < bizCosts(b) * 0.05) tips.push(`The till at ${esc(b.name)} is nearly empty.`);
  for (const h of p.homes) if (h.cond < 40 && h.kind !== 'land') tips.push(`Your ${h.name.toLowerCase()} is falling apart.`);
  for (const c of controlled(G)) if (c.question !== null && c.question !== undefined) tips.push(`The board of ${esc(c.name)} is waiting for you.`);
  if (p.age >= 60 && !p.will && heirsOf(G).length > 1) tips.push('You have no will yet (Settings).');
  if (!tips.length) return '';
  return `<div class="card this-year"><h2>This year</h2>${tips.slice(0, 7).map(t => `<div class="tip">${t}</div>`).join('')}</div>`;
~~~~

## Step 8.5: Edit `js/money.js`, line 116

FIND (starts at line 116):

~~~~js
  if (p.job) rows.push(['Salary after tax', Math.round(jobSalary(p.job) * TAKE_HOME_RATE * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100))]);
~~~~

REPLACE WITH:

~~~~js
  if (p.job) rows.push(['Salary after tax', takeHome(jobSalary(p.job) * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100))]);
  if (livingCost(s)) rows.push(['Food, bills and living', -livingCost(s)]);
~~~~

## Step 8.6: Edit `js/sim.js`, line 98

FIND (starts at line 98):

~~~~js
  if (p.job) income += jobSalary(p.job) * TAKE_HOME_RATE * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100);
~~~~

REPLACE WITH:

~~~~js
  if (p.job) income += takeHome(jobSalary(p.job) * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100));
~~~~

## Step 8.7: Edit `js/sim.js`, line 111

FIND (starts at line 111):

~~~~js
  costs += dependents * CHILD_COST_PER_YEAR;
~~~~

REPLACE WITH:

~~~~js
  costs += dependents * CHILD_COST_PER_YEAR;

  // Students and people with nothing live on very little.
  const living = livingCost(s);
  costs += p.education.enrolled || (!p.job && !p.retired) ? Math.min(living, Math.max(2000, p.money * 0.5)) : living;
~~~~

## Step 8.8: Edit `js/work.js`, line 269

FIND (starts at line 269):

~~~~js
  if (jobSalary(j) < before) j.raise *= before / jobSalary(j);
~~~~

REPLACE WITH:

~~~~js
  if (jobSalary(j) < before) j.raise *= before / jobSalary(j);
  if (j.level === c.ladder.length - 1) s.person.topJob = jobTitle(j);
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 8
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- Age an ordinary worker from 18 to 40. They should have something, not everything.

## Commit

```bash
git add -A && git commit -m "Build phase 8: tax, living costs, legacy and balance"
```
