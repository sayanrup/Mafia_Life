# Phase 2: Verdant-style action options (Study, Exercise, Mind, Socialise, Self-Care, Chores, Volunteer)

**Goal.** Fill the action categories from Phase 1 with real choices, so each tile opens a menu of options with different costs and effects.

**What this phase builds**

- `js/actions_more.js`: 37 new options.
  - **Study:** library, creative workshop, online course, language class.
  - **Exercise:** gym, runs, climbing, martial arts, swimming, yoga, team sport, boxing, hiking.
  - **Mind & Wellbeing:** journal, rest, therapy.
  - **Socialise:** hang out, house party, night out, concert, gaming, grow your circle.
  - **Self-Care:** spa, nutrition, sleep.
  - **Chores** for pocket money (ages 4-15).
  - **Volunteer:** 5 kinds.
- The old single "Volunteer" option is removed (the five specific ones replace it), and "Work out" is renamed "Home workout".

**Files touched:** `js/actions_more.js` (new), `index.html`, `js/actions.js`.

**Requires:** Phase 1 finished and committed.

## Rules for this phase (read before starting)

1. Work in the repository root (the folder that contains `index.html`). Do the steps **in order, one at a time**. Do not skip, merge, reorder or "improve" steps.
2. **Create steps:** use the Write tool with the exact content shown. Do not add or remove anything, not even comments.
3. **Edit steps:** use the Edit tool. `old_string` is the FIND block copied exactly; `new_string` is the REPLACE block copied exactly. Keep indentation, blank lines and quotes exactly as shown. The line number tells you where FIND starts *at that moment*; it is correct if every earlier step was done exactly.
4. If an Edit fails with "not found", do not guess. Read the file around the given line number, find the FIND text, and check for a missed earlier step or a whitespace difference. Fix only that, then retry.
5. Never edit anything the steps do not mention. Do not reformat files, rename things, or "clean up" code.
6. Do not stop halfway. If you are interrupted, run `git diff --stat` to see which files changed, and continue from the first step whose change is not there yet.
7. When all steps are done, run every check in "Verify this phase". The phase is finished only when they all pass. Then commit with the message given at the end.

## Steps

### Step 2.1 of 4: Create `js/actions_more.js` (new file, 103 lines)

Use the **Write** tool to create `js/actions_more.js` with exactly this content (everything between the fences, nothing else):

````js
/* ============================================================
   SECOND CHANCE - more actions
   Options inside the action categories: Study, Exercise,
   Mind & Wellbeing, Socialise, Self-Care, Chores, Volunteer.
   Each entry follows the ACTIVITIES format in actions.js:
   { id, group, label, desc, minAge, maxAge?, cond?, cost?, prison?, run(s) -> text }
   ============================================================ */

// A random living friend, or null.
function randomFriend(s) {
  const friends = livingPeople(s, 'friend');
  return friends.length ? pick(friends) : null;
}

const MORE_ACTIVITIES = [
  /* ---------- Study ---------- */
  { id: 'library', group: 'Study', label: 'Hit the library', desc: 'Best Smarts gain. Adds stress.', minAge: 8, prison: true,
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 4, 0, 100); adjust(s, { smarts: rand(1, 4), stress: 3 }); return 'You spent long evenings in the library.'; } },
  { id: 'workshop', group: 'Study', label: 'Creative workshop', desc: 'Art, writing and design. Builds Creative.', minAge: 8,
    run: s => { adjust(s, { creative: rand(2, 5), happiness: 1 }); return `You joined a ${pick(['painting', 'creative writing', 'design', 'pottery', 'film-making'])} workshop.`; } },
  { id: 'online_course', group: 'Study', label: 'Online course', desc: 'Smarts and Creative. $300.', minAge: 13, cost: () => 300,
    run: s => { adjust(s, { smarts: rand(2, 3), creative: rand(1, 2) }); return `You finished an online course in ${pick(['coding', 'economics', 'psychology', 'marketing', 'graphic design'])}.`; } },
  { id: 'language', group: 'Study', label: 'Language class', desc: 'Smarts and happiness. $600.', minAge: 13, cost: () => 600,
    run: s => { const p = s.person; p.flags.languages = (p.flags.languages || 0) + 1; adjust(s, { smarts: rand(3, 5), happiness: 2 }); return `You took a ${pick(['Spanish', 'Japanese', 'French', 'Arabic', 'Portuguese', 'Mandarin'])} class.`; } },

  /* ---------- Exercise ---------- */
  { id: 'gym', group: 'Exercise', label: 'Gym membership', desc: 'Heavy weights. Best Fitness gain. $500.', minAge: 14, cost: () => 500,
    run: s => { adjust(s, { fitness: rand(3, 6), health: 2, looks: 1 }); return 'You hit the gym all year.'; } },
  { id: 'run', group: 'Exercise', label: 'Morning runs', desc: 'Free cardio and a mood boost.', minAge: 10,
    run: s => { adjust(s, { fitness: rand(2, 4), happiness: 2, health: 1 }); return 'You ran most mornings.'; } },
  { id: 'climbing', group: 'Exercise', label: 'Rock climbing', desc: 'Fitness and looks. $400.', minAge: 12, cost: () => 400,
    run: s => { adjust(s, { fitness: 3, looks: 2, health: 1 }); return 'You spent weekends at the climbing wall.'; } },
  { id: 'martial_arts', group: 'Exercise', label: 'Martial arts', desc: 'Fitness, discipline and Karma. $600.', minAge: 8, cost: () => 600,
    run: s => { s.person.flags.martialArts = true; adjust(s, { fitness: 3, health: 2, karma: 2 }); return `You trained in ${pick(['karate', 'judo', 'taekwondo', 'Brazilian jiu-jitsu', 'kickboxing'])}.`; } },
  { id: 'swimming', group: 'Exercise', label: 'Swimming', desc: 'Easy on the joints. $300.', minAge: 6, cost: () => 300,
    run: s => { adjust(s, { fitness: rand(2, 4), health: 2, looks: 1 }); return 'You swam laps all year.'; } },
  { id: 'yoga', group: 'Exercise', label: 'Yoga', desc: 'Stress relief and health. $300.', minAge: 13, cost: () => 300,
    run: s => { adjust(s, { stress: -6, health: 2, happiness: 2, fitness: 1 }); return 'You found your balance at yoga.'; } },
  { id: 'team_sport', group: 'Exercise', label: 'Team sport', desc: 'Fitness, fun and maybe a new friend.', minAge: 8, maxAge: 45,
    run: s => { adjust(s, { fitness: 3, happiness: 3 }); if (chance(0.3)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 6, 99), closeness: 50 }); return `You played ${pick(['football', 'basketball', 'volleyball', 'cricket'])} and became friends with ${f.first}, a teammate.`; } return `You played ${pick(['football', 'basketball', 'volleyball', 'cricket'])} on a local team.`; } },
  { id: 'boxing', group: 'Exercise', label: 'Boxing class', desc: 'Great stress outlet. $500.', minAge: 14, cost: () => 500,
    run: s => { adjust(s, { fitness: 3, stress: -8 }); return 'You learned to throw a proper punch.'; } },
  { id: 'hiking', group: 'Exercise', label: 'Hiking', desc: 'Free. A mental and physical reset.', minAge: 8,
    run: s => { adjust(s, { stress: -5, health: 2, happiness: 2 }); return 'You hiked the trails outside town.'; } },

  /* ---------- Mind & Wellbeing ---------- */
  { id: 'journal', group: 'Mind & Wellbeing', label: 'Keep a journal', desc: 'Creative and happiness.', minAge: 10, prison: true,
    run: s => { adjust(s, { creative: 2, happiness: 2, stress: -3 }); return 'You wrote in your journal every night.'; } },
  { id: 'rest', group: 'Mind & Wellbeing', label: 'Rest and recover', desc: 'Best when you are sick or worn out.', minAge: 13, prison: true,
    run: s => { adjust(s, { health: rand(3, 6), stress: -4 }); return 'You slowed down and let your body recover.'; } },
  { id: 'therapy', group: 'Mind & Wellbeing', label: 'Therapy', desc: 'Big happiness boost, big stress relief. $800.', minAge: 16, cost: () => 800,
    run: s => { adjust(s, { happiness: 8, stress: -15, karma: 2 }); return 'Weekly therapy sessions helped you work through a lot.'; } },

  /* ---------- Socialise ---------- */
  { id: 'hang_out', group: 'Socialise', label: 'Hang out with friends', desc: 'Happiness, and a closer friendship.', minAge: 6, cond: s => livingPeople(s, 'friend').length > 0,
    run: s => { const f = randomFriend(s); adjustCloseness(f, rand(6, 12)); adjust(s, { happiness: 3 }); return `You spent a lot of time with ${f.first} this year.`; } },
  { id: 'house_party', group: 'Socialise', label: 'Throw a house party', desc: 'Great time or total disaster.', minAge: 13, maxAge: 17,
    run: s => { if (chance(0.6)) { adjust(s, { happiness: 8 }); return 'You threw a legendary party while your parents were away.'; } parents(s).forEach(n => adjustCloseness(n, -6)); adjust(s, { health: -3, stress: 4 }); return 'The party got out of hand. Your parents came home early.'; } },
  { id: 'night_out', group: 'Socialise', label: 'Night out', desc: 'Bars and clubs. Maybe romance. $100.', minAge: 18, cost: () => 100,
    run: s => { adjust(s, { happiness: 5, stress: -3 }); if (!partnerOf(s) && chance(0.2)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-4, 4), 18, 99), closeness: 50 }); return `You met ${n.first} at a bar. You're seeing each other now.`; } return 'You had a great night out on the town.'; } },
  { id: 'concert', group: 'Socialise', label: 'Go to a concert', desc: 'Happiness and stress relief. $150.', minAge: 13, cost: () => 150,
    run: s => { adjust(s, { happiness: 6, stress: -4 }); return `You saw ${pick(['a huge pop star', 'a local punk band', 'an orchestra', 'a jazz trio', 'a rap legend'])} live.`; } },
  { id: 'gaming', group: 'Socialise', label: 'Gaming session', desc: 'Fun with friends. A little Smarts.', minAge: 8,
    run: s => { adjust(s, { happiness: 3, smarts: 1 }); const f = randomFriend(s); if (f) adjustCloseness(f, 4); return f ? `You and ${f.first} played games late into the night.` : 'You got really good at a strategy game.'; } },
  { id: 'grow_circle', group: 'Socialise', label: 'Grow your circle', desc: 'Meet new people.', minAge: 12,
    run: s => { if (chance(0.6)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-3, 3), 6, 99), closeness: 45 }); adjust(s, { happiness: 2 }); return `You met ${f.first} through friends of friends.`; } return 'You put yourself out there, but nothing stuck.'; } },

  /* ---------- Self-Care ---------- */
  { id: 'spa', group: 'Self-Care', label: 'Spa day', desc: 'Looks, happiness and calm. $300.', minAge: 16, cost: () => 300,
    run: s => { adjust(s, { looks: 2, happiness: 4, stress: -8 }); return 'You treated yourself to a spa day.'; } },
  { id: 'nutrition', group: 'Self-Care', label: 'Nutrition overhaul', desc: 'Health and looks over time. $400.', minAge: 16, cost: () => 400,
    run: s => { adjust(s, { health: 3, looks: 1 }); return 'You cleaned up your diet and cooked at home.'; } },
  { id: 'sleep', group: 'Self-Care', label: 'Fix your sleep', desc: 'Free. Health and less stress.', minAge: 10, prison: true,
    run: s => { adjust(s, { health: 2, stress: -4 }); return 'You started going to bed on time.'; } },

  /* ---------- Chores (pocket money) ---------- */
  { id: 'tidy_room', group: 'Chores', label: 'Tidy your room', desc: 'Small pocket money.', minAge: 4, maxAge: 15, cond: s => parents(s).length > 0,
    run: s => { const m = rand(5, 15); adjust(s, { money: m, karma: 1 }); parents(s).forEach(n => adjustCloseness(n, 1)); return `You kept your room spotless and earned ${fmtMoney(m)}.`; } },
  { id: 'help_dinner', group: 'Chores', label: 'Help with dinner', desc: 'Pocket money and a little Creative.', minAge: 5, maxAge: 15, cond: s => parents(s).length > 0,
    run: s => { const m = rand(5, 20); adjust(s, { money: m, creative: 1 }); parents(s).forEach(n => adjustCloseness(n, 2)); return `You helped cook dinner most nights and earned ${fmtMoney(m)}.`; } },
  { id: 'garden_work', group: 'Chores', label: 'Garden work', desc: 'Pocket money and fresh air.', minAge: 6, maxAge: 15,
    run: s => { const m = rand(10, 30); adjust(s, { money: m, health: 1 }); return `You pulled weeds and mowed lawns for ${fmtMoney(m)}.`; } },
  { id: 'wash_car', group: 'Chores', label: 'Wash cars', desc: 'Better pocket money.', minAge: 7, maxAge: 15,
    run: s => { const m = rand(15, 40); adjust(s, { money: m }); return `You washed cars around the block and made ${fmtMoney(m)}.`; } },
  { id: 'walk_dog', group: 'Chores', label: "Walk the neighbor's dog", desc: 'Money and a happy dog.', minAge: 8, maxAge: 15,
    run: s => { const m = rand(20, 50); adjust(s, { money: m, happiness: 1 }); return `You walked the neighbor's dog every day and earned ${fmtMoney(m)}.`; } },
  { id: 'paper_round', group: 'Chores', label: 'Paper round', desc: 'A regular pocket-money job.', minAge: 10, maxAge: 15,
    run: s => { const m = rand(150, 400); adjust(s, { money: m, stress: 1 }); return `You delivered papers before school and saved ${fmtMoney(m)}.`; } },

  /* ---------- Volunteer ---------- */
  { id: 'vol_hospital', group: 'Volunteer', label: 'Hospital volunteer', desc: 'Karma and happiness.', minAge: 14,
    run: s => { adjust(s, { karma: 5, happiness: 3 }); return 'You volunteered on the children\'s ward.'; } },
  { id: 'vol_cleanup', group: 'Volunteer', label: 'Environmental cleanup', desc: 'Karma and fresh air.', minAge: 10,
    run: s => { adjust(s, { karma: 4, health: 1 }); return 'You helped clean up the river banks.'; } },
  { id: 'vol_tutoring', group: 'Volunteer', label: 'Literacy tutoring', desc: 'Karma and a little Smarts.', minAge: 13,
    run: s => { adjust(s, { karma: 4, smarts: 1 }); return 'You taught kids to read after school.'; } },
  { id: 'vol_shelter', group: 'Volunteer', label: 'Animal shelter', desc: 'Karma and happiness.', minAge: 10,
    run: s => { adjust(s, { karma: 4, happiness: 4 }); return 'You walked and fed dogs at the shelter.'; } },
  { id: 'vol_food_bank', group: 'Volunteer', label: 'Food bank', desc: 'A big Karma boost.', minAge: 12,
    run: s => { adjust(s, { karma: 6 }); return 'You sorted and handed out food at the food bank.'; } }
];

for (const a of MORE_ACTIVITIES) ACTIVITIES.push(a);
````

### Step 2.2 of 4: Edit `index.html` (FIND starts at line 16)

Open `index.html`, go to line 16, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````html
  <script src="js/sim.js"></script>
  <script src="js/events.js"></script>
  <script src="js/actions.js"></script>
  <script src="js/crime.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
````

REPLACE WITH:

````html
  <script src="js/sim.js"></script>
  <script src="js/events.js"></script>
  <script src="js/actions.js"></script>
  <script src="js/actions_more.js"></script>
  <script src="js/crime.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/main.js"></script>
````

### Step 2.3 of 4: Edit `js/actions.js` (FIND starts at line 47)

Open `js/actions.js`, go to line 47, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 6, 0, 100); adjust(s, { smarts: rand(1, 3), stress: 2 }); return e.enrolled ? 'You hit the books. Your grades improved.' : 'You spent the year learning new things.'; } },
  { id: 'read', group: 'Study', label: 'Read a book', desc: 'A quiet way to get smarter.', minAge: 4,
    run: s => { adjust(s, { smarts: rand(1, 2), happiness: 1, stress: -2 }); return `You read ${pick(['a mystery novel', 'a history book', 'a biography', 'a sci-fi epic', 'a self-help book'])}.`; } },
  { id: 'workout', group: 'Exercise', label: 'Work out', desc: 'Fitness and health up, stress down.', minAge: 12,
    run: s => { adjust(s, { fitness: rand(2, 5), health: 1, stress: -3 }); return 'You worked out regularly all year.'; } },
  { id: 'meditate', group: 'Mind & Wellbeing', label: 'Meditate', desc: 'Big stress relief.', minAge: 12,
    run: s => { adjust(s, { stress: -rand(8, 12), happiness: 2 }); return 'You built a daily meditation habit.'; } },
````

REPLACE WITH:

````js
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 6, 0, 100); adjust(s, { smarts: rand(1, 3), stress: 2 }); return e.enrolled ? 'You hit the books. Your grades improved.' : 'You spent the year learning new things.'; } },
  { id: 'read', group: 'Study', label: 'Read a book', desc: 'A quiet way to get smarter.', minAge: 4,
    run: s => { adjust(s, { smarts: rand(1, 2), happiness: 1, stress: -2 }); return `You read ${pick(['a mystery novel', 'a history book', 'a biography', 'a sci-fi epic', 'a self-help book'])}.`; } },
  { id: 'workout', group: 'Exercise', label: 'Home workout', desc: 'Free. Fitness and health up, stress down.', minAge: 12,
    run: s => { adjust(s, { fitness: rand(2, 5), health: 1, stress: -3 }); return 'You worked out regularly all year.'; } },
  { id: 'meditate', group: 'Mind & Wellbeing', label: 'Meditate', desc: 'Big stress relief.', minAge: 12,
    run: s => { adjust(s, { stress: -rand(8, 12), happiness: 2 }); return 'You built a daily meditation habit.'; } },
````

### Step 2.4 of 4: Edit `js/actions.js` (FIND starts at line 61)

Open `js/actions.js`, go to line 61, and use the **Edit** tool: `old_string` = the FIND block, `new_string` = the REPLACE block. Copy both exactly, including indentation and blank lines.

FIND:

````js
    run: s => { if (statCheck((s.person.stats.happiness + s.person.stats.looks) / 2, 45)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 4, 99), closeness: 55 }); adjust(s, { happiness: 4 }); return `You met ${f.first} and hit it off.`; } return "You tried to make a friend, but it didn't click."; } },
  { id: 'date', group: 'Socialise', label: 'Go on a date', desc: 'Find a partner.', minAge: 16, cond: s => !partnerOf(s),
    run: s => { if (statCheck(s.person.stats.looks, 50)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-4, 4), 16, 99), closeness: 60 }); adjust(s, { happiness: 8 }); return `You went on a date with ${n.first}. It went great. You're officially together!`; } adjust(s, { happiness: -3 }); return pick(['Your date spent the whole night on their phone.', 'Your date never showed up.', 'There was zero chemistry.']); } },
  { id: 'volunteer', group: 'Volunteer', label: 'Volunteer', desc: 'Karma and happiness up.', minAge: 10,
    run: s => { adjust(s, { karma: 4, happiness: 3 }); return `You volunteered at ${pick(['a food bank', 'an animal shelter', 'a senior center', 'a community garden'])}.`; } },

  // Leisure
  { id: 'party', group: 'Socialise', label: 'Go out partying', desc: 'Fun now, regret later.', minAge: 16, maxAge: 45,
````

REPLACE WITH:

````js
    run: s => { if (statCheck((s.person.stats.happiness + s.person.stats.looks) / 2, 45)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 4, 99), closeness: 55 }); adjust(s, { happiness: 4 }); return `You met ${f.first} and hit it off.`; } return "You tried to make a friend, but it didn't click."; } },
  { id: 'date', group: 'Socialise', label: 'Go on a date', desc: 'Find a partner.', minAge: 16, cond: s => !partnerOf(s),
    run: s => { if (statCheck(s.person.stats.looks, 50)) { const n = addPerson(s, 'partner', { age: clamp(s.person.age + rand(-4, 4), 16, 99), closeness: 60 }); adjust(s, { happiness: 8 }); return `You went on a date with ${n.first}. It went great. You're officially together!`; } adjust(s, { happiness: -3 }); return pick(['Your date spent the whole night on their phone.', 'Your date never showed up.', 'There was zero chemistry.']); } },

  // Leisure
  { id: 'party', group: 'Socialise', label: 'Go out partying', desc: 'Fun now, regret later.', minAge: 16, maxAge: 45,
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
   node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/p2.js
   ```

4. Phase 2 checks (run by the smoke test through `checks/p2.js`):
   - Over a 40-year life, the Study, Exercise, Mind & Wellbeing, Socialise, Self-Care, Chores and Volunteer categories all appear.
   - No two actions share an id.
   - At age 25 with money, at least 25 of the new options run successfully. At age 10, at least 4 chores work.

When everything passes, commit:

```bash
git add -A && git commit -m "Phase 2: Verdant-style action options"
```
