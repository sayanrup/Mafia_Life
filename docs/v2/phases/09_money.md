# Phase 9: money

**Model:** Sonnet. **Needs:** 6. **New files:** `js/ledger.js`, `js/invest.js`. **Extends:** `js/money.js`.

## The ledger comes first

Every change to cash goes through one function:

```js
money(s, amount, category, note)   // category: pay, business, rent, tax, food, fun, health, crime ...
person.ledger = { in: {}, out: {}, history: [{ age, in, out, net, worth }] }   // history keeps every year
```

Convert every `p.money +=` and `adjust(s, { money })` in `js/`. Mafia money is `crime`.

## Finance screen

Net worth with a small line chart (SVG, own code), assets, debts, cash flow. Then this year's money in and out as itemised rows, next year's projection, and a table by age. Warn when one source is over 80% of income above $100,000.

## Living costs

Rent or housing, food $3,600, bills $2,400, transport $1,800, phone $480, children, insurance, pets, vehicles, all scaled by country and era. Lifestyle choice: frugal (x0.7, Happiness -3), normal, comfortable (x1.6, +2), lavish (x3.5, +4).

## Bank

- Current account (cash), savings at 2-5% following the economy, tax-free savings ($7,000 a year), up to four named pots.
- Credit score 300-850: paid on time +8 a year, missed payment -60, debt above half of income -15, long history +3. Bands: poor under 580, fair 670, good 740, very good 800.
- Loan rate from 5% (800+) to 23% (under 580). Personal loan, car loan, card with a limit of 10-40% of income. Missed twice: collections. Bankruptcy clears debts, sells homes and sets the score to 350 for seven years.

## Tax

| Income | Rate on that part |
| --- | --- |
| First $12,000 | 0% |
| To $50,000 | 18% |
| To $150,000 | 30% |
| Above | 42% |

Gains on shares and second homes 18%. An accountant ($600, $3,000 or $15,000) cuts tax by 5%, 12% or 20%. Declaring dirty cash honestly is impossible; hiding income adds audit risk of 4% a year plus heat / 10.

## Invest

Open an account at 18. Invented companies: 24 shares in eight sectors, four funds, one bond fund, three coins.

- Market moods: bull, steady, bubble, bear, crash. Linked to the economy, with 1-4 year runs.
- Yearly return = market x sensitivity + sector + company luck. Average 7% for funds; shares spread ±35%; coins ±90% and can go to 0.
- Buy and sell by $ amount. Show cost, value, gain, and one line of news per holding.
- Styles: hands-off (funds only, +0), careful, bold. Smarts and years investing reveal next year's sector hint at levels 3 and 5.

## Checks

- For 200 random lives and every year: cash now = cash before + sum of ledger in - sum of ledger out. **No exceptions.**
- Finance, Bank and death screen show the same net worth.
- $10,000 in the wide fund for 30 years ends at a median of $50,000-$110,000.
- Selling is always possible; no negative holdings.
- Bankruptcy leaves no debt and no homes, and the game continues.
