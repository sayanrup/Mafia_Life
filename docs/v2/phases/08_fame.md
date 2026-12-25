# Phase 8: social media and fame

**Model:** Haiku. **Needs:** 1, 4. **New file:** `js/fame.js`. **Screen:** `social`, from 13, only in years 2005+.

```js
person.fame = { score: 0, accounts: { pixly: { followers, style, posts, monetised } }, earned: 0, scandals: 0 }
```

| Platform (invented) | For | Grows with | Pays from |
| --- | --- | --- | --- |
| Pixly | Photos | Looks, Creative | 10,000 followers |
| Loopz | Short video | Creative, luck | 25,000 |
| Chirrup | Opinions | Smarts | 10,000 |
| Streamhouse | Live | Happiness, hours | 1,000 |
| Vidora | Long video | Creative, Smarts | 5,000 |

**Each year**, three content actions: everyday post, big project, trend, collaboration, a paid promotion, apologise, take a break. Pick a style per account: comedy, beauty, gaming, food, fitness, education, music, crime stories.

Growth = followers x (4% + quality x 0.4%) + 30 x quality, where quality is 0-20 from stats, style match and variety. Going viral: 3% a big project, x3 to x10. Posting nothing loses 12%.

**Fame** 0-100 = log scale of all followers (1,000 is 10, 100,000 is 40, 10 million is 80) plus jobs and hustles. It opens invitations and better hustle odds, but adds stress, strangers who know you, and leaks. It fades 5 a year.

Pay: about $2 per 1,000 followers a year, plus brand deals of $200-$250,000. Turning down a bad brand costs money; taking it costs karma.

Twelve events: a post taken wrongly, a hoax account, an old photo, a fan at your door, a feud, a leak by an ex, a charity stream, burning out. If you are a criminal, posting raises heat.

## Checks

- Hidden before 13 and before 2005.
- Posting every year from 16 to 30 gives a median of 2,000-60,000 followers; under 3% pass a million.
- Stopping for ten years loses at least 70%.
- Fame income shows in the Finance totals.
