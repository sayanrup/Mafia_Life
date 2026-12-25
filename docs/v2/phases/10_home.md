# Phase 10: property and home life

> Covered by build phase 4 (home life and neighbours are still to do) in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Haiku. **Needs:** 9. **Extends:** `js/money.js` homes. **New file:** `js/home_life.js`.

## Renting

Living with parents, a shared house ($5,400 a year), studio ($9,600), one-bed ($13,200), house ($21,600), penthouse ($66,000). Each has comfort 1-10 and slots for people. From 26, living with parents costs 1 Happiness a year.

## Market

Twenty listings a year across ten areas with growth -4% to +6%, which slowly change. Types: garage, flat, terrace, semi, detached, townhouse, cottage, farmhouse, block of flats, villa, mansion, land. Prices $15,000-$12 million, scaled by economy.

Buying is a chain: viewing (condition 1-10, one hidden fault), offer (90%, asking, 105%), survey ($500, shows the fault), mortgage (deposit 5-25% by credit score, up to 4.5 x income), keys.

Owning: value, equity, condition falls 0-1 a year, repairs. Renovate: paint $4,000, kitchen $18,000, bathroom $11,000, extension $55,000, solar $14,000, garden $6,000, loft $40,000. Each returns 60-130% of its cost in value.

Letting: rent is 5-8% of value; tenants have a quality that affects damage and late rent; an agent takes 10%. Events: leak, empty months, great tenant, eviction. As a criminal: a flat can hide stock or launder $8,000 a year for +4 heat.

## Home life

For any home you live in: comfort, tidiness and warmth 0-100. Yearly options, two a year: deep clean, decorate, host dinner, family night, fix something, get to know the neighbours, plant a garden. Neighbours are two named people with traits. High comfort: Happiness +3, stress -3. Low tidiness: Health -1.

Milestones: first home, mortgage paid off, two homes, first tenant, five homes, a home worth $1 million.

## Checks

- A $45,000 earner with $20,000 saved at 30 can buy something.
- Backing out before keys costs only the survey.
- Mortgage payments, rent and repairs all appear in the ledger.
- No home stays in `G` after being sold, and inherited homes keep their value.
- Median home-owning rate at 50 in random play: 25-65%.
