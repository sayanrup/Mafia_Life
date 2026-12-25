# Second Chance

A year-by-year life simulator that runs entirely in your browser. No build step, no backend. Just open `index.html`.

**[Play it here](https://sayanrup.github.io/Mafia_Life/)** (the address becomes `/Second_Chance/` once the repository is renamed)

You're born, grow up, go to school, find work, fall in love, raise a family, and eventually die. Then you can carry on as one of your children.

Or you can choose crime. Get into mischief as a kid, build up Street Smarts, and at 16 get into the life. That unlocks the full Underworld mafia game as your criminal career.

## How it plays

- **Age Up**: each press is one year. Bills, health, school, work and relationships update, then life usually throws you a situation with 2–4 choices. There are 45 life events, from your first word to grandkids and crew recruiters, plus graduation, college-major and "getting into the life" milestones.
- **Activities**: 19 everyday ones, including study, work out, meditate, read, go on dates, party, volunteer, take vacations, pick up gig work, move out and adopt. Each one can be done once per year.
- **People**: parents, siblings, friends, partners, spouses, children and exes, each with a relationship meter. Chat, spend time, give gifts, ask for money, argue, propose, try for a baby, divorce.
- **Career**: elementary school, then high school, then college (8 majors) or a GED. There are 17 careers with 3-level ladders, performance, raises, promotions, firing, layoffs and retirement with a pension.
- **Money**: take-home pay, rent, the cost of raising kids, student debt with interest, and inheritance from your parents.
- **Mischief**: from age 5 you can prank, skip school, shoplift, sell snacks at school, tag walls, pickpocket, joyride or run errands for a local crew. Success builds **Street Smarts**. Getting caught gets you grounded, then a juvenile record, and as an adult, fines or prison. A record blocks police jobs and makes other employers nervous.
- **Crime career**: at 16+ you can "get into the life", from the Career tab or when a crew recruits you. Pick how you break in (Street Hustler, Ex-Military, Smuggler, or Corporate Dropout). That opens the **Crime** tab, which runs the full Underworld mafia game: street crimes, heists, crews and lieutenants, drug operations, smuggling, rival gangs, police and feds, laundering, the Commission and the Criminal World.
  - Each mafia turn is one month, so you get 12 per Age Up.
  - Clean cash and health are shared with your life. Dirty cash stays in the operation.
  - Street Smarts and your record give you a head start (street rep, crew, police heat).
  - Getting arrested sends you to prison for 2–12 years. Your dirty cash is seized, but the operation waits for you.
  - Dying on the streets ends your life. If the gangs turn on you, you might escape with your life, or you might not.
  - You can go straight at any time and come back later.
  - Your heir can take over your operation in the same city, with the same rivals.
- **Prison**: serve your time, read, work out, work in the kitchen, fight in the yard, keep your head down to cut your sentence, or try to escape.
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
| `js/crime.js` | Mischief, criminal record, prison, crime events, and the bridge to the embedded mafia game |
| `legacy/` | The Underworld mafia game, which serves as the crime-career engine. `legacy/js/embed.js` runs it inside the Crime tab (`legacy/index.html?embed=1`) |
| `js/ui.js` | Rendering |
| `js/main.js` | UI handlers and boot |
| `docs/` | Design and build plan (see below) |

Adding a life event means adding one object to `EVENTS` in `js/events.js`.

## Docs

| File | What it is |
|---|---|
| [`docs/DESIGN.md`](docs/DESIGN.md) | The final game: consolidated feature catalog (from Verdant Life Sim and a play-tester's notes), screens and yearly loop, the merged crime path, architecture, balance targets, build phases |
| [`docs/haiku/00_README.md`](docs/haiku/00_README.md) | How to run the 7 build prompts with Claude Haiku (one phase per session), rules and troubleshooting |
| `docs/haiku/01_foundation.md` ... `07_legacy.md` | The step-by-step build prompts: create-file steps and exact find-and-replace steps with line numbers |
| `docs/haiku/smoke.js`, `checks/`, `fixture_old_save.json` | Automated checks each phase runs before it is committed |

## Roadmap

The full design (consolidated from Verdant Life Sim and a play-tester's notes) is in [`docs/DESIGN.md`](docs/DESIGN.md). The next 7 build phases are scripted as step-by-step prompts in [`docs/haiku/`](docs/haiku/00_README.md). Each was tested before it was written down.

1. Foundation: system registry, action categories with yearly limits, Creative stat and IQ, keyboard Age Up, story filters
2. Verdant-style action options (study, exercise, wellbeing, socializing, self-care, chores, volunteering)
3. Law and the merged crime path: heat, courts, lawyers, plea deals, probation, petty crime
4. Lifestyle: hobbies, health conditions, insurance
5. Love and memory: partner traits, dates, grudges, affairs
6. Money: bank, credit score, loans, homes and mortgages
7. Legacy: life goals, will, legacy score, This Year panel

Status: designed and scripted, not built yet. Phases are run in order with Claude Haiku using `docs/haiku/00_README.md`.

Later: hustles, businesses, stocks, vehicles, travel, fame (see `docs/DESIGN.md` section 9).
