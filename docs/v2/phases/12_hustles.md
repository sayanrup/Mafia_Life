# Phase 12: hustles

> Covered by build phase 7 in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet, one hustle per session after the first. **Needs:** 6, 8, 9. **New files:** `js/hustles.js`, then `js/hustle_*.js`.

A hustle is a calling next to or instead of a job. At most four in a lifetime. Weekly hours budget 60: full-time job 40, part-time 15, study 30, each hustle 10-35. Over budget: stress +6 per 10 hours.

```js
registerHustle({ id, name, icon, minAge, needs, entryCost, hours, legal, risk,
                 start(s), year(s, h), panel(s, h), actions: [] })
person.hustles = { active: [{ id, level, xp, state }], started: [] }
```

Shared parts: a panel with a level bar, this year's project, three actions a year, yearly results written as a story, a rival, eight events each, and a retirement option.

| Hustle | Needs | The loop | Peak |
| --- | --- | --- | --- |
| **Author** | Smarts 40 or Writing | Genre, plan, draft (1-3 years), edit, publisher or self-publish, reviews, sales, film rights | $5M a book, 0.5% |
| **Musician** | Creative 45 or Guitar | Songs, gigs, band members with traits, a deal or stay independent, album, tour | Stadiums |
| **Actor** | Looks or Creative 45 | Auditions (3 a year), roles, agent, theatre, screen or voice, awards | $15M a film |
| **Game maker** | Smarts 45 and Computing or Coding | Idea, scope, build, polish or crunch, launch, updates | One hit in 40 |
| **Start-up** | Smarts 50, $5,000 | Problem, product, users, funding rounds that dilute you, hire, sell or go public | $100M+, 1% |
| **Politician** | 21, reputation 45, $2,000 | Issues, campaign budget, debate (three answers), office ladder: council, mayor, congress, governor, president | President, under 0.5% |

Politics uses invented parties and issues only. Criminal links: a musician can be bankrolled by the mob, a politician can take bribes or be funded by your crew, a start-up can launder. Each raises heat and can surface in a scandal.

## Checks

- For each hustle, an automated player who always acts reaches level 3 in 10 years in 40-80% of lives, and the peak in the stated share.
- Median hustle income over 10 years is below a median job. The top 5% is far above.
- The fifth start is refused with a reason.
- Prison pauses hustles; writing still works inside.
- All money goes through the ledger.
