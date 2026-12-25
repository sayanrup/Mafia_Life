# Phase 13: business empire

> Covered by build phase 5 and 6 in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet. **Needs:** 9, 6. **New file:** `js/business.js`. **Screen:** `business` in Work, from 18.

| Business | Price | Yearly costs | Needs |
| --- | --- | --- | --- |
| Market stall | $3,000 | $6,000 | none |
| Food truck | $35,000 | $48,000 | none |
| Café | $90,000 | $140,000 | none |
| Shop | $120,000 | $160,000 | none |
| Garage | $150,000 | $190,000 | none |
| Bar | $280,000 | $320,000 | 21, clean record or a bribe |
| Gym | $400,000 | $380,000 | Fitness 40 |
| Hotel | $2.5M | $1.9M | 25, reputation 50 |
| Film studio | $12M | $7M | 28, reputation 60 |
| Airline | $90M | $60M | 35, reputation 70 |

Slots: 1, plus 1 at each of business level 3, 6, 9 (max 4). Name it yourself.

```js
business = { id, type, name, level: 1-10, cash, value, quality: 50, staff: [{ npcId, role, skill, loyalty }],
             price: 'fair', marketing: 0, reputation: 50, history: [], front: null }
```

**Yearly loop.** Set price (cheap, fair, premium), marketing spend, quality spend, staff. Sales = type base x level x demand (economy, area, reputation) x price fit x random 0.85-1.15. The panel shows sales, costs, profit and one sentence on why it changed. Money stays in the business until you draw it.

**Choices.** Level up (cost 60% of price x level), hire a manager (runs it at 85% without you), train, renovate, insure, expand, sell (3-6 x profit), list publicly (level 8+).

**Twenty events:** bad review, a rush, an inspection, theft by staff, a supplier fails, a rival opens, a strike, a famous customer, a fire, a buyout offer.

**Fronts.** With a crime career, a stall, café, garage, bar, gym, hotel or studio can be a front. Launder up to 40% of real sales a year. Each 10% adds 3 heat, and an audit can take the business. This is the main bridge between this phase and phase 15.

## Checks

- With sensible choices: a market stall breaks even within 2 years in 70% of runs; a café in 4 years in 55%.
- Always cheapest and never investing goes under within 8 years in over 60%.
- Laundered cash leaves dirty money and enters the ledger as business income exactly once.
- Selling, bankruptcy, death and heirs each leave no orphaned staff or cash.
