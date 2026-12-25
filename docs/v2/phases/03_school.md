# Phase 3: school to graduation

> Covered by build phase 2 in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet. **Needs:** 1. **Extends:** `js/school.js`. **New file:** `js/college.js`.

Already built: School tab, school choice at 5, 11 and 14, eight subjects, focus subject, eight clubs, twelve school actions, report cards, GED.

## Add

1. **School days.** Each year in school, 45% chance of a school event from phase 4's school pool.
2. **Consequences.** Grade below 35 for a year: a warning letter. Two in a row: repeat the year, or move school. Three "caught" events in a year: suspension (grades -8, parents -8).
3. **Electives at 14.** English and Math are fixed. Pick four, one popup each: Biology, Chemistry, Physics, History, Geography, Art, Music, Drama, Computing, Business, Languages, PE. Chosen subjects replace the list in `person.school.subjects`.
4. **Match day.** Members of the sports team get one big match a year from 10: play it (three quick choices), watch, or just hear the score. Winning adds popularity and Fitness.
5. **Finals at 17.** The year before, choose a plan: steady revision, cram, tutor ($800), or wing it. Results list every subject with a letter. Pass is 40.
   - Subject score = mark x 0.7 + linked stat x 0.2 + plan (12, 6, 16, 0) + random -8 to 8.
   - Two or more fails: retake next year, or leave with what you have.
6. **What's next at 18**: a chain that commits only at the end.

## The college chain

| Step | Popup | Details |
| --- | --- | --- |
| 1 | What comes next? | College, trade school, work, gap year (add "enlist" when phase 6 adds the soldier career) |
| 2 | Choose a place | Table below. Shows your grade against its entry grade |
| 3 | Pay for it | Parents (if their wealth allows, up to 60% by closeness), scholarship (table below), loan for the rest |
| 4 | Field of study | Only fields your finals allow; locked ones say which subject is missing |
| 5 | Degree | Lists the careers it unlocks with top pay |
| 6 | Confirm | One summary, then enrol |

| Place | Years | Cost a year | Entry grade | Hiring bonus |
| --- | --- | --- | --- | --- |
| Community college | 2 | $4,000 | none | +0 |
| Trade school | 2 | $6,000 | none | +8 for trades |
| Online college | 3 | $7,000 | none | -3 |
| State university | 4 | $14,000 | 50 | +5 |
| City university | 4 | $24,000 | 68 | +10 |
| Old Quad University | 4 | $46,000 | 85 | +20 |

| Scholarship | Needs | Pays |
| --- | --- | --- |
| Merit | Grade 80 | 50% |
| Sports | Fitness 75 and sports team | 60% |
| Arts | Creative 75 and an arts club | 50% |
| Need-based | Family wealth under $20,000 and grade 55 | 70% |

## Fields and degrees (24)

| Field | Finals needed | Degrees |
| --- | --- | --- |
| Health | Biology, Chemistry | Medicine (pre-med), Nursing, Pharmacy, Psychology |
| Science | Any two sciences | Biology, Physics, Environmental Science |
| Engineering | Math 60, Physics | Mechanical, Civil, Aerospace |
| Computing | Math 50 | Computer Science, Cybersecurity, Data Science |
| Business | none | Business, Accounting, Finance, Economics |
| Society | English 50 | Law (pre-law), Education, Social Work, Politics |
| Arts | Art, Music or Drama | Fine Art, Music, Film |

Keep today's eight majors working: map each old id to a degree in `migrate`.

## College years

Each year: grades drift, tuition, one campus event, and these actions besides the current four: internship search (phase 6), part-time job, all-nighter (grades +8, stress +8, Health -2), study abroad (year 2 or 3, $6,000, Happiness +10, Smarts +3).

**Postgraduate**, any age with a degree: Master's (1 year, $22,000, grade 60), MBA (2, $40,000, three years of work), Law school (3, $38,000, grade 70), Medical school (4, $45,000, Medicine and grade 78), Doctorate (4, paid $24,000, grade 80).

**Certificates**, 18+, one year alongside work: Project Management, Accounting, Teaching, Cloud Computing, Real Estate, Commercial Driving. $400-$3,000, Smarts check, each adds +10 to matching job applications.

## Checks

- Leaving the chain at any of steps 2 to 6 changes no field in `G`.
- With $0, poor parents and an average grade, at least two places can still be started.
- Loan plus parents plus scholarship always equals the full cost.
- Grade 30 for two years triggers the repeat-year choice.
- In 200 random lives, 70-92% finish high school and 25-60% start a course.
- Someone aged 60 can enrol.
- An old save with `major: 'business'` keeps its job requirements.
