# Project memory

## What this is

**Second Chance** (renamed from the placeholder "Lifelines"): a year-by-year life simulator (genre reference: life sims such as Life-Legacy; the owner's favorite is "Verdant Life Sim"). It's vanilla JS, HTML and CSS with no build step and no backend. It's served as a static site on GitHub Pages from `main` at https://sayanrup.github.io/Second_Chance/ (repo `sayanrup/Second_Chance`, renamed from `Mafia_Life`).

The repo started as **Underworld**, a mafia management game. It lives in `legacy/` and is now **merged in as the crime career**. The life sim's Crime tab loads `legacy/index.html?embed=1` in an iframe.

- `legacy/js/embed.js` only activates in embed mode. It:
  - overrides `autosave` to hand state to `window.parent.CRIME_BRIDGE.onSave`
  - wraps `endTurn` so each turn uses one of 12 months per life year
  - boots from `CRIME_BRIDGE.getBoot()`, either loading saved state or calling `createNewGame` with a Street Smarts boost and an optional heir `inherit`
  - neutralizes the standalone save, load, reset and exit menus
- The life sim stores the mafia state at `G.person.crime.state`.
- Clean cash and health are synced both ways. Dirty cash stays in the mafia state.
- Outcomes come back as `state.meta.gameOverReason` and are handled in `handleCrimeOutcome` (`js/crime.js`):
  - `arrest`: prison, dirty cash seized
  - `death`: life death
  - `gangs`: 50/50 death or flee
  - `victory`: logged
- The mafia game keeps its own globals inside the iframe. Don't load legacy scripts into the root page, because names like `clamp`, `render` and `EVENTS` collide.

## Code layout (root game)

Scripts load in this order from `index.html`, all as globals:

- `js/util.js`: `clamp`, `rand`, `chance`, `pick`, `weightedPick`, `fmtMoney`, `esc` (escape player-typed text before it goes into innerHTML), `statCheck`
- `js/data.js`: `STAGES`, `STAT_DEFS`, `CITIES`, `BACKGROUNDS`, names, `MAJORS`, `CAREERS` (3-level ladders), money constants
- `js/state.js`: global `G`, `newLife`, `makePerson`/`addPerson`, `log`, `adjust` (stat/money deltas), `adjustCloseness`, `parents`, `partnerOf`, save/load/`migrate` (key `secondchance_save_v1`; an old `lifelines_save_v1` save is adopted on load)
- `js/sim.js`: `ageUp(s)` runs school, work, money, body, people, `checkDeath`, milestones, `rollYearEvent`, `refreshJobBoard`. Also job helpers, `roleLabel`, `divorce`, `continueAsHeir`
- `js/events.js`: the `EVENTS` array (`{id, minAge, maxAge, once, cooldown, weight, cond, setup, title, text, choices[{label, effect(s, ctx) -> result text}]}`, where `milestone: true` means queued by the sim only), plus the engine (`setPendingEvent`, `rollYearEvent`, `resolvePendingEvent`) and `enrollCollege`
- `js/crime.js` (after actions.js): `MISCHIEF` activities (group "Mischief"; success builds `stats.crime` "Street Smarts", getting caught builds `crime.record`), prison (`sendToPrison`, `yearPrison`, `PRISON_ACTIVITIES` with `prisonOnly`, and activities flagged `prison` stay allowed inside), `yearCrime` (resets `monthsLeft`; a pending arrest becomes prison), `CRIME_ORIGINS`/`crime_entry` event, `startCrimeCareer`, `goStraight`, `CRIME_BRIDGE` (exposed on `window`), crime events pushed into `EVENTS`/`EVENTS_BY_ID`
- `js/actions.js`: `ACTIVITIES`, `personActions`/`doPersonAction`, `applyForJob`, `careerAction`. Each action can be used once per year via `s.used`
- `js/ui.js`: `render()`; tabs are Life, Activities, People, Career, Settings; event modal; death screen
- `js/main.js`: `ui*` click handlers and boot. Every action autosaves

Conventions:
- Actions return `{ok, text}`, and the text shows as the dismissible `G.banner`.
- Pending event text and labels are resolved to strings when the event is created, so the state stays JSON-serializable. Keep functions out of saved state.
- When you add state fields, add defaults in `migrate()` so old saves keep loading.
- Use they/them or role words in prose about NPCs ("your mother", "your partner") rather than guessing pronouns from a name.

## Owner preferences and workflow

- Mobile-first (test at a 390x844 viewport). Bottom nav is a fixed bar of scrollable text labels with no icons; the owner explicitly prefers this style.
- Before committing, play the game in Playwright: walk through the real UI and simulate many random full lives, and require 0 console errors. Look at the screenshots.
- Dev branch: `claude/underworld-gangster-rpg-hbbtrz`. Open a draft PR to `main`. The owner says "merge to main" to ship; merges are squash merges. After a merge, restart the branch from `main`.
- No CI is configured on the repo.
- Keep README.md up to date with features when they change.

## Revamp roadmap

1. ~~Core loop: stages, stats, Age Up, events, activities, people, school and jobs, death, heir~~ (PR #46)
2. Deeper school and careers
3. Richer relationships and living NPCs (NPC goals, grudges, gossip)
4. Many more events (target 300+) and a "this year" attention panel
5. Legacy depth: traits, ambitions/life goals, achievements, life summary
6. ~~Crime as an opt-in career (embedded Underworld)~~
7. Economy cycles, houses and cars, investing
8. Polish: themes, onboarding, optional AI narration (the legacy game has an OpenRouter narration module to reuse)

Owner wants Verdant Life Sim style gameplay (https://verdantlifesim.com/play) folded in. That host was blocked by the session network policy at first, so its features haven't been surveyed yet.

Open questions the owner hasn't answered yet: real-world vs fictional setting, tone.
