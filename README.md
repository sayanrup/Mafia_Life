# Second Chance

A year-by-year life simulator that runs entirely in your browser. No build step, no backend. Just open `index.html`.

**[Play it here](https://sayanrup.github.io/Mafia_Life/)** (the address becomes `/Second_Chance/` once the repository is renamed)

You're born, grow up, go to school, find work, fall in love, raise a family, and eventually die. Then you can carry on as one of your children.

Or you can choose crime. Get into mischief as a kid, build up Street Smarts, and at 16 get into the life. That unlocks the full Underworld mafia game as your criminal career.

## How it plays

- **Age Up**: each press is one year. Bills, health, school, work and relationships update, then life usually throws you a situation with 2–4 choices. There are 45 life events, from your first word to grandkids and crew recruiters, plus graduation, college-major and "getting into the life" milestones.
- **Actions**: laid out as category tiles (Study, Exercise, Mind & Wellbeing, Socialise, Self-Care, Chores, Volunteer, Leisure, Mischief, Crime and more). Each tile has several options, and each category has a yearly limit. Study allows 3 a year, for example. Creative and IQ (which sets how fast you learn) are stats too. Every action shows exactly what it changed. Space or Enter ages you up on desktop.
- **People**: parents, siblings, friends, partners, spouses, children and exes, each with a relationship meter. Chat, spend time, give gifts, ask for money, argue, propose, try for a baby, divorce.
- **School**: choose a school at 5, 11 and 14 (public, arts, science or private). The School tab has your grades and report cards, eight subjects with one to focus on, eight clubs, and actions with teachers and classmates. After that comes college (8 majors) or a GED.
- **Work**: 17 careers with 3-level ladders, performance, raises, promotions, firing, layoffs and retirement with a pension. Some careers need a hobby first, like Freelance Artist needing Painting.
- **Lifestyle**: hobbies (up to two at a time, they level up each year), health conditions that check-ups can catch, treatment, and health insurance.
- **Law**: heat builds from crimes. Arrests go to court, where you can fight, take a plea deal for probation, or hire a lawyer. Petty crime is handled here, and mafia arrests go to court too.
- **Money**: a bank account, credit score, loans, and homes you can buy with a mortgage, rent out, or inherit.
- **Relationships**: partners have traits, and dates have types. Trust and passion both matter. Grudges, favors, affairs and family time all play a part.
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
- **Legacy**: set a life goal at 16 and see how you did. You can write a will, and you get a legacy score. The This Year panel shows what matters right now. At death you get a summary, a breakdown of your legacy score and an epitaph, then you can continue as one of your children. They inherit part of your estate and some of your looks and smarts. The More tab shows your family line.

## Code layout

| File | What it does |
|---|---|
| `js/util.js` | Random helpers, formatting, stat checks |
| `js/registry.js` | Registries: yearly systems (`registerSystem`), extra tabs (`registerTab`), status lines and action categories (`defineActionGroup`) |
| `js/data.js` | Life stages, stats, cities, backgrounds, names, majors, careers, conditions |
| `js/state.js` | New life, people, logging, save/load and migrations |
| `js/sim.js` | The yearly simulation (`ageUp`), death, continuing as an heir |
| `js/events.js` | Life events (content plus the engine that picks and resolves them) |
| `js/actions.js` | Action categories and options, relationship actions, career actions |
| `js/actions_more.js` | The extra action options (study, exercise, wellbeing, socialising, self-care, chores, volunteering) |
| `js/law.js` | Heat, court cases, lawyers, plea deals, probation, petty crime and the Law tab |
| `js/school.js` | School choice, subjects, clubs, school actions, report cards and the School tab |
| `js/lifestyle.js` | Hobbies, health conditions, insurance and the Lifestyle tab |
| `js/love.js` | Partner traits, dates, trust and passion, grudges, favors, affairs |
| `js/money.js` | Bank, credit score, loans, homes and mortgages, and the Money tab |
| `js/legacy.js` | Life goals, will, legacy score, legacy actions and the This Year panel |
| `js/crime.js` | Mischief, criminal record, prison, crime events, and the bridge to the embedded mafia game |
| `legacy/` | The Underworld mafia game, which serves as the crime-career engine. `legacy/js/embed.js` runs it inside the Crime tab (`legacy/index.html?embed=1`) |
| `js/ui.js` | Rendering |
| `js/main.js` | UI handlers and boot |
| `docs/` | Design, and the build prompts that produced this code (see below) |

Adding a life event means adding one object to `EVENTS` in `js/events.js`.

## Docs

| File | What it is |
|---|---|
| [`docs/build/00_START_HERE.md`](docs/build/00_START_HERE.md) | **Build this next.** Eight copy-exact prompts with tested code: new home screen, birth to 18, college, careers, property, business, corporate world, hustles. Includes the play tests and tools |
| [`docs/v2/00_START_HERE.md`](docs/v2/00_START_HERE.md) | The wider plan: Verdant teardown, feature matrix, and specs for what comes after |
| [`docs/DESIGN.md`](docs/DESIGN.md) | The final game: consolidated feature catalog (from Verdant Life Sim and a play-tester's notes), screens and yearly loop, the merged crime path, architecture, balance targets, build phases |
| [`docs/haiku/00_README.md`](docs/haiku/00_README.md) | How to run the 7 build prompts with Claude Haiku (one phase per session), rules and troubleshooting |
| `docs/haiku/01_foundation.md` ... `07_legacy.md` | The step-by-step build prompts: create-file steps and exact find-and-replace steps with line numbers |
| `docs/haiku/smoke.js`, `checks/`, `fixture_old_save.json` | Automated checks each phase runs before it is committed |

## Roadmap

The full design (consolidated from Verdant Life Sim and a play-tester's notes) is in [`docs/DESIGN.md`](docs/DESIGN.md). The build was scripted as 7 phases in [`docs/haiku/`](docs/haiku/00_README.md), and all 7 are now built and checked.

1. Foundation: system registry, action categories with yearly limits, Creative stat and IQ, keyboard Age Up, story filters
2. Verdant-style action options (study, exercise, wellbeing, socializing, self-care, chores, volunteering)
3. Law and the merged crime path: heat, courts, lawyers, plea deals, probation, petty crime
4. Lifestyle: hobbies, health conditions, insurance
5. Love and memory: partner traits, dates, grudges, affairs
6. Money: bank, credit score, loans, homes and mortgages
7. Legacy: life goals, will, legacy score, This Year panel

Status: all 7 phases applied in order, each committed, and the full check (`docs/haiku/checks/all.js`) passes with 0 console errors.

**Next: v2.** A new look and home screen, real conversations, a fuller school and college path, hundreds of events, and then careers, love, fame, money, property, hustles, business, travel and a deeper crime path. The first eight build prompts are ready in [`docs/build/`](docs/build/00_START_HERE.md) and have not been run on this game yet. The rest is specified in [`docs/v2/`](docs/v2/00_START_HERE.md).
