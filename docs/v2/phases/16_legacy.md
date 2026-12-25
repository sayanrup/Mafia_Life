# Phase 16: legacy, balance and polish

**Model:** Haiku. **Needs:** 1-15. **Extends:** `js/legacy.js`. **New file:** `js/milestones.js`.

**Milestones: 100**, worth 20-500 points, checked once a year and after key actions. Twelve each for family, love, school, career, money, health and long life, creative, travel, and crime; the other four are rare. The Legacy screen shows achieved ones, near misses with progress, and how many are hidden. Unlocking shows a small card, not a popup.

**Life goals.** At 13, 18 and 40, pick one of three that suit your life so far. 30 goals. Finishing one gives points and Happiness +10.

**Timeline.** One line per important year with a portrait at five ages, readable after death. "Share" makes an image from SVG on the device. Nothing is uploaded.

**Will.** Split by percent, homes and businesses by person, a message, a charity, a guardian for young children, funeral style. Contested when someone with closeness under 25 gets nothing.

**Trust fund** from $100,000: pays heirs at 18 and 25.

**The family.** Standing 0-1000 across generations from wealth, fame, reputation, deeds and convictions: unknown, known, respected, prominent, a dynasty, or for criminals: feared. Choose a motto and crest at Prominent. Standing affects birth, schools, invitations and police interest.

**Death.** Cause, a page of memories from the people who came, epitaph, score by part, best and worst year. Continue as a child, sibling, niece, nephew or grandchild.

**Sandbox** in Settings: set stats and cash freely, off by default. Marks the life so its score does not count.

## Polish

- Sound, off by default: six short sounds made with the Web Audio API.
- A first-life guide of five hints at the moment they matter, skippable.
- Three save slots, with export and import as a file.
- Rebalance to every target in `02_ARCHITECTURE.md` section 7 using 500 random lives, and record the numbers in `docs/v2/BALANCE.md`.
- Accessibility: whole life playable by keyboard, contrast 4.5:1 in both themes, works at 200% text size.

## Checks

- Each milestone can fire: a scripted state for every one.
- A will always gives out exactly 100%.
- Ten generations in a row load, save (under 4 MB) and play without errors.
- A year takes under 100 ms to simulate in Chromium.
