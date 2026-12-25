# Phase 5: being born

**Model:** Sonnet. **Needs:** 1. **New files:** `js/creator.js`, `js/places.js`, `js/traits.js`.

## New life screen

Two buttons first: **Surprise me** and **Choose who you are**. Choosing gives one page with a live avatar at the top:

| Section | Options |
| --- | --- |
| Name | First, last, randomise |
| Gender | Female, male, non-binary |
| Look | 6 skin tones, 8 hair colours, 6 hair styles |
| Country | 16 below, or random |
| Era | Born in 1960, 1980, 2000, 2020, or random |
| Family | Struggling, working, comfortable, wealthy, or random |
| Difficulty | Gentle, normal, hard |

Difficulty changes money (x1.3, 1, 0.75), illness (x0.7, 1, 1.3) and check bonus (+8, 0, -6). Nothing else.

## Birth story

Three story lines, built from state: where and when you were born, what your parents are like and do, and one odd detail. Fifty odd details.

## Parents

`npc.care` 0-100 (cold, distant, decent, supportive, devoted) and `npc.wealth`. Care sets childhood drift for happiness and stress, school help and whether they pay for things. Families can be two parents, one parent, grandparents, or a foster home that may change at 6 or 12.

## Traits

Each person is born with two and earns one at 13, 25 and 45 from how they lived.

| Trait | Effect | Trait | Effect |
| --- | --- | --- | --- |
| Quick | Study +1 | Restless | Stress falls faster; job performance -3 |
| Charming | Social checks +8 | Shy | Social checks -6; Creative +1 a year |
| Tough | Fight checks +10 | Sensitive | Mood swings x1.3; bonds grow faster |
| Lucky | Every check +3 | Reckless | Risky checks +8; injuries x1.5 |
| Disciplined | Exercise and study +1 | Frugal | Living costs -10% |
| Kind | Karma gains x1.5 | Sly | Street Smarts +1; caught less |
| Natural athlete | Fitness fades half as fast | Night owl | Creative +1; Health -1 a year |

## Countries (16)

United States, Canada, United Kingdom, Ireland, Germany, France, Spain, Italy, Sweden, India, Japan, South Korea, Australia, Brazil, Mexico, South Africa. Each has `pay`, `cost`, `healthcare` (free or paid), `tuition`, `adultAge`, `drinkAge`, name lists (30 first each, 30 last), three cities and one holiday. Keep amounts in dollars and scale by `pay` and `cost`; do not convert currencies in this phase. Use the same neutral words for schools, police and tax everywhere.

## Eras

The game year decides which things exist: home computers 1985, mobile phones 1998, social media 2005, streaming 2010. Hide options that do not exist yet. Prices scale by decade: 1960 x0.12, 1980 x0.35, 2000 x0.65, 2020 x1.

## Checks

- 500 random births: every field valid, story text matches the person's gender, country and family.
- Heirs keep country, get a mixed look, and one parent trait half the time.
- Born in 1960: no social media tile at 20.
- Old saves get a country (United States), traits and parent care without errors.
- Median net worth at 40 differs by less than x3 between the richest and poorest country.
