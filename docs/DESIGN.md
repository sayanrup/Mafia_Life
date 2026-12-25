# Second Chance: Final Game Design and Build Plan

> The roadmap and UI in this document are replaced by [`docs/v2/`](v2/00_START_HERE.md). The crime path and the description of the systems already built still apply.

As of 2026-12-25. This document describes what Second Chance becomes, how the code is restructured to get there, and the order the work is done in. The step-by-step build prompts for Claude Haiku live in `docs/haiku/`.

---

## 1. The game in one paragraph

Second Chance is a year-by-year life simulator in the browser. You live one person from birth to death: school, friends, love, jobs, money, health, hobbies, and the choices that come with them. Any life can turn criminal. A kid who pulls pranks and shoplifts builds Street Smarts and a record; an adult can commit petty crimes, face police heat, courts, lawyers and prison; and anyone 16+ can "get into the life", which opens the full Underworld mafia game (crews, drug operations, rival gangs, the Commission) as a career that runs month by month inside each year. When you die, you continue as one of your children, who inherits your money, home, operation and legacy.

### Design pillars

1. **Every year is a decision.** Age Up is one press, but the year before it is full of meaningful choices with visible costs (money, stress, risk).
2. **Depth through linked systems, not menus.** Money, career, crime, health, family and legacy all feed one person and one balance sheet. A choice in one system shows up in others.
3. **Crime is a whole life path, not a minigame.** It starts with childhood mischief and can end as the city's most powerful boss, or in prison, or dead.
4. **Dynasty.** Each generation should start a little further ahead (or behind) than the last.
5. **Readable on a phone.** Mobile-first layout, scrollable text tabs at the bottom, no icon-only navigation.
6. **No build step.** Vanilla JavaScript, HTML and CSS served as static files. Works offline.

### What we are deliberately not building

- Real-world brands, real people, or copies of Verdant's names and text. We build our own versions of genre mechanics.
- Royalty, islands, nations, secret societies, F1, pets and farming are out of scope for the core game (see section 9, "Later").
- Adult content. The "Entertainment / OnlyFans" style paths seen in Verdant are excluded.

---

## 2. Sources

This plan consolidates three inputs:

| Tag | Source | What it contributed |
| --- | --- | --- |
| **V** | Verdant website, wiki data and changelog (studied 2026-12-25) | System inventory and numbers: stats, 16 action categories, education, 126 careers, hustles, property, stocks, crime, legacy |
| **T** | Human tester's write-up of a live Verdant save (age 34, India) | What the game feels like in play: hub layout, bottom bar, life-log filters, bank, finance tab, law panel, issues and ideas |
| **S** | Second Chance today (`main` at 3d7d725) | What already works and must be kept: core loop, events engine, mischief, prison, embedded mafia career, heir continuation |

The full Verdant breakdown is in the doc "Verdant Life Sim: complete feature breakdown". The tester's document is summarized where it adds something Verdant's wiki did not say.

### Tester observations we act on (T)

| Observation | Our response |
| --- | --- |
| Life log can be filtered by Important, Money, People, Health, Work | Phase 1: log filter chips |
| Too many action buttons (20+) in one grid; "add search or favourites" | Phase 1: actions grouped into category tiles with a per-category yearly limit |
| "What should I do this year" summary would help | Phase 7: "This year" panel on the Life tab |
| Warn when one income source dominates | Later (with businesses) |
| UK terms shown in a non-UK life | We use a fictional country and neutral terms everywhere |
| Net worth computed differently on two screens | One `netWorth()` function used by every screen (already true; keep it that way) |
| "End It All" button among everyday actions | We never add a self-harm action. Ending a life early lives in Settings as "Start a new life" |
| Apply to University changes state before a degree is chosen | Our `pick_major` event only enrolls after a major is picked (already true) |
| Adult university silently lapses after 26 | Our college has no age limit; keep it that way |
| Social energy (18 per year) limits socializing | Phase 1: category limits per year play the same role |
| Hobbies: up to 4 active (tester) vs 2 (wiki) | We use 2 slots, 3 from age 40 |
| Health insurance tiers | Phase 4: None, Basic, Standard, Premium |
| Credit score drives loan rate | Phase 6 |
| Law panel: heat, legal reputation, fines, prison years, probation, lawyer tiers | Phase 3 |

---

## 3. The final game: what the player sees

### 3.1 Navigation (bottom bar, scrollable text tabs)

| Tab | When it shows | What is in it |
| --- | --- | --- |
| **Life** | Always | Age Up, status summary, "This year" panel (Phase 7), filtered life story |
| **Actions** | Always | Category tiles (Study, Exercise, Mind, Socialise, Self-Care, Chores, Mischief, Crime, Volunteer, Life, Prison). Tap a tile to see its options. |
| **People** | Always | Family, love, children, friends, exes; per-person actions; "spend time with everyone" |
| **Work** | Always | Education, job, job board, The Streets card (crime career entry) |
| **Money** | Age 16+ (Phase 6) | Net worth, income and costs, bank (savings, loans, credit score), homes |
| **Lifestyle** | Age 8+ (Phase 4) | Hobbies (2 slots), health conditions, insurance |
| **Law** | When heat > 0, a record exists, or on probation (Phase 3) | Heat meter, record, probation, lawyer, pending court case |
| **Crime** | Crime career active and not in prison | The embedded Underworld game, full screen |
| **More** | Always | Family line, legacy score, will, settings |

The "Activities" tab is renamed **Actions** in Phase 1, and "Career" is renamed **Work**.

### 3.2 A year in the life (core loop)

1. **Plan.** Open Actions and spend the year's choices. Each category has a yearly limit (for example, 2 Exercise sessions and 3 Study sessions). Each option has a cost and visible effects.
2. **People.** Chat, gift, date, argue. Relationships drift down every year unless maintained.
3. **Work and money.** Apply for jobs, ask for raises, save, borrow, buy a home.
4. **Crime (optional).** Petty crime from Actions, or 12 months of mafia turns in the Crime tab.
5. **Age Up.** The year resolves in a fixed order (section 6.3). Usually one event with 2 to 4 choices follows.
6. **React.** Choose in the event, read the year in the story log, repeat.

### 3.3 Life stages

| Stage | Ages | What opens up |
| --- | --- | --- |
| Baby | 0-2 | Nap, cry, play; first-word events |
| Child | 3-12 | School (from 5), chores for pocket money, mischief, friends, IQ revealed at 8, hobbies at 8 |
| Teen | 13-17 | High school, part-time jobs at 16, dating at 16, teen mischief, crime career at 16 |
| Young adult | 18-29 | College, full-time work, renting, adult crime, money and homes |
| Adult | 30-49 | Career peak, family, midlife events |
| Middle age | 50-64 | Health conditions become common; retirement possible at 60 |
| Senior | 65+ | Legacy actions, will, grandchildren |

---

## 4. Consolidated feature catalog

Status key: **Have** = in the game today. **P1-P7** = built by the Haiku phase of that number. **Later** = designed here, built after Phase 7.

### 4.1 Stats

| Stat | Range | Source | Status | Notes |
| --- | --- | --- | --- | --- |
| Health | 0-100 | V T S | Have | Death check uses it |
| Happiness | 0-100 | V T S | Have | Drifts toward a mood target |
| Smarts | 0-100 | V T S | Have; IQ sets learning speed | |
| Looks | 0-100 | V T S | Have | Dating, some jobs |
| Fitness | 0-100 | V T S | Have | Physical jobs, fights |
| Stress | 0-100 | V T S | Have | High stress hurts health, grades, performance |
| Karma | 0-100 | V T S | Have; shown in top bar | Crime lowers it; volunteering raises it |
| Street Smarts | 0-100 | S | Have | Built by mischief; boosts the crime career |
| Creative | 0-100 | V T | P1 | Art, music, writing hobbies and jobs |
| IQ | 70-145 | V T | P1 | Hidden until age 8, sets learning speed |
| Reputation | 0-100 | V T | Later | Gates elite jobs and businesses |
| Heat | 0-100 | V T | P3 | Lives in the Law system, not the stat bars |

IQ never blocks Smarts. Above these levels learning is slow and Smarts fades a little each year (V): IQ 130+ caps at 95, 120-129 at 88, 110-119 at 80, 90-109 at 72, 80-89 at 62, below 80 at 50.

### 4.2 Actions (category menus)

Each category is a tile on the Actions tab. Inside, each option can be used once per year, and the category itself has a yearly cap.

| Category | Ages | Yearly cap | Options | Source | Status |
| --- | --- | --- | --- | --- | --- |
| Baby | 0-3 | 3 | Nap, Cry for attention, Play | S | Have, regrouped P1 |
| Study | 5+ | 3 | Hit the library, Creative workshop, Online course ($300), Language class ($600), Read a book | V S | P2 |
| Exercise | 10+ | 2 | Gym ($500), Morning run, Rock climbing ($400), Martial arts ($600), Swimming ($300), Yoga ($300), Team sport, Boxing class ($500), Hiking, Home workout | V S | P2 |
| Mind & Wellbeing | 13+ | 2 | Meditate, Journal, Rest and recover, Therapy session ($800) | V S | P2 |
| Socialise | 6+ | 2 | Hang out with friends, House party (13-17), Night out (18+, $100), Concert ($150), Gaming session, Grow your circle, Make a friend | V S | P2 |
| Self-Care | 10+ | 2 | Doctor check-up, Spa day ($300), Nutrition overhaul ($400), Better sleep, Quit smoking programme | V S | P2 |
| Chores | 4-15 | 2 | Tidy your room, Help with dinner, Garden work, Wash the car, Walk the neighbor's dog, Paper round | V | P2 |
| Mischief | 5-17 (some to 30) | 2 | Prank, skip school, shoplift candy, sell snacks, tag a wall, shoplift, pickpocket, fight, joyride, run errands for a crew | S | Have |
| Crime | 16+ | 2 | Price-swap fraud, Con a tourist, Distract and grab, Card skimming (18+), Burglary, Forged ID from the dark web (18+, $500) | V T | P3 |
| Volunteer | 10+ | 1 | Hospital, Environmental cleanup, Literacy tutoring, Animal shelter, Food bank | V | P2 |
| Leisure | 8+ | 2 | Vacation ($2,500), Gig work, Party | S | Have, regrouped P1 |
| Life | 18+ | none | Move out, Move back home, Adopt | S | Have |
| Prison Life | in prison | 2 | Keep your head down, Kitchen job, Yard fight, Escape | S | Have |
| Legacy | 60+ | 1 | Write a memoir, Mentor someone, Record family history, Charitable donation | V | P7 |

### 4.3 Education

| Feature | Source | Status |
| --- | --- | --- |
| Elementary (5), high school (14), graduation at 18 with grades | S | Have |
| GED for adults | S | Have |
| College, 4 years, 8 majors, tuition debt, parents may pay | S | Have |
| Study actions raise grades | V S | Have, expanded P2 |
| School clubs (chess, football, debate) as child events | V T | Later |
| Postgraduate (masters, law school, med school) | V T | Later |
| Professional certificates | T | Later |
| University tiers by grades | V | Later |

### 4.4 Work

| Feature | Source | Status |
| --- | --- | --- |
| 17 careers, 3-level ladders, performance, promotions, raises, firing, retirement and pension | S | Have |
| Job board refreshed yearly, part-time for teens | S T | Have |
| Criminal record blocks police jobs and hurts interviews | S V | Have; uses Law record from P3 |
| Hobby-locked careers (artist needs painting, musician needs guitar) | V | P4 |
| Creative requirements on creative jobs | V | P4 |
| Interviews with multiple rounds | V | Later |
| Hustles (YouTuber, author, musician, athlete, startup) | V T | Later |
| Owned businesses | V T | Later |

### 4.5 People

| Feature | Source | Status |
| --- | --- | --- |
| Parents, siblings, friends, partner, spouse, children, exes with a closeness meter | S | Have |
| Chat, spend time, gift, ask for money, argue, propose, break up, try for baby, divorce, reconcile, adopt | S | Have |
| Partner personality traits that change yearly drift | V | P5 |
| Trust and Passion sub-meters for partners | V | P5 |
| Date types with different costs and odds | V T | P5 |
| Love decay by relationship stage (honeymoon, danger zone) | V | P5 |
| Affairs (chance rises when love is low) | V | P5 (light) |
| NPCs remember arguments (grudges) and favors | V T | P5 |
| Spend time with everyone at once | V | P5 |
| Custody on divorce, IVF, surrogacy | V | Later |

### 4.6 Lifestyle: hobbies and health

| Feature | Source | Status |
| --- | --- | --- |
| Hobbies: 2 active slots (3 from 40), levels grow each year, yearly stat effects and cost | V T | P4 |
| Hobby catalog: painting, guitar, writing, photography, chess, coding, gardening, cooking, running, martial arts, yoga, community service, travel | V | P4 |
| Health conditions: birth (asthma, dyslexia, ADHD, type 1 diabetes) and adult (anxiety, depression, hypertension, type 2 diabetes, heart disease, cancer) | V | P4 |
| Conditions hidden until a check-up finds them; treatment costs money | V | P4 |
| Health insurance tiers that cut treatment cost | V T | P4 |
| Smoking as a condition tag | V S | Have |

### 4.7 Law and crime (the merged path)

See section 5 for the full design.

| Feature | Source | Status |
| --- | --- | --- |
| Childhood and teen mischief builds Street Smarts | S | Have |
| Criminal record | S V | Have (count); upgraded to an offense list in P3 |
| Heat 0-100 with tiers Clean, Noticed, Suspected, Wanted, Fugitive | V T | P3 |
| Heat decays 5 a year, 8 with Karma 70+ | V | P3 |
| Court cases with tiers 1 to 3 | V T | P3 |
| Lawyers: none, public defender, criminal lawyer, top lawyer | V T | P3 |
| Plea deals | V | P3 |
| Probation with yearly checks | V | P3 |
| Prison with prison actions, parole, escape | S | Have |
| Adult petty crime actions | V T | P3 |
| Crime career = embedded Underworld mafia game, 12 months per year | S | Have |
| Mafia arrest goes through the same court system | new | P3 |
| Bribes and corrupt lawyers | V T | Later |
| White-collar crime (fraud, embezzlement) tied to jobs | V | Later |

### 4.8 Money

| Feature | Source | Status |
| --- | --- | --- |
| Cash, debt with 5% interest, take-home pay, rent, child costs, inheritance | S | Have |
| Savings account with interest | V T | P6 |
| Personal loans priced by credit score | V T | P6 |
| Credit score 300-850 | V T | P6 |
| Buy a home with a mortgage; live in it or rent it out; sell it | V T | P6 |
| Money tab: net worth, yearly income and costs breakdown | T | P6 |
| Stocks and crypto | V T | Later |
| Taxes by bracket | V T | Later |

### 4.9 Legacy

| Feature | Source | Status |
| --- | --- | --- |
| Continue as a child; heir inherits 80% of the estate split among children | S | Have |
| Heir inherits the crime operation | S | Have |
| Family line in Settings | S | Have |
| Will: choose a primary heir who gets the larger share | V T | P7 |
| Legacy Score computed at death, carried as a dynasty total | V T | P7 |
| Life goals (ambitions) with a reward | V T | P7 |
| Inherited home and savings | V | P6 |

---

## 5. The merged crime path

Second Chance already has two crime layers: mischief (small, built into the life sim) and the Underworld mafia game (deep, embedded in an iframe). Verdant has a third layer we lack: the **law system** around petty crime (heat, courts, lawyers, pleas, probation). Phase 3 adds that layer and connects all three.

### 5.1 The ladder

| Rung | Age | Where it lives | What happens |
| --- | --- | --- | --- |
| 1. Mischief | 5-17 | Actions > Mischief | Pranks, shoplifting candy, skipping school. Builds Street Smarts. Getting caught means being grounded, then a juvenile record. |
| 2. Petty crime | 16+ | Actions > Crime | Shoplifting, fraud, scams. Pays cash, adds Heat. Getting caught opens a court case. |
| 3. The life | 16+ | Work > The Streets, then the Crime tab | The full Underworld game: street crimes, heists, crews, drug operations, rival gangs, police and feds, laundering, the Commission. 12 turns per year. |
| 4. Empire | any | Crime tab | Win the city, hand the operation to your heir. |

### 5.2 One law system for everything

All three rungs report to the same law state, `s.person.law`:

```text
law = {
  heat: 0-100,              // the state's awareness of you
  offenses: [ { age, year, crime, tier } ],   // the criminal record
  probation: 0,             // years left
  lawyer: 'none' | 'public' | 'criminal' | 'top',
  case: null | { crime, tier, years, fine }   // a pending court case
}
```

`p.crime.record` (the old count) is kept and always equals `law.offenses.length`, so old code and old saves keep working.

**Heat tiers**

| Heat | Tier | Effect |
| --- | --- | --- |
| 0-20 | Clean | Nothing |
| 21-40 | Noticed | Police stop events can happen (cooperate or run) |
| 41-60 | Suspected | Job applications -10 |
| 61-80 | Wanted | 25% yearly chance of arrest (opens a court case) |
| 81-100 | Fugitive | Arrested on the next Age Up |

**Court cases.** Getting caught (a failed adult crime, Wanted/Fugitive arrest, or a mafia arrest) creates a case and immediately shows the Court event:

| Tier | Example | Base outcome |
| --- | --- | --- |
| 1 Minor | Shoplifting, vandalism | Fine $200-$1,000 |
| 2 Mid | Fraud, car theft, card skimming | Fine $2,000-$5,000 or 1-2 years |
| 3 Major | Organized crime, racketeering (mafia arrest) | 2-12 years |

The Court event offers: **Fight it** (odds depend on lawyer tier), **Take a plea deal** (prison becomes probation for tier 1-2, or years halved for tier 3), and **Hire a better lawyer first** (costs money, then the choice repeats). Prison uses the existing `sendToPrison`.

**Lawyer tiers**

| Lawyer | Cost per case | Acquittal chance | Sentence change |
| --- | --- | --- | --- |
| None | $0 | 10% | none |
| Public defender | $0 | 20% | -10% |
| Criminal lawyer | $5,000 | 40% | -30% |
| Top lawyer | $25,000 | 60% | -50% |

**Probation.** Tier 1-2 plea deals give 1-3 years. Each year on probation there is a 15% check; a failed check (or any new offense) sends you to serve the original sentence.

### 5.3 How the mafia game plugs in

- The mafia game keeps its own pd, feds and gangs heat inside its state. Each Age Up, the life Heat is raised to at least `max(pd, feds) / 2` while the career is active, so a hot operation shows up in your life.
- A mafia arrest (`gameOverReason: 'arrest'`) no longer jumps straight to prison. It creates a tier 3 case (years from feds heat as today) and shows the Court event, so lawyers and pleas matter.
- Street Smarts and the record still give the mafia game its starting boost (street rep, crew, police heat).
- Going straight keeps the operation on ice. The heir can still take it over.

---

## 6. Architecture and refactor plan

### 6.1 Where we are

```text
index.html           loads 9 scripts in order, all globals
css/style.css        mobile-first dark theme
js/util.js           helpers
js/data.js           static data (stages, stats, careers, majors)
js/state.js          state factory, people, save/load/migrate
js/sim.js            ageUp pipeline (school, work, money, body, people, death)
js/events.js         EVENTS content + engine
js/actions.js        ACTIVITIES, people actions, career actions
js/crime.js          mischief, prison, crime events, mafia bridge
js/ui.js             render functions per tab
js/main.js           ui* handlers, boot
legacy/              Underworld mafia game, runs in an iframe as the crime career
```

The problem: every new system needs edits in 5 places (state factory, migrate, ageUp, heir, UI tabs). That is where mistakes happen.

### 6.2 Where we are going: a system registry

Phase 1 adds `js/registry.js`, loaded right after `util.js`. It holds four small registries:

| Registry | Function | Purpose |
| --- | --- | --- |
| `SYSTEMS` | `registerSystem({ id, order, init, migrate, year, heir })` | Hooks into new life, save migration, Age Up and heir continuation |
| `EXTRA_TABS` | `registerTab({ id, label, order, show, render })` | Adds a bottom-nav tab without touching `ui.js` |
| `STATUS_LINES` | `registerStatus(fn)` | Adds lines to the Life tab status card |
| `ACTION_GROUPS` | `defineActionGroup(name, { order, cap, minAge })` | Category tiles on the Actions tab |

The core files call the hooks in exactly four places:

| File | Function | Call added |
| --- | --- | --- |
| `js/state.js` | `newLife` | `runHook('init', s)` before `return s` |
| `js/state.js` | `migrate` | `runHook('migrate', s)` before `return s` |
| `js/sim.js` | `ageUp` | `runHook('year', s)` after `yearPeople(s)` |
| `js/sim.js` | `continueAsHeir` | `runHook('heir', s, ns)` before `refreshJobBoard(ns)` |

After Phase 1, every new system is **one new file plus one `<script>` tag**. A system file registers itself, adds its actions to `ACTIVITIES`, its events to `EVENTS`, and its tab with `registerTab`.

### 6.3 Age Up order (after Phase 1)

```text
ageUp(s)
  reset yearly usage, age +1, year +1
  yearPrison        (jailed years skip school and work)
  yearSchool, yearWork
  yearCrime         (resets the 12 mafia months)
  yearMoney
  yearBody
  yearPeople
  runHook('year')   (law, hobbies, health, relationships, bank, homes, legacy, in `order`)
  checkDeath
  stageMilestones
  rollYearEvent     (queued events first, e.g. court cases)
  refreshJobBoard
```

### 6.4 File layout after Phase 7

```text
js/util.js
js/registry.js         P1  registries and hook runner
js/data.js
js/state.js
js/sim.js
js/events.js
js/actions.js
js/actions_more.js     P2  Verdant-style action options
js/crime.js
js/law.js              P3  heat, record, courts, lawyers, probation, petty crime
js/lifestyle.js        P4  hobbies, health conditions, insurance, Lifestyle tab
js/love.js             P5  partner traits, trust, passion, dates, grudges, affairs
js/money.js            P6  bank, credit score, homes, Money tab
js/legacy.js           P7  will, legacy score, life goals, This Year panel
js/ui.js
js/main.js
legacy/js/embed.js     bridge to the mafia game
```

Script load order in `index.html`: util, registry, data, state, sim, events, actions, actions_more, crime, law, lifestyle, love, money, legacy, ui, main.

### 6.5 State schema additions

| Phase | Field | Shape |
| --- | --- | --- |
| P1 | `p.stats.creative` | 0-100 |
| P1 | `p.iq` | 70-145, fixed at birth |
| P1 | `p.flags.iqKnown` | true from age 8 |
| P1 | `s.groupUsed` | `{ groupName: count }`, reset yearly |
| P3 | `p.law` | see section 5.2 |
| P4 | `p.hobbies` | `{ active: [id], levels: { id: n } }` |
| P4 | `p.medical` | `{ conditions: [{ id, known, treated }], insurance }` |
| P5 | `npc.trait`, `npc.trust`, `npc.passion`, `npc.grudge` | partner and spouse fields |
| P6 | `p.bank` | `{ savings, credit }` |
| P6 | `p.homes` | `[{ id, name, value, mortgage, rate, rented }]` |
| P7 | `p.will` | `{ heirId }` |
| P7 | `p.goal` | `{ id, done }` |
| P7 | `s.legacyTotal` | dynasty score |

Every new field gets a default in its system's `migrate` hook, so saves from any earlier phase keep loading.

### 6.6 Rules every phase follows

1. A new system is a new file that calls `registerSystem`. It does not edit other systems' files unless the phase says so.
2. Saved state holds only plain data (numbers, strings, arrays, objects). No functions.
3. All player-typed text passes through `esc()` before going into HTML.
4. Every action returns `{ ok, text }`.
5. Each option is once per year (`s.used`), each category has a cap (`s.groupUsed`).
6. No real brands or real people. Neutral, fictional terms.
7. After a phase, the game must pass the smoke test in `docs/haiku/00_README.md` with zero console errors.

---

## 7. Balance targets

| Measure | Target |
| --- | --- |
| Median death age with random play | 72-80 |
| Share of random lives that graduate college | 30-60% |
| Years in prison for a tier 3 conviction with no lawyer | 4-12 |
| Money from a year of petty crime (2 actions) | $200-$3,000 |
| Hobby yearly cost | $0-$3,000 |
| Savings interest | 3% a year |
| Mortgage rate | 3.5% (credit 780+) to 9% (credit below 500) |
| Starter home price | $90,000-$160,000 (family homes $180,000-$350,000) |
| Legacy score of an ordinary life | 200-600 |

---

## 8. Build phases for Claude Haiku

Each phase is one prompt file in `docs/haiku/`. Run them in order, one per session. Each phase was applied to a clean copy and tested before it was written down, so the instructions match the code exactly.

| Phase | File | Builds | New files | Touches |
| --- | --- | --- | --- | --- |
| 1 | `01_foundation.md` | Registry and hooks, Actions tab with category tiles and caps, Creative stat, IQ cap, Space/Enter to age up, life-log filters, Work tab rename | `js/registry.js` | index.html, data.js, state.js, sim.js, actions.js, ui.js, main.js, style.css |
| 2 | `02_actions.md` | 37 Verdant-style action options: Study, Exercise, Mind, Socialise, Self-Care, Chores, Volunteer | `js/actions_more.js` | index.html, actions.js |
| 3 | `03_law.md` | Law system and merged crime path: heat, record, courts, lawyers, pleas, probation, petty crime, Law tab, mafia arrests go to court | `js/law.js` | index.html, crime.js, actions.js, main.js |
| 4 | `04_lifestyle.md` | Hobbies, health conditions, insurance, Lifestyle tab, hobby-locked careers (Musician, Writer, Artist) | `js/lifestyle.js` | index.html, data.js, sim.js, actions.js, main.js |
| 5 | `05_love.md` | Partner traits, trust, passion, date types, love decay by stage, grudges, favors, affairs, family time | `js/love.js` | index.html, actions.js, ui.js, main.js |
| 6 | `06_money.md` | Bank, credit score, loans, homes with mortgages, renting out, inherited home and savings, Money tab | `js/money.js` | index.html, sim.js, state.js, ui.js, main.js |
| 7 | `07_legacy.md` | Life goals, will, legacy score, legacy actions, This Year panel, death screen breakdown | `js/legacy.js` | index.html, sim.js, ui.js, main.js, style.css |

Prompt sizes: Phase 1 is 28 steps (about 1,200 lines), Phases 2-7 are 4-9 steps each (250-620 lines). See `docs/haiku/00_README.md` for how to run them.

---

## 9. Later (after Phase 7)

| System | Notes |
| --- | --- |
| Reputation stat | Gates elite jobs, businesses and dynasty standing |
| Hustles | YouTuber, author, musician, athlete, startup founder, each a small subgame with its own panel |
| Owned businesses | Bar, gym, shop, restaurant with staff, pricing, upgrades; mafia fronts can launder through them |
| Stocks and crypto | Fictional tickers, market cycles, yearly review |
| Taxes | Income brackets, capital gains |
| Vehicles | Cars with value, insurance, accident risk |
| Travel and moving cities | Holidays with events, moving to another fictional city |
| Postgraduate education | Masters, law school, medical school, required for doctor and lawyer |
| School clubs and exams | Clubs as childhood events, exam stress |
| Bribery and corrupt lawyers | Law system extension |
| Pets | Adopt, care, vet bills |
| Fame and social media | One fame meter, followers, sponsorships |
| Dynasty standing | New Money to Old Money across generations |

---

## 10. Testing strategy

Every phase ends with the same checks (commands in `docs/haiku/00_README.md`):

1. `node --check` on every changed JavaScript file.
2. A Playwright smoke test that starts a life through the real UI, ages up 20 years clicking event choices, opens every tab, and then simulates 40 full random lives (all actions, all people actions, job applications, events) with zero console errors.
3. Phase-specific checks listed at the end of each phase file.

A phase is done only when all three pass.
