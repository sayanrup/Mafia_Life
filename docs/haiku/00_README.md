# Build prompts for Claude Haiku: start here

This folder turns Second Chance into the game described in `docs/DESIGN.md`, in 7 phases. Each phase is one prompt file that a small model (Claude Haiku, low effort) can follow mechanically: every step is either "create this file with exactly this content" or "replace this exact text with this exact text", with the line number where the text sits at that moment.

**Every phase was built and tested before it was written down.** The prompts were generated from the tested code, then re-applied from scratch to a clean copy of the repository. The result was byte-for-byte identical, and all verification checks passed after each phase. If every step is followed exactly, the result is the tested code.

---

## 1. The phases

| Phase | File | What it builds | Steps | New file |
| --- | --- | --- | --- | --- |
| 1 | `01_foundation.md` | Registries and yearly hooks, Actions tab as category tiles with yearly limits, Creative stat, IQ cap, Space/Enter to age up, life-story filters, tab renames | 28 | `js/registry.js` |
| 2 | `02_actions.md` | 37 new action options: Study, Exercise, Mind & Wellbeing, Socialise, Self-Care, Chores, Volunteer | 4 | `js/actions_more.js` |
| 3 | `03_law.md` | Law system and merged crime path: heat, record, courts, lawyers, plea deals, probation, petty crime, Law tab, mafia arrests go to court | 9 | `js/law.js` |
| 4 | `04_lifestyle.md` | Hobbies, health conditions, insurance, Lifestyle tab, hobby-locked careers | 7 | `js/lifestyle.js` |
| 5 | `05_love.md` | Partner traits, trust, passion, date types, love decay by stage, grudges, favors, affairs, family time | 9 | `js/love.js` |
| 6 | `06_money.md` | Bank, credit score, loans, homes with mortgages, renting out, inherited homes, Money tab | 6 | `js/money.js` |
| 7 | `07_legacy.md` | Life goals, will, legacy score, legacy actions, This Year panel, death-screen breakdown | 8 | `js/legacy.js` |

Run them **in order**. Each phase assumes the previous ones are finished and committed.

Support files used by the checks:

| File | Purpose |
| --- | --- |
| `smoke.js` | Plays the game in a headless browser: real UI walk-through, every tab, 40 random full lives, loading an old save, then the phase checks |
| `checks/p1.js` ... `checks/p7.js` | Phase-specific checks, run by `smoke.js` |
| `checks/all.js` | Runs all 7 phase checks (use after Phase 7) |
| `fixture_old_save.json` | A save written by the game before Phase 1, to prove old saves still load |

---

## 2. How to run a phase

Use a fresh Claude Code session for each phase, with the Haiku model and low effort. Paste this as the first message, changing the two phase references:

```text
You are applying a pre-tested build script to this repository.

1. Read docs/haiku/00_README.md sections 3 and 4.
2. Open docs/haiku/01_foundation.md and do every step in order, exactly as written:
   - "Create" steps: use the Write tool with the exact content shown.
   - "Edit" steps: use the Edit tool with old_string = the FIND block and
     new_string = the REPLACE block, copied exactly.
   Do not change anything else. Do not reformat, rename or improve code.
3. When all steps are done, run every command in "Verify this phase".
4. If a check fails, follow section 4 of the README. Do not commit until
   every check passes.
5. Commit with the message given at the end of the phase file.
```

For Phase 2, replace `01_foundation.md` with `02_actions.md`, and so on.

Phase 1 is the longest (28 steps, about 1,200 lines). If the session's context gets tight, it is fine to stop after any completed step and continue in a new session with: "Continue docs/haiku/01_foundation.md from Step 1.N. Run `git diff --stat` first to confirm steps 1.1 to 1.(N-1) are done."

---

## 3. Rules (apply to every phase)

1. **Work in the repository root**, the folder with `index.html`.
2. **Before starting a phase**, check:
   - `git status` shows no uncommitted changes (except an unfinished current phase you are resuming).
   - `git log --oneline -1` shows the commit message of the previous phase (no check needed before Phase 1).
   - `node -e "require('playwright')"` prints nothing, which means Playwright is available for the checks.
3. **Do steps in order, one at a time.** Do not skip, merge or reorder them.
4. **Copy exactly.** FIND and REPLACE blocks are whitespace-sensitive. Keep indentation (spaces, never tabs), blank lines, quotes and backticks exactly as shown. Copy only what is between the fence lines, never the fence lines themselves.
5. **The line number** in each Edit step is where FIND starts after all earlier steps of that phase are done. Use it to find the place, and use the FIND text itself as the real anchor.
6. **Never edit anything a step does not mention.** That includes formatting and "obvious fixes". The steps were tested as they are.
7. **Never touch `legacy/`** (the embedded mafia game) unless a step says so. No phase does.
8. **Do not commit a phase whose checks fail.**

---

## 4. When something goes wrong

| Symptom | Most likely cause | What to do |
| --- | --- | --- |
| Edit tool says FIND was not found | An earlier step was skipped, done twice, or whitespace differs | Read the file around the stated line. Compare it with the FIND block character by character. Run `git diff <file>` to see what earlier steps changed. Fix the earlier step, then retry. |
| Edit tool says FIND matches more than once | An earlier Edit step was applied twice | Run `git diff <file>`, find the duplicated block, remove the duplicate, retry |
| `node --check` prints an error | A Create or Edit was copied incompletely (often a missing closing brace or backtick) | Open the file at the reported line and compare it with the step that wrote that region |
| Smoke test prints `ReferenceError: X is not defined` | A `<script>` tag is missing or in the wrong place in `index.html` | Compare `index.html` with the expected order in section 5 |
| Smoke test prints `FAIL: ...` | A step's content differs from the prompt | The FAIL message names the feature. Re-check the steps that touched that feature, using `git diff`. |
| Smoke test hangs or the port is busy | An old server is still running | `pkill -f "http.server 8930"`, then start it again |
| `Cannot find module 'playwright'` | Playwright is not installed in this environment | Install it once (`npm i -g playwright` and `npx playwright install chromium`) or skip the smoke test and do the manual checks in section 6 |
| Everything is broken and unclear | Too many small differences | `git checkout -- . && git clean -fd js/`, then redo the phase from Step 1 |

To start a phase over cleanly: `git checkout -- .` and delete the phase's new file under `js/`. Committed earlier phases are not affected.

---

## 5. Expected `index.html` script order after each phase

```html
<script src="js/util.js"></script>
<script src="js/registry.js"></script>      <!-- Phase 1 -->
<script src="js/data.js"></script>
<script src="js/state.js"></script>
<script src="js/sim.js"></script>
<script src="js/events.js"></script>
<script src="js/actions.js"></script>
<script src="js/actions_more.js"></script>  <!-- Phase 2 -->
<script src="js/crime.js"></script>
<script src="js/law.js"></script>           <!-- Phase 3 -->
<script src="js/lifestyle.js"></script>     <!-- Phase 4 -->
<script src="js/love.js"></script>          <!-- Phase 5 -->
<script src="js/money.js"></script>         <!-- Phase 6 -->
<script src="js/legacy.js"></script>        <!-- Phase 7 -->
<script src="js/ui.js"></script>
<script src="js/main.js"></script>
```

After Phase N, only the tags up to Phase N exist.

---

## 6. Manual checks (if the smoke test cannot run)

Start the server (`python3 -m http.server 8930`), open `http://localhost:8930/` in a browser at phone width, open the developer console, and confirm there are no red errors.

| After phase | Check by hand |
| --- | --- |
| 1 | Start a random life. The bottom bar reads Life, Actions, People, Work, More. Actions shows tiles; Study allows 3 actions a year. Space ages up. At age 8 the story says your IQ. |
| 2 | Actions has Exercise, Mind & Wellbeing, Chores (age 4-15) and Volunteer tiles, each with several options |
| 3 | At 18, the Actions tab has a Crime tile. A failed crime shows a Court popup with Fight, Plea and Hire-a-lawyer choices. A Law tab appears. |
| 4 | From age 8 there is a Lifestyle tab with hobbies, health and insurance. Freelance Artist jobs say they need the Painting hobby. |
| 5 | A partner's card shows a trait, Trust and Passion, and date buttons. The People tab has Family time and Friends night buttons. |
| 6 | From 16 there is a Money tab. At 18+ you can buy a home if you have the cash, and the Life tab says "In your own home". |
| 7 | At 16 a popup asks for your life goal. The Life tab has a This year panel. The death screen shows a Legacy Score breakdown. |

---

## 7. After Phase 7

1. Run the full check: `node docs/haiku/smoke.js http://localhost:8930 docs/haiku/fixture_old_save.json docs/haiku/checks/all.js`
2. Update the feature list in the top-level `README.md` (not part of the scripted phases).
3. The next systems (hustles, businesses, stocks, vehicles, travel, fame) are designed in `docs/DESIGN.md` section 9. They are not scripted yet.

---

## 8. How these prompts were made (for maintainers)

Each phase was implemented in a scratch copy of the repository and committed as a snapshot (p0 = `main` at commit 3d7d725, then p1 to p7). After each phase:

1. `node --check` on every file, the smoke test, and the phase checks all passed at that snapshot.
2. A generator turned the snapshot diff into steps. It widened each FIND block until it was unique in the file at that moment, and recorded the line number where it starts.
3. An independent verifier parsed the generated markdown the way a model reads it, applied it with exact-match Edit semantics to a clean copy of the previous snapshot, and confirmed the result was byte-identical to the tested snapshot.
4. A dress rehearsal applied all 7 prompts in sequence to a fresh copy of this repository and ran each phase's printed verify commands.

If the code on `main` changes before a phase is run, the FIND blocks for changed regions may no longer match. In that case, regenerate the prompts from a new set of snapshots rather than editing them by hand.
