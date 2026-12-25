# Phase 15: the crime path

**Model:** Sonnet. **Needs:** 2, 4, 9, 13. **Extends:** `js/crime.js`, `js/law.js`, `legacy/js/embed.js`.

This is what makes the game ours. Verdant's crime starts as an adult. Ours starts in the playground, and everything done there counts.

## One ladder

| Rung | Age | Street Smarts | What you do | How it feels |
| --- | --- | --- | --- | --- |
| 1 Trouble | 5+ | 0 | Pranks, sweets, a fake note | Funny |
| 2 Bad crowd | 11+ | 15 | Lookout, shoplifting to order, tagging | Exciting |
| 3 Petty crime | 14+ | 25 | Pickpocket, bikes, fake IDs | Easy money |
| 4 Working | 16+ | 40 | Burglary, cars, cards, dealing for someone | Work |
| 5 Crew | 18+ | 55 | Plan jobs with 2-4 people you know | Loyalty |
| 6 The life | 18+ | 60 or invited | Opens the mafia game | An empire |

Show it on the Crime screen: your rung, what the next one needs, who can take you there. Nobody is pushed up; each step is offered by a person, and each can be refused.

## People, not menus

- **Contacts:** a fence, a forger, a driver, a corrupt officer, an old boss. Met through events, with trust, traits and memories from phase 2.
- **Your crew** comes from real friends, siblings, cellmates and schoolmates, with their skill, loyalty and nerve.
- **People find out.** Parents, partner and children react to what they learn by their traits.

## Jobs (rung 3+)

A job is a chain: pick the target, how to do it (quiet, fast, inside help), who comes, then two moments that go wrong or right. Odds are shown as words: long shot, risky, fair, good. Twelve targets from a bike shed ($80) to a jewellery exhibition ($400,000).

**Dealing** at rung 4+: buy, sell, choose a corner, deal with a supplier. Three product tiers with invented street names. No real-world methods, recipes or how-to detail anywhere, for any crime.

## Going down

- Heat, court, plea, lawyers and probation stay as built. Add witnesses, bail, bribing (risk of a second charge), and informing: a lighter sentence, and everyone knows.
- **Prison** gets its own screen that replaces the Life tiles: respect 0-100, cellmate with traits, jobs, gangs, library and GED, letters from home, parole hearing (three answers), escape chain.
- **Coming home:** hiring is harder, some people waited, some did not, and the crew wants to know who you are now.

## The mafia game inside the life

1. **One look.** Give embed mode the v2 theme: a stylesheet loaded only with `?embed=1` that maps its variables to ours. Keep the darker crime accent. Same fonts, tiles, popups and bottom bar shape.
2. **Phone layout.** Its nine tabs become a hub with chips, like every other hub.
3. **Shared people.** Lieutenants can be your actual crew. Pass `{ id, name, skill, loyalty, look }` in at boot and write deaths and betrayals back.
4. **Shared world.** Heat, record, reputation, fronts and home city go both ways, once a year, through `CRIME_BRIDGE`.
5. **Story lines.** Big turns ("You took the Docks") are written into the life story.
6. **Leaving:** go straight, go into witness protection (new name and city, lose everyone), hand over to an heir, retire as boss, or die.

## Checks

- 200 lives that take every criminal offer: 25-50% go to prison at least once, 5-15% reach the mafia, median age at death at least 8 years lower than others.
- 200 lives that refuse every offer: no heat, no record, and the game never forces a crime.
- A crew member who dies in the mafia game is dead in People, and the other way round.
- Dirty and clean cash totals match across the bridge after 60 turns.
- Mafia screens at 390 wide: no sideways scroll, 44px targets, both themes readable.
- Saves with a running operation from before this phase load and continue.
