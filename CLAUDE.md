# Project memory

## What this is

**Second Chance** (renamed from the placeholder "Lifelines"): a year-by-year life simulator (genre reference: life sims such as Life-Legacy; the owner's favorite is "Verdant Life Sim"). It's vanilla JS, HTML and CSS with no build step and no backend. It's served as a static site on GitHub Pages from `main`. The repo is still `sayanrup/Mafia_Life` (live at https://sayanrup.github.io/Mafia_Life/). The owner chose to rename it to `Second_Chance`, which would move the site to https://sayanrup.github.io/Second_Chance/ (the README already uses that URL), but the rename hasn't happened yet.

The repo started as **Underworld**, a mafia management game. It still lives in `legacy/` as a game of its own (`legacy/index.html`), but **the life no longer loads it**: since PR #79 organised crime is part of the main game (`js/mob.js`, `js/mob_data.js`), because the owner did not want to switch screens. `ensureMob` converts an old `person.crime.state` into `person.mob`.

## Code layout (root game)

Scripts load in this order from `index.html`, all as globals. This is the full list:

- `js/util.js`: `clamp`, `rand`, `chance`, `pick`, `weightedPick`, `fmtMoney`, `esc` (escape player-typed text before it goes into innerHTML), `statCheck`
- `js/data.js`: `STAGES`, `STAT_DEFS`, `CITIES`, `BACKGROUNDS`, names, `MAJORS`, `TAX_BANDS`/`takeHome`, `livingCost`
- `js/state.js`: global `G`, `newLife`, `makePerson`/`addPerson`, `log`, `adjust` (stat/money deltas; IQ scales Smarts gains and never blocks them), `effectSnapshot`/`effectSummary` (the "(Smarts +3)" shown after actions), `adjustCloseness`, `parents`, `partnerOf`, save/load/`migrate` (key `secondchance_save_v1`; an old `lifelines_save_v1` save is adopted on load)
- `js/sim.js`: `ageUp(s)` runs school, work, money, body, people, `checkDeath`, milestones, `rollYearEvent`, `refreshJobBoard`. Also job helpers, `roleLabel`, `divorce`, `continueAsHeir`
- `js/events.js`: the `EVENTS` array (`{id, minAge, maxAge, once, cooldown, weight, cond, setup, title, text, choices[{label, effect(s, ctx) -> result text}]}`, where `milestone: true` means queued by the sim only), plus the engine (`setPendingEvent`, `rollYearEvent`, `resolvePendingEvent`) and `enrollCollege`
- `js/crime.js` (after actions.js): `MISCHIEF` activities (group "Mischief"; success builds `stats.crime` "Street Smarts", getting caught builds `crime.record`), prison (`sendToPrison`, `yearPrison`, `PRISON_ACTIVITIES` with `prisonOnly`, and activities flagged `prison` stay allowed inside), `crime_entry` event, `canEnterCrime`, `goStraight`, crime events pushed into `EVENTS`/`EVENTS_BY_ID`
- `js/registry.js` (Phase 1): the registries. `registerSystem({id, order, init, migrate, year, heir})` runs yearly hooks (`runHook`); `registerTab` adds bottom-nav tabs (`EXTRA_TABS`); `registerStatus` adds Life-tab lines; `defineActionGroup` sets category caps, tracked in `s.groupUsed`. Base tab orders: Life 10, Actions 20, People 30, Work 40, More 90
- `js/actions.js`: action categories and their options, `personActions`/`doPersonAction`, `applyForJob`, `careerAction`. Each option can be used once per year via `s.used`
- `js/actions_more.js` (Phase 2): the extra 37 options in the existing categories
- `js/law.js` (Phase 3): state `person.law` = `{heat, offenses, probation, lawyer, case}`, court tiers, lawyers, pleas, probation, petty crime, the Law tab. The end of an investigation (`mobArrest`) becomes a tier 3 court case
- `js/school.js`: state `p.school`, the School tab, school choice at 5, 11 and 14 (`choose_school`), subjects, clubs, `SCHOOL_ACTIONS` (3 a year), report cards. Overall grades stay in `p.education.grades`
- `js/lifestyle.js` (Phase 4): hobbies (`startHobby`, levels, hobby-locked careers via `meetsJobRequirements`), health conditions (`CONDITIONS_BY_ID`, `fullCheckup`, `treatCondition`, `treatmentCost`), insurance (`setInsurance`), Lifestyle tab
- `js/love.js` (Phase 5): partner traits, date types, trust and passion, love decay by stage, grudges, favors, affairs, family time
- `js/money.js`: bank, credit score (missed payments set `p.flags.shortfall`), loans, the yearly budget
- `js/legacy.js` (Phase 7): life goals (set at 16), will, legacy score, legacy actions, This Year panel, death-screen score breakdown
- `js/icons.js` (made by `docs/build/tools/icons.py` from `icon_map.txt` and Lucide's drawings; the data names icons by emoji, `px(emoji)` draws them, and an emoji in a text is a bug: add new ones to the map and run the tool)
- `js/shell.js`: `px`, `glyph(name)`, `iconFor(text)` (picks an icon by words, add to `ICON_WORDS`), autoplay, toasts, celebrations (any `milestone` log line), save slots, journal
- `js/ui.js`: `render()`; Home (`TAB = 'life'`) and pages over it. `HUBS` holds the umbrellas and their groups, `TAB` is a screen id or `hub_<id>` (`uiHub`, `uiUp`); a new screen needs `registerTab`, a place in `HUBS`, `TAB_ICONS`, `SUMMARY` and perhaps `WAITING`. `TAB_NAMES` is what the player reads; ids keep their old names. `ACT_SETS` groups the action groups into four tiles. `foldCards()` folds long pages (`window.UNFOLD` opens all, for the play tests). Creation screen (`MAKE`), event popup, death screen. Theme variables in `css/theme.css`, font in `fonts/`
- `js/popups.js` (`registerPopup`, `registerAct`, `runAct`), `js/avatar.js` (soft vector portraits)
- `js/clubs.js` (`CLUB_ACTS`, `clubXp`, `headStart` for hustles, `TAB_NEEDS`: why a screen is locked), `js/college.js`, `js/events_young.js`, `js/talk.js`, `js/careers_data.js`, `js/economy.js`, `js/work.js`, `js/specialisms.js`, `js/property.js`, `js/business_data.js`, `js/business.js`, `js/business_more.js` (34 more kinds), `js/corporate.js`, `js/boardroom.js` (`person.sales`, `SNAGS`, `ROUNDS`, `PREP`, `b.pub`, `corp_ipo`, `CORP_MOVES`, `corpEq`: value less debt, `corp.fresh`), `js/hustles_data.js`, `js/hustles.js`, `js/estate.js` (property company and housing development, rent roll, own landlord), `js/milestones.js`, `js/dynasty.js` (`continueAsHeir`, `inheritance`, `heirCut` for systems that hand things down, will, trust, funeral), `js/fortune.js` (`s.house`, which belongs to the family and passes on; `deed`, `dread`, `scandal` change standing; `houseTier`, `fearTier`), `js/children.js` (`n.kid`, `ensureKid`, `RAISING`, `PERSON_EXTRA_HOOKS`, `PEOPLE_TOOL_HOOKS`, `YEAR_END_HOOKS`), `js/workplace.js` + `js/workplace_data.js` (`job.chief`, `W(field, ...)` situations, leave, service pensions), `js/jobhunt.js` (the Career tabs, `carryLevel` and `FIELD_KIN`: what your past is worth elsewhere, `HUNTS`, `person.offers`, `GIGS`, gaming situations), `js/bizteam.js` (after business.js: `b.team`, `bizWage`, `splitProfit` and `b.keep`, `BIZ_DECISIONS`, `b.ask`, `b.later`), `js/projects.js` (after hustles.js: `HIRED` openings, `h.open/yes/jobs/prizes`, `JOB_SCENARIOS`, `settleJobs`; `person.prod`, the house of your own), `js/stardom.js` (last before main.js: `h.mus`, `h.act`, `RECORDS`, `ROOMS`, `CASTING`, `STAR_MOMENTS`, `HUSTLE_PAGES` for a hustle's extra tab; it wraps `refreshOpenings`, `settleJobs` and `releaseWork`; check b42), `js/world.js` (`NEWS`, one a year, `worldCost`, `sectorWind`), `js/tax.js` (`ACCOUNTANTS`, `TAX_STYLES`, `yearTax`), `js/banking.js` (after invest.js: `bankHeld`, `coverShort`, cards, terms, brokers, `person.shorts`; typed amounts use `amountBox` and `amountTyped`), `js/invest.js` (`ASSETS`, `s.market`, `person.port`, `person.books`), `js/things.js` (`SHOPS`, `CARS`, `PETS`, `styleOf`), `js/courtship.js` (`dateAge` is the only place that decides who may be paired: under 18 only with their own age, adults only with adults; `prospects`, `court_*` acts, `L` events), `js/fame.js` (`PLATFORMS`, `SOCIAL_ACTS`, `fameNow`; `PLATFORM_AGE` keeps the adult site 18+ and hidden from children), `js/travel.js` (`COUNTRIES`, `TRIPS`, `TRIP_TWISTS`; ids such as `velia` are old names; the places are real), `js/underworld.js` (`person.under`, `person.inside`, `TARGETS`, `JOB_SCENES`, `INSIDE_ACTS`; crime text never explains how anything is really done), `js/mob.js` (after underworld.js: `person.mob` = dirty money, `out` the outfit, `men`, `rackets`, `gangs`, `turf`, `probe`; `dirtyCash`, `takeDirty`, `mobPay`, `racketTake`, `mobPower`, `mobRank`; check b41) with `js/mob_data.js` (`GIGS_MOB`, `RACKETS`, `ORDERS`, `MOB_ASK`), `js/events_life.js` (`V(...)` adult events, `WORLD_EVENTS`), `js/drama.js` (`X(...)` big events, `LATER` consequences in `person.after`, `person.stakes`), `js/living.js` (`LIVING`, cars on credit, `payLine`), `js/bizsafe.js` (`billsDue`, `biz_trouble`, `rememberBiz`, `person.bizPast`; also the `study_clash` event), `js/daily.js` (Hobbies tab, `ROUTINE` for diet, exercise and sleep, `person.routine`), `js/willtrust.js` (Law: Will and trust; `trustOf`, `heir_set`, `gift_kin`, `lifeCover`; the rules stay in `js/dynasty.js`), `js/officestaff.js` (`staffOf`, `ceoYear`, `hasDoctor`; paid from the office's money), `js/manager.js` (`VISIONS`, `b.vision`, `managerYear`, `runsItself`, `b.report`; runs before the office's chief executive), `js/board.js` (Boardroom tab: `CONTROL_AT`, `seatsAt`, `controls`, `boardRuns`, `DIRECTIONS`, `MOTIONS`, `b.board`, `b.dir`; it wraps the business acts so that they are shut without control, and `withHands` opens them for whoever runs the company), `js/brands.js` (`BRANDS`, `DEALS`, `cross_all`, `renderFame` in four tabs), `js/traits.js` (`TRAITS`, `LEVELS`, `GUIDE`, `sound`; pass the stat's name as the third argument of `statCheck` so traits count), `js/sport.js` (`person.sport`, `SPORTS`, `SPORT_MOMENTS`, `settleSeason`, `sportPay`, `isPro`; six sports on one engine, unplayed seasons settle at year end), `js/sportlife.js` (`SPORT_SHARED` moments, `finishTable`, contract talks and transfers, `onlyHustle`: one active hustle, `study_how`: nights, online or resign), `js/royal.js` (`s.crown` belongs to the country, `person.royal`, `DUTIES`, `ROYAL_EVENTS`; only people born to it can reign) (see README for what each holds; `index.html` has the load order)
- `js/wiki.js` (before main.js): How to play and the "?"
- `js/feedback.js` (before main.js): `feedbackReport` (no names in it), `keepError` (last five errors in localStorage), Menu > Send feedback; nothing is sent by the game (check b47)
- `js/main.js`: `ui*` click handlers and boot. Every action autosaves

Conventions:
- **Merged is not live.** Keep `.nojekyll` (Jekyll fails on `{{` in the docs), and after each merge check that the newest entry of `gh api repos/sayanrup/Mafia_Life/deployments` has the merged commit and status `success`.
- Run `python3 docs/build/tools/names.py` after adding a file: all of `js/` shares one global scope, and a second `registerAct` or `registerPopup` with the same id silently replaces the first.
- Actions return `{ok, text}`, and the text shows as the dismissible `G.banner`.
- Real companies (`REAL_CORPS` in `js/corporate.js`, `SHARES`) are never robbed, never collapse and get no scandal text; their bosses are invented. Thefts use invented names (Pell Bank).
- Pending event text and labels are resolved to strings when the event is created, so the state stays JSON-serializable. Keep functions out of saved state.
- When you add state fields, add defaults in `migrate()` so old saves keep loading.
- Use they/them or role words in prose about NPCs ("your mother", "your partner") rather than guessing pronouns from a name.

## Owner preferences and workflow

- Mobile-first (test at a 390x844 viewport). The bottom bar has icons with labels.
- Before committing, play the game in Playwright: walk through the real UI and simulate many random full lives, and require 0 console errors. Look at the screenshots.
- Dev branch: `claude/underworld-gangster-rpg-hbbtrz`. Open a draft PR to `main`. The owner says "merge to main" to ship; merges are squash merges. After a merge, restart the branch from `main`.
- No CI is configured on the repo.
- Keep README.md up to date with features when they change.

## History so far

| PR | What shipped |
| --- | --- |
| #46 | The life sim core loop (stages, stats, Age Up, events, activities, people, school, jobs, death, heir); the mafia game moved to `legacy/` |
| #47 | Renamed to Second Chance; the mafia game merged in as the crime career (iframe + `embed.js`); childhood mischief, criminal record, prison |
| #48 | `docs/DESIGN.md` and the 7 Haiku build prompts in `docs/haiku/` (docs only, no code changes) |
| #49 | The 7 phases built: registries, 37 more actions, law, hobbies and health, love, money, legacy |
| #50 | Smarts fix (IQ sets learning speed), the School tab, `docs/v2/` plan |
| #51 | `docs/build/` prompts, generator and play tests; Verdant findings for ages 18 to 50 |
| #52 | The 8 build phases applied |
| #53 | Career audit fixes, one press a year, stocking up, choosing tenants, `docs/next/PLAN.md` |
| #54 | The interface rebuilt to match Verdant's layout and look |
| #55 | Property company, housing development, leases, rent roll, own landlord (`js/estate.js`) |
| #56 | 100 milestones, will, inheritance tax, trust, wider heirs, funeral, timeline, bankruptcy (`js/dynasty.js`, `js/milestones.js`) |
| #57 | The House (`js/fortune.js`), raising children and old parents (`js/children.js`) |
| #58 | Workplace: bosses, first weeks, 80 situations, leave, service pensions, after work (`js/workplace.js`) |
| #59 | Investing (`js/invest.js`) |
| #60 | Shop, garage, licences and pets (`js/things.js`) |
| #61 | Dating, engagement, weddings, separation (`js/courtship.js`); age rules for pairing |
| #62 | Social accounts and fame (`js/fame.js`), trips, languages, living abroad (`js/travel.js`) |
| #63 | The streets: rungs, jobs, crew, contacts, prison (`js/underworld.js`); mafia game restyled (`legacy/css/embed.css`) |
| #64 | 43 adult life events and 8 world events (`js/events_life.js`) |
| #65 | Traits, birth story, difficulty, hints, sounds (`js/traits.js`); home fits short phones |
| #66 | Sports careers: six sports, seasons, offers, coaching (`js/sport.js`) |
| #67 | The crown: a royal house to be born into, marry into, inherit or lose (`js/royal.js`); `docs/build/tools/names.py` |
| #68 | `.nojekyll`: every GitHub Pages build from #51 to #67 had failed, so the live site was stuck at #50 |
| #69 | Owner's list 1: free exercise and hobbies early, club activities (`js/clubs.js`), locked menu, no hustle cap, paid buskers |
| #70 | Owner's list 2 and 3: Career tabs, offers at your level, job hunting, evening work, gaming (`js/jobhunt.js`); auditions, parallel projects, prizes, production houses (`js/projects.js`). Owner's list 17, 18, 21 to 23: business people, decisions, pay-outs, stock (`js/bizteam.js`); Move in; matches under People |
| #71 | Owner's list 6, 8, 11, 20, 24: social media with real names, tax (`js/tax.js`), yearly world events (`js/world.js`), bank and investing (`js/banking.js`), typed amounts |
| #72 | Owner's list 26 to 29: sport contracts, transfers and tables (`js/sportlife.js`), pro gaming hustle, one of each kind of work, study with a job, Rent out |
| #73 | Owner's list 19, 32 to 35: 50 big events and stakes (`js/drama.js`), lifestyle, car credit, yearly pay line (`js/living.js`), faster fame and monetisation; real names, companies without a limit; 60 kinds of business (`js/business_more.js`); buying businesses, investors, going public, board seats, buyouts, mergers (`js/boardroom.js`) |
| #74 | Owner's second list: faster fame, businesses in trouble (`js/bizsafe.js`), night or online study with a job, Hobbies and Lifestyle tabs (`js/daily.js`), Will and trust (`js/willtrust.js`); family office staff (`js/officestaff.js`), brand deals and cross-promotion (`js/brands.js`) |
| #75 | Business managers take decisions and stock up by skill; you give the vision (`js/manager.js`) |
| #76 | Boardroom tab: shares kept at an IPO, 7 seats, direction and yearly decisions, buying up to 49% (`js/board.js`) |
| #77 | Design language: taupe, Inter only, flat buttons (`css/theme.css`, check b39); Bitcoin and other coins open to beginners |
| #78 | Our own shell: nested umbrellas in a sliding bar, a home that never scrolls, folding pages, drawn icons and portraits (`js/icons.js`, check b40) |
| #79 | Organised crime inside the main game: gigs, the outfit, turf, rackets, clean money (`js/mob.js`, `js/mob_data.js`, check b41); the iframe is gone |
| #80 | Acting and music in depth: records, labels, rooms, casting boards, credits, yearly moments (`js/stardom.js`, check b42); hustle cards in tabs |
| #81 | Dating app with stats, age ranges and a line of your own, prenups with terms (`js/courtship.js`, check b43); every popup closes; Family and friends starts open |
| #82 | Rents shown everywhere, following the area and every renovation; 7 more upgrades; property buttons under their row (check b44) |
| #83 | How to play wiki in the menu, a "?" on every screen, popup and word (`js/wiki.js`, check b45); plain names in crime |
| #84 | Plain wording for every option; health recovers, so ordinary lives last longer (check b46); `docs/next/COMPARE.md` |
| #85 | Menu > Send feedback: a report the player copies, nothing sent (`js/feedback.js`, check b47); `docs/FEEDBACK.md` |

## Autonomous mode (owner's instruction, 25 Dec 2026)

Build one section at a time from `docs/next/PLAN.md`, with Verdant as the benchmark. After each: run the checks, open a PR, merge it, start the next. No need to ask in between.

## Owner's list after playing (25 Dec 2026)

Built in nine groups. **No cap on hustles** (it replaces decision 9): burnout and a 60-hour week are the limits.

1. Free exercise early, free hobbies from 6, club activities, every screen on the menu with a lock, no hustle cap, buskers are paid
2. One Career screen with sub-tabs (full time, part time, hustles), job offers that match your level and skills, job hunting and switching for more pay and stress, a gaming career
3. Hustles in depth: several auditions a year, each with its own criteria, up to three projects at once, long-running series, your own production house as a business; the same depth for the others
4. Real social media names, posting for every account and special posts for some, cross-promotion, an 18+ subscription site that is never explicit
5. Tax: file yourself or pay an accountant, a firm, a CA or a Big Four, each with its own risk
6. A different world event every year that moves the economy, modelled on the last 30 years
7. Running a business: hire crew and interns, train, raise, promote, appoint a manager from the team at a wage that fits the size, invest any amount, choose how much profit to reinvest and how much to pay out by your share, a Decisions tab with an event for every business every year, and one to five things to stock for every business
8. 50 deeper life events with short and long effects (parents divorce, an affair, a friend who needs money, a fire, a car accident, an illness, a relative who wants a loan for 10%, which joins your investments)
9. Bank and investing compared with Verdant and filled in
10. App matches under People; Move in from the property list and when buying
11. Any amount can be typed in every investment
12. At most one full-time job or sports contract, one part-time job and one active hustle at a time (others go on hold; no limit on how many are tried). Pro gaming is a hustle too
13. Sport works like a job (raises, contract talks, transfers), 20 season scenarios, a place in the league at the end
14. Studying with a full-time job means night or online classes, or resigning
15. Rent out and Choose tenant buttons on the property list
16. Companies and businesses have no cap on size, sales or worth
17. **Real names wherever possible** (companies, brands, coins, cities, countries, universities, awards, world events). Not real people, and no invented scandals about real companies, because the site is public
18. Vehicles on credit; every income shown per year; a choice of lifestyle; about a million followers in five years of work, with pay that is turned on
19. At least 50 kinds of business, each with 5 to 10 things of its own to do every year (`moreFor` and `biz` in `js/business_more.js`)
20. Corporate world, going public and buying businesses in Verdant's depth (`js/boardroom.js`)
21. An average player who posts three things a year reaches about a million followers in five years (`js/fame.js`; checked in b29)
22. A business never disappears without being asked about and listed: whatever removes one must call `rememberBiz`
23. With a full-time job, only night or online study is offered, and studying never removes a job
24. Home has Hobbies (two at a time) and Lifestyle (spending, diet, exercise, sleep, health); Law has Will and trust
25. The family office can hire a chief executive (takes business decisions, only if chosen, and per business), an accountant and a family doctor
26. Fame has brand deals, collabs and sending followers from one account to the others
27. A business manager takes the decisions and stocks up according to skill; the player only gives the vision: growth, steady or ready for an IPO (`js/manager.js`)
28. Boardroom tab: choose how much to keep at an IPO; 49% or more is 4 of 7 seats and control of direction (growth, stable, dividend heavy) and yearly decisions; with less you only vote; shares can be bought there up to 49% (`js/board.js`)
29. Differentiate from Verdant, starting with the design language: taupe, Inter, new buttons
30. Our own shell (26 Dec 2026): compact, little scrolling, few loose buttons, no size buttons; **nest and sub-group navigation as much as possible** under the umbrellas Life, People, Education, Work, Money and Legacy, with Crime and Royal joining the sliding bar when unlocked; line icons, not pixels
31. **No switching to a second game**: crime is gigs, an outfit, rackets, turf and clean money in the main game's own screens, like Business and Work (cues from CoreLife, corelifesim.com, which the cloud environment can reach)
32. Acting and music with CoreLife's features added to ours: film, series and extra boards, genres, seasons, set moments; labels or independent, singles, EPs, albums, features, videos, concerts by venue
33. Family and friends keeps every section open from the start (`ALWAYS_OPEN` in `js/ui.js`); other long pages fold
34. **Every popup has a close button.** `close: null` marks a scene: it shows "Leave it", and `POPUP_LEAVE[id]` in `js/popups.js` says what walking out costs. Life events (`#modal-root`) still need an answer
35. Dating app shows stats (`ensureDateStats`), takes several age ranges (`AGE_RANGES`, all 18 or over; `dateAge` still decides), and a prenup (`PAPERS`) is offered before the wedding
36. Property: show the rent everywhere (`rentPaid`, `rentRows`); rents follow the area each year (`rentIndex`, `yearAreaRent`), under a lease by `LEASE_STEP` at most; every renovation raises the rent at once (`finishReno`). Buttons that belong to a list row sit under it (`.with-btn`). Check b44
37. **Plain names.** Names and descriptions of options must say what they do; jokes belong in results and stories. Every screen, popup and word has a "?" with one or two plain lines (`js/wiki.js`: `WORDS`, `termDot`, `uiHelp`). The menu has How to play below Settings: `WIKI` articles, with tables read from the game's data. **When a rule or a screen changes, update its article**; a new screen must be in an article's `tabs`, and a new bar needs a word (check b45)
38. Plain wording for the whole game (26 Dec 2026): businesses, hustles, jobs, homes, cars, shops, traits, yearly questions, trips and popups were rewritten; the life events keep their tone. Health recovers by itself (`yearBody`), so an ordinary life lasts about 68 years and a careful one about 78 (check b46). `docs/next/COMPARE.md` lists what Verdant and CoreLife still have that we do not; **the owner has not chosen from it yet**
39. **Player feedback**: when the owner pastes comments, add them to `docs/FEEDBACK.md` (one row per problem, no usernames, the file is public), check each bug in the game, then fix or propose. Automatic tracking of players was not built: it needs a server, consent and a privacy notice, and the owner has to choose it

## The plan: docs/DESIGN.md and docs/haiku/

- **`docs/DESIGN.md` is the source of truth** for the final game. It has:
  - a feature catalog consolidated from Verdant Life Sim's wiki and changelog, plus a human tester's notes, with each feature marked Have, P1-P7 or Later
  - the final tabs and yearly loop
  - the merged crime path (section 5)
  - the registry architecture (section 6)
  - balance targets and the Later list
- The full Verdant breakdown is in the owner's Claude Doc "Verdant Life Sim: complete feature breakdown" (https://claude.ai/artifact/AUrJMnZGgXdUYo2FoGGxTY). verdantlifesim.com is reachable from the "Mafia_Life" cloud environment; its wiki data lives at `/js/wiki-data.js` and its changelog at `/js/changelog-data.js`.
- **`docs/haiku/`** holds 7 phase prompts for Claude Haiku (low effort), meant to be run in order, one per session, with `00_README.md` as the entry point. The phases:
  1. Foundation: `js/registry.js` with `registerSystem`, `registerTab`, `registerStatus` and `defineActionGroup`; Actions as category tiles with yearly caps; Creative and IQ; Space to age up; story filters
  2. 37 more actions (`js/actions_more.js`)
  3. The law system and merged crime path (`js/law.js`): heat, an offense list, court cases, lawyers, pleas, probation, petty crime, a Law tab; mafia arrests go to court
  4. Hobbies, health conditions, insurance, Lifestyle tab (`js/lifestyle.js`)
  5. Partner traits, trust, passion, dates, grudges, affairs (`js/love.js`)
  6. Bank, credit, loans, homes, mortgages, Money tab (`js/money.js`)
  7. Life goals, will, legacy score, This Year panel (`js/legacy.js`)
- **Status: all 7 phases are on `main`** (PR #49). They are finished; the current plan is `docs/v2/` (below).
- **How the prompts were made.** Each phase was implemented and tested in a scratch clone (snapshots p0 = 3d7d725, then p1-p7). A generator turned each snapshot diff into steps: whole files for new files, and FIND/REPLACE blocks widened until unique, with the line number where FIND starts at that moment. A verifier re-applied the markdown to a clean copy and checked for byte-identical output. Finally, a dress rehearsal applied all 7 prompts in sequence to a fresh copy of the repo and ran each phase's verify commands.
- **The generator scripts and snapshots were scratch-only and are not in the repo.** If the code on `main` changes before a phase is run, its FIND blocks may stop matching. Regenerate the prompts from new snapshots then; don't hand-edit them. The method is in `docs/haiku/00_README.md` section 8.
- **Checks.** `docs/haiku/smoke.js` takes a base URL, a fixture and an optional check file. It walks the real UI, opens every tab, runs 40 random lives and loads an old save; the phase checks are in `docs/haiku/checks/`. Its later-phase calls are guarded with `typeof`, so the same script works at every phase.

## docs/build/: applied

All 8 prompts are applied (one commit each) and each passes `verify.py`. They brought: new shell, birth to 18, college, 81 careers, property, 23 businesses, corporate world, 13 hustles, tax and balance.

- `docs/build/checks/` and `smoke.js` are the play tests; run `python3 docs/build/tools/verify.py 8`. It also checks files by checksum, so **once game code is changed again its file check will fail by design**; the play tests in `checks/` still apply (`node docs/build/smoke.js <url> docs/build/fixture_old_save.json docs/build/checks/all.js`). `docs/haiku/` checks are superseded by `checks/old/`.
- New screens use `registerPopup` / `registerAct` (`js/popups.js`), never inline handlers. Content is data: careers, businesses, hustles, young events and specialisms are one call each. Money you own is added through `NET_WORTH_HOOKS`, budget rows through `FLOW_HOOKS`.

## Next: docs/next/PLAN.md

Seven builds (housing development, legacy, Fortune, children, careers third pass, investing and things, fame/travel/events/crime) and 12 numbered decisions. **The owner approved every recommended option**, so all builds can go ahead, starting with housing development. It replaces the phase order in `docs/v2/`.

- **Rule from the owner: every option is one press a year.** Only stocking up is repeated, as five different lines (`BIZ_GOODS`).
- Careers: `CAREER_PATHS` links jobs, `startLevel` decides where you start, `promotionGate` guards the last two steps, `pace` is years per level, `course` is a trade course, `fast` is a graduate's start.
- The game code has changed since `docs/build/` was generated, so `verify.py` fails its file check. Use `docs/build/smoke.js` with `checks/bN.js` (b9 covers this pass) and `checks/old/`.
- When a balance check in `checks/b7.js` or `b8.js` fails, tune the numbers, not the check.

## Current plan: docs/v2/ (match Verdant's depth and layout)

The owner played the 7-phase build and said it was nowhere near Verdant. `docs/v2/` is the answer and replaces `docs/DESIGN.md` section 9 as the roadmap. `docs/v2/00_START_HERE.md` has the phase order, which model builds what, the message to paste, and the definition of done.

- `02_ARCHITECTURE.md` is the contract for screens, popups, look, writing and balance. `mockup.html` and `theme.css` are the target look.
- `phases/01_shell.md` to `17_expansions.md` are specs, not copy-paste scripts. Phases 1, 2, 3, 6, 10, 12 and 13 are covered by `docs/build/`.
- `04_VERDANT_18_TO_50.md` records what Verdant's jobs, businesses, hustles and property do.
- Copy Verdant's systems and flow, never its text, art, code or names.
- **Test behaviour, not only errors.** v1 passed every check while Smarts was stuck at an IQ cap for many characters.
- To open Verdant in Playwright, its login library (`cdn.jsdelivr.net`, blocked here) must be answered from a local copy of the `@supabase/supabase-js` npm package using `page.route`.

## Owner preferences (learned)

- **The look is our own now, and must differ from Verdant's** (owner, 26 Dec 2026; this replaces the earlier wish to match it): a taupe colour scheme, Inter as the only typeface, no italics, no capitals or wide tracking, generous spacing, flat soft buttons with an arrow on options and a solid dark primary. Everything comes from the tokens at the top of `css/theme.css`. `docs/build/checks/b39.js` guards it (contrast, typeface, tap sizes). The flow is our own too since PR #78 (umbrellas, nested lists, folding sections; checks b10 and b40). `docs/v2/mockup.html` and its `theme.css` show the old look.
- Pictures go through `pictureClass` (shared style rules). Do not put `<img>` data addresses in screens: thousands of redraws stall the browser.
- Wants depth comparable to Verdant Life Sim, with organised crime as a deep path inside the same screens.
- Values planning quality highly. For big work they ask for a detailed plan first, then execution. They use cheaper models (Haiku) to execute prompts written by a stronger model, and expect zero-error, fully verified instructions.
- Plain status updates; "merge to main" (or "merge"/"live it") means squash-merge the open PR.

Open questions the owner hasn't answered yet: real-world vs fictional setting, tone.
