# Second Chance

A year-by-year life simulator that runs entirely in your browser. No build step, no backend. Just open `index.html`.

**[Play it here](https://sayanrup.github.io/Second_Chance/)**

You're born, grow up, go to school, find work, fall in love, raise a family, and eventually die. Then you can carry on as one of your children.

> The original mafia game (Underworld) is still playable at [`legacy/index.html`](legacy/index.html). Its crime systems will come back later as an opt-in career path.

## How it plays

- **Age Up**: each press is one year. Bills, health, school, work and relationships update, then life usually throws you a situation with 2–4 choices. There are 41 life events, from your first word to grandkids, plus graduation and college-major milestones.
- **Activities**: 19 in total, including study, work out, meditate, read, go on dates, party, volunteer, take vacations, pick up gig work, move out and adopt. Each one can be done once per year.
- **People**: parents, siblings, friends, partners, spouses, children and exes, each with a relationship meter. Chat, spend time, give gifts, ask for money, argue, propose, try for a baby, divorce.
- **Career**: elementary school, then high school, then college (8 majors) or a GED. There are 17 careers with 3-level ladders, performance, raises, promotions, firing, layoffs and retirement with a pension.
- **Money**: take-home pay, rent, the cost of raising kids, student debt with interest, and inheritance from your parents.
- **Health**: aging, fitness, stress, smoking, random illness, and death risk that grows with age and poor health.
- **Legacy**: at death you get a summary and an epitaph, then you can continue as one of your children. They inherit part of your estate and some of your looks and smarts. The Settings tab shows your family line.

## Code layout

| File | What it does |
|---|---|
| `js/util.js` | Random helpers, formatting, stat checks |
| `js/data.js` | Life stages, stats, cities, backgrounds, names, majors, careers |
| `js/state.js` | New life, people, logging, save/load |
| `js/sim.js` | The yearly simulation (`ageUp`), death, continuing as an heir |
| `js/events.js` | Life events (content plus the engine that picks and resolves them) |
| `js/actions.js` | Activities, relationship actions, career actions |
| `js/ui.js` | Rendering |
| `js/main.js` | UI handlers and boot |

Adding a life event means adding one object to `EVENTS` in `js/events.js`.

## Roadmap

1. ~~Core loop: life stages, stats, Age Up, death~~ (this version)
2. Deeper school and careers
3. Richer relationships and living NPCs
4. Hundreds more events and a "this year" panel
5. Fuller legacy: traits, ambitions, achievements
6. Crime as an opt-in career, porting the Underworld systems
7. Economy cycles, assets (houses, cars), investing
8. Polish: themes, onboarding, optional AI narration
