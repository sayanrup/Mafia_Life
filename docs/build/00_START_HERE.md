# Build guide: birth to 50, careers, businesses, property

These eight prompts turn Second Chance into a game with Verdant's shape: one home screen, popups for every choice, a childhood that matters, 81 careers, 23 kinds of business, a property market, a corporate world and 13 hustles.

**Every line was built and tested before it was written down.** The prompts were generated from the working code, then applied to a fresh copy of the repository. All files came out byte for byte the same.

| Phase | File | Builds | Steps |
| --- | --- | --- | --- |
| 1 | `01_shell.md` | New look, home screen, bottom bar, Everything menu, popups, portraits | 31 |
| 2 | `02_growing_up.md` | 31 events from 3 to 17, conversations, electives, finals, college chain, postgraduate, certificates | 19 |
| 3 | `03_careers.md` | 81 careers, economy, interviews, internships, work life, 10 specialisms | 17 |
| 4 | `04_property.md` | Market, areas, letting, tenants, renovation, land, developments | 18 |
| 5 | `05_business.md` | 23 kinds of business with 97 moves and 69 upgrades | 6 |
| 6 | `06_corporate.md` | Buying, running and breaking up companies, going public | 3 |
| 7 | `07_hustles.md` | 13 hustles, elections, start-up funding | 5 |
| 8 | `08_together.md` | Tax, living costs, legacy score, balance | 8 |

Run them in order. The game works after every phase, so you can stop and play at any point.

---

## 1. The message to paste

Use a new Claude Code session for each phase, with Haiku on low effort. Change the two numbers.

```text
Apply a tested build script to this repository.

1. Read docs/build/00_START_HERE.md sections 2 and 3.
2. Open docs/build/01_shell.md and do every step in order, exactly as written.
   - "Create" and "Replace the whole of": use the Write tool with that content.
   - "Edit": use the Edit tool. old_string is the FIND block, new_string is
     the REPLACE WITH block. Copy both exactly.
   Read the prompt file in parts if it is long. Do not change, improve or
   reformat anything.
3. Run: python3 docs/build/tools/verify.py 1
   If a line says FAIL, follow section 3. Do not commit until all lines say OK.
4. Commit with the command at the end of the phase file, push, and open a
   draft pull request.
```

**A faster way.** `python3 docs/build/tools/apply.py 1` does the same steps in about a second, with the same rules as the Edit tool. The result is identical. Use it if you would rather not spend a session on copying, or to finish a phase that a model left half done (start from a clean checkout).

---

## 2. Rules

1. Work in the folder that has `index.html`.
2. Before a phase, `git status` must be clean and the phase before it must be committed.
3. Do the steps in order. Never skip, merge or reorder them.
4. Copy only what is between the `~~~~` lines, never those lines. Keep spaces, quotes and backticks.
5. The line number says where FIND starts at that moment. The FIND text is the real anchor.
6. A Create step is one Write call with the whole file. Do not split it or shorten it, and never write "rest unchanged".
7. Change nothing that a step does not mention. Do not touch `legacy/` or `docs/`.

---

## 3. When something fails

| What you see | What it means | What to do |
| --- | --- | --- |
| Edit says FIND was not found | An earlier step was missed, or a space differs | Read the file near that line and compare |
| Edit says it matches more than once | A step was done twice | `git diff <file>`, then remove the copy |
| `differs from the prompt` | That file is not an exact copy | Redo the steps for that file only: `git checkout <file>` (or delete it if it is new), then its steps again |
| `should not be there` | A file was made that no step asked for | Delete it |
| `Cannot find module 'playwright'` | The play tests cannot run here | Run `verify.py N --files`. If the files match, the code is the tested code |
| Too many problems | | `git checkout -- . && git clean -fd js css`, then start the phase again |

---

## 4. What the play tests do

`verify.py` compares every file with a checksum, checks the syntax, and then plays:

- `smoke.js`: clicks through the real screens, opens every one, plays 40 random lives with random choices in every popup, and loads a save from before all of this.
- `checks/bN.js`: what this phase promised. These test behaviour. For example, every career can be reached and worked to the top, a careful cafe owner makes money and a careless one goes under, and backing out of college changes nothing.
- `checks/old/`: everything the game could do before still works.

---

## 5. Making new prompts

If `main` changes before you run a phase, its FIND blocks may stop matching. Do not edit prompts by hand.

1. Build the change in a copy of the repository and test it.
2. Save one folder per phase, `0` to `N`, each with `index.html`, `js`, `css` and `legacy` as they are at that point.
3. Describe the phases in `tools/phases.json`.
4. Run `python3 docs/build/tools/make_prompts.py SNAPSHOTS docs/build`.
5. Prove it: apply every phase to a fresh clone with `apply.py` and run `verify.py`.

---

## 6. Adding more later

Most growth is now one line in a data file, which is ideal work for Haiku.

| To add | File | One line of |
| --- | --- | --- |
| A career | `js/careers_data.js` | `job(...)` |
| A kind of business | `js/business_data.js` | `biz(...)` |
| A hustle | `js/hustles_data.js` | `hustle(...)` |
| A childhood event | `js/events_young.js` | `young(...)` |
| Something a person says | `js/talk.js` | `O(...)` |
| A kind of property or renovation | `js/property.js` | a row in the table |
| A specialism | `js/specialisms.js` | `spec(...)` |

What is still to come is in `docs/v2/03_FEATURE_MATRIX.md`.
