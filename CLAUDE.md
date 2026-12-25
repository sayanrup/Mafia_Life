# Project memory

## What this is

**Second Chance** (renamed from the placeholder "Lifelines"): a year-by-year life simulator (genre reference: life sims such as Life-Legacy; the owner's favorite is "Verdant Life Sim"). It's vanilla JS, HTML and CSS with no build step and no backend. It's served as a static site on GitHub Pages from `main` at https://sayanrup.github.io/Second_Chance/ (repo `sayanrup/Second_Chance`, renamed from `Mafia_Life`).

The repo started as **Underworld**, a mafia management game. That game was moved, unchanged, to `legacy/` (playable at `legacy/index.html`, with its own `underworld_*` save keys). Don't edit `legacy/` unless asked. It's kept so its crime systems can be ported later as an opt-in career.

## Code layout (root game)

Scripts load in this order from `index.html`, all as globals:

- `js/util.js`: `clamp`, `rand`, `chance`, `pick`, `weightedPick`, `fmtMoney`, `esc` (escape player-typed text before it goes into innerHTML), `statCheck`
- `js/data.js`: `STAGES`, `STAT_DEFS`, `CITIES`, `BACKGROUNDS`, names, `MAJORS`, `CAREERS` (3-level ladders), money constants
- `js/state.js`: global `G`, `newLife`, `makePerson`/`addPerson`, `log`, `adjust` (stat/money deltas), `adjustCloseness`, `parents`, `partnerOf`, save/load/`migrate` (key `secondchance_save_v1`; an old `lifelines_save_v1` save is adopted on load)
- `js/sim.js`: `ageUp(s)` runs school, work, money, body, people, `checkDeath`, milestones, `rollYearEvent`, `refreshJobBoard`. Also job helpers, `roleLabel`, `divorce`, `continueAsHeir`
- `js/events.js`: the `EVENTS` array (`{id, minAge, maxAge, once, cooldown, weight, cond, setup, title, text, choices[{label, effect(s, ctx) -> result text}]}`, where `milestone: true` means queued by the sim only), plus the engine (`setPendingEvent`, `rollYearEvent`, `resolvePendingEvent`) and `enrollCollege`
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
6. Crime as an opt-in career (port from `legacy/`)
7. Economy cycles, houses and cars, investing
8. Polish: themes, onboarding, optional AI narration (the legacy game has an OpenRouter narration module to reuse)

Open questions the owner hasn't answered yet: real-world vs fictional setting, tone, and what they liked most about Verdant Life Sim.
