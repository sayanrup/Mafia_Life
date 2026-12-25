# Phase 6: careers

> Covered by build phase 3 in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet for systems, Haiku for the career table. **Needs:** 1, 3. **New files:** `js/economy.js`, `js/careers_data.js`, `js/work.js`.

## State

```js
s.economy = { phase: 'growth', score: 62, years: 2 }
job = { careerId, employer, level: 0-4, years, levelYears, performance, raise, hours, boss: npcId,
        team: [npcId], satisfaction: 60, stability: 80 }
person.workHistory = [{ title, employer, from, to, reason }]
person.experience = { tech: 4 }    // years per field
```

## Economy

Phases: boom (80), growth (62), slowdown (45), recession (28), recovery (50). Each lasts 2-6 years and leads to a sensible next one. The score sets job board size (12 to 40), hire chance (-15 to +10), layoffs, raises, house and share prices. World events in phase 14 can force a phase.

## Careers: 60, five levels each

Extend the 17 existing careers to five levels and add 43, keeping old ids. Table columns: `id, field, titles[5], pay[5], minAge, degree or certificate, stats, hobby, stress, stability, risk, cleanRecord`.

| Field | Careers |
| --- | --- |
| Service | Cashier, barista, waiter, hotel staff, security guard, delivery driver, cleaner, hairdresser |
| Trades | Electrician, plumber, carpenter, mechanic, builder, welder, chef |
| Office | Administrator, accountant, HR, marketing, sales, project manager, consultant, estate agent |
| Technology | IT support, web developer, software engineer, data scientist, security analyst, game designer |
| Health | Care worker, paramedic, nurse, pharmacist, therapist, dentist, doctor, vet |
| Law and public | Police officer, firefighter, soldier, paralegal, lawyer, civil servant, social worker |
| Education and science | Teaching assistant, teacher, lecturer, lab technician, scientist |
| Creative and media | Photographer, graphic designer, journalist, musician, artist, writer, film crew |
| Money and engineering | Bank teller, financial analyst, investment banker, civil engineer |

Entry pay $18,000-$75,000. Top pay $45,000 (service) to $450,000 (banker). Promotion needs performance 70 and 2, 3, 4, then 5 years at each level.

## Job board

Shows your profile, the market in one sentence, and a filter: All, I qualify, by field, Part-time. A toggle hides locked jobs. Each card: title, invented employer, pay now and at the top, stability, and each requirement as met or not.

**Applying** opens an interview: three questions from a pool of 30, four answers each. Good answers depend on the field and boss trait. Hire chance = 35 + 8 per good answer + stats + experience x3 (max 15) + certificate 10 + place bonus + economy - record x8. Then the offer: accept, ask for more (Smarts check, can lose it), or decline.

## Working years

Options: work hard, coast, ask for a raise, ask for promotion, learn a skill, lunch with colleagues, change hours, look elsewhere, complain, quit. Add 25 workplace events: credit stolen, office romance, a bad boss, a mistake nobody noticed, a rival offer, a strike, being asked to lie. Two to four colleagues are real people who can become friends, partners or rivals.

**Internships**, 17-26: ten programmes, stipend $4,000-$16,000, +20 to +30 hire chance in that field for three years.

**Unemployment:** benefits for one year at 30% of last pay, then Happiness -4 a year.

**Dishonest work:** each field has one temptation (skim the till, sell data, fake a report, take a bribe). It pays, adds heat, and builds Street Smarts.

## Checks

- All 60 careers can be reached: for each, a life that meets its needs can be hired within 40 tries.
- Existing saves keep their job, title and pay within 5%.
- Recession hire rate is at least 10 points below boom over 1,000 applications.
- At least one job is always open to an 18-year-old with no diploma and a record.
- Random lives: median pay at 40 between $30,000 and $75,000, and 60-90% are employed.
