# Phase 4: the story engine

**Model:** Sonnet for the engine and the first 20 events; Haiku for the batches. **Needs:** 1 and 2. **New files:** `js/story.js`, `js/story_child.js`, `js/story_teen.js`, `js/story_adult.js`, `js/story_senior.js`, `js/story_small.js`.

This is where the game stops feeling like a spreadsheet. The writing rules in `02_ARCHITECTURE.md` section 6 apply to every line.

## Engine

A year has up to three layers:

| Layer | How many | Player input |
| --- | --- | --- |
| **Small moments** | 1-3 | None. A line in the story, sometimes +/-1 or 2 to a stat |
| **Choice events** | 1, 25% chance of a second | Popup |
| **Chains** | When due | Popup, over 2-4 years |

```js
defineEvent({
  id: 'lunch_money', ages: [6, 12], weight: 2, cooldown: 6, tags: ['school'],
  cond: s => inSchool(s.person),
  setup: s => ({ kid: pickName(s) }),
  title: 'Someone took your lunch money',
  text: (s, c) => `...`,
  choices: [
    { label: 'Ask for it back', desc: 'Loudly, so everyone hears.',
      check: { stat: 'fitness', base: 35 },        // optional, gives win and lose
      win: { fx: { happiness: 4 }, text: '...' },
      lose: { fx: { health: -3 }, text: '...', memory: null },
      later: { id: 'lunch_money_2', years: 1 } }    // optional chain
  ]
});
```

- Old `EVENTS` entries keep working through an adapter.
- Weight rises for tags matching the current life: school, love, job, crime, parent, money trouble, illness.
- `s.eventHistory` blocks repeats for `cooldown` years, and no id appears twice in back-to-back years.
- A queued follow-up is dropped if the person it is about has died.
- Settings "only big ones" resolves small choices with the most cautious option and writes a story line.

## Content batches

One session per batch. Each choice event needs 2-4 options and a win and lose text where there is a check.

| Batch | Count | Themes to cover |
| --- | --- | --- |
| Small moments, 0-12 | 60 lines | Firsts, food, weather, siblings, fears, lost teeth, drawing on walls |
| Small moments, 13-29 | 60 | Embarrassment, late buses, group chats, flatmates, first payslip |
| Small moments, 30+ | 80 | Neighbours, knees, old songs, hedges, grandchildren, quiet |
| Early childhood, 1-5 | 12 events | Imaginary friend, new sibling, first day, a pet that isn't yours |
| School, 6-13 | 30 | Lunch money, school play, birthday guest list, cheating, a new kid, science fair, class pet, a dare, being picked last |
| Teen, 14-17 | 30 | School dance, first kiss, a party with alcohol, driving lessons, fake ID, exam answers, yearbook quote, a friend in trouble |
| Young adult, 18-29 | 30 | Flatmate, lost deposit, a stranger at the gym, best friend's wedding, a scam, moving city, a job you hate |
| Middle, 30-59 | 35 | Parents ageing, old flame, child in trouble, burnout, neighbour feud, a health scare, an inheritance dispute, reunion |
| Senior, 60+ | 20 | Selling the house, forgetting, grandchild moves in, last road trip, an apology 40 years late |
| Chains | 12 chains, 3 steps each | Bully to friend or enemy, a band, a lie that grows, a feud over a fence, a missing sibling, a long illness, a friend who borrows money |

Give at least a quarter of all choice events a criminal or dishonest option that builds Street Smarts and can come back later.

## Checks

- Every event: run each choice 20 times on a fitting life. No errors, no "undefined", no empty text.
- Every event has 2-4 choices, and no choice beats another on all stats in every outcome.
- In 100 random lives: popups per year average 1.0-1.8, never above 4; no event id in consecutive years; no identical small moment within 10 years.
- One life sees at least 45 different choice events and 90 different small moments by 75.
- Every chain can reach its last step.
