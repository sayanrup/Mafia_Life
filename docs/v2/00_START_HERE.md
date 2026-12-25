# Second Chance v2: start here

> **Build from [`docs/build/`](../build/00_START_HERE.md) first.** It holds copy-exact prompts for the shell, birth to 18, college, careers, property, business, the corporate world and hustles. The specs below for phases 1, 2, 3, 6, 10, 12 and 13 are covered there. The others (more events, birth, love and children, fame, investing, vehicles and pets, travel, crime, legacy, expansions) are what comes after, and need prompts of their own.

The goal of v2 is a life sim that plays as deep as Verdant, with our own look, writing and code, and the mafia game as a crime path nobody else has.

v1 had many systems but felt thin. Playing Verdant showed why:

| What Verdant does | What v1 did | v2 rule |
| --- | --- | --- |
| The story and Age Up are the centre. Menus open underneath. | Nine flat tabs that replace each other | One home screen that never goes away |
| Every tap opens a small scene with options | One button, one stat change | Every action opens a popup with 2 or more options |
| Each option shows its effects and why it is locked | Effects were hidden | Effects, cost and lock reason on every option |
| Menus grow with age: 2 tiles at birth, 7 at 8, 21 at 18 | Same menus at most ages | Every system declares its ages |
| Big life moments are chains (exams, college, funding, field, degree) | One popup | Milestones are multi-step |
| Talking to people has moods, replies and follow-ups | "Chat: +3" | Conversations, from phase 2 |

## Files

| File | Read it when |
| --- | --- |
| `01_VERDANT_TEARDOWN.md` | You want to know what a Verdant screen does. Reference only. |
| `02_ARCHITECTURE.md` | **Every session, before any code** |
| `04_VERDANT_18_TO_50.md` | What Verdant's jobs, businesses, hustles and property do, from playing to 50 |
| `03_FEATURE_MATRIX.md` | You want to know which phase owns a feature |
| `mockup.html`, `theme.css` | **Every session with UI work.** The approved look. |
| `phases/*.md` | One per build session |

Open the mockup with `python3 -m http.server 8930`, then `http://localhost:8930/docs/v2/mockup.html?view=life`. Views: `life`, `school`, `everything`, `study`, `choice`, `person`. Add `&theme=dark` for dark.

## Phases, in order

| # | File | Builds | Model |
| --- | --- | --- | --- |
| 1 | `01_shell.md` | New look, home screen, hubs, Everything menu, popup engine | Sonnet |
| 2 | `02_people.md` | Profiles, conversations, social energy | Sonnet |
| 3 | `03_school.md` | Exams, electives, college applications, funding, postgraduate | Sonnet |
| 4 | `04_events.md` | Story engine and 200 more events | Sonnet for the engine, Haiku for each event batch |
| 5 | `05_birth.md` | Character creator, avatar, countries, eras, traits | Sonnet |
| 6 | `06_careers.md` | 60 careers, internships, interviews, economy, colleagues | Sonnet for systems, Haiku for the career table |
| 7 | `07_love.md` | Prospects, dating app, weddings, pregnancy, raising children | Sonnet |
| 8 | `08_fame.md` | Social media, content, fame | Haiku |
| 9 | `09_money.md` | Finance statement, bank, taxes, stocks | Sonnet |
| 10 | `10_home.md` | Property market, renovations, home life | Haiku |
| 11 | `11_things.md` | Mall, vehicles, style, pets | Haiku |
| 12 | `12_hustles.md` | Six hustles with their own panels | Sonnet |
| 13 | `13_business.md` | Ten business types | Sonnet |
| 14 | `14_world.md` | Travel, emigrating, world events | Haiku |
| 15 | `15_crime.md` | The full crime ladder into the mafia game | Sonnet |
| 16 | `16_legacy.md` | 100 milestones, timeline, trusts, family standing | Haiku |
| 17 | `17_expansions.md` | Sports, royalty, secret society, farm, hedge fund | Sonnet, one session each |

Phases 1 to 4 change how the game feels the most. Play it after phase 4 before going on.

These are **specs, not copy-paste scripts**. They fix the rules, numbers, state, names and checks, and the builder writes the code. That is why most of them name Sonnet. Haiku is fine where the work is mostly filling in tables.

## The message to paste into each session

```text
Build phase N of Second Chance v2.

1. Read CLAUDE.md, docs/v2/00_START_HERE.md, docs/v2/02_ARCHITECTURE.md and
   docs/v2/phases/NN_name.md in full.
2. Open docs/v2/mockup.html in Playwright at 390x844 and look at the screenshot.
3. Build everything in the phase file. Use the names, numbers and state shapes
   it gives. If it is silent on something, choose the simplest option that fits
   02_ARCHITECTURE.md, and list that choice in your final message.
4. Write docs/v2/checks/pN.js with every item under "Checks", then run the
   commands in 00_START_HERE.md section "Definition of done".
5. Take screenshots of every new screen and popup at 390x844 and 1280x800.
   Look at them. Compare them with the mockup and fix what looks worse.
6. Commit, push and open a draft PR. Do not merge.
```

## Definition of done (every phase)

Run from the repository root:

```bash
for f in js/*.js legacy/js/embed.js; do node --check "$f"; done
python3 -m http.server 8930 > /tmp/sc.log 2>&1 &
node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/school.js
node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/v2/checks/pN.js
```

Then all of these must be true:

1. No `FAIL:` lines and `Console errors: 0 []`.
2. Checks from earlier phases still pass.
3. The old save still loads, and so does a save made just before this phase.
4. **The feel test.** Play one life by hand from birth to 25, or to the age this phase covers. Write down each year where there was nothing worth doing. Fix those years.
5. **The feedback test.** Every button either opens something or shows what changed. No action ends in silence.
6. **The lock test.** Everything unavailable says why ("Needs Smarts 55. You have 48.").
7. No horizontal page scroll at 390 wide. Every tap target is at least 44px high.
8. `README.md` and the code layout in `CLAUDE.md` describe the new files.

Item 4 matters most. v1 passed every automated check and still had a stat that never moved.

## Rules on copying

Mechanics, structure and flow may match Verdant. These must be ours:

- **Words.** Write every event, description and label fresh. Never paste text from Verdant, its wiki or our teardown quotes.
- **Art.** Use emoji and our own SVG. No Verdant icons, portraits or images.
- **Code.** Never read or reuse Verdant's source.
- **Names.** No "Verdant", and no fictional business, school or person names taken from it.
- **Real brands.** Use invented ones, for example "Pixly", not a real social network.

Left out on purpose: paid adult-content work, any "end your life" action, real political figures, and purchases. Verdant sells God Mode; ours can be a free sandbox switch in Settings (phase 16).
