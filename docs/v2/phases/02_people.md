# Phase 2: people who feel real

> Covered by build phase 2 (conversations; social energy and the family tree are still to do) in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet. **Needs:** 1. **New files:** `js/people.js`, `js/talk.js`, `js/talk_lines.js`.

## State

```js
person.social = { energy: 18, reputation: 50, repNotes: [] }
npc.mood = 'good'            // rolled each year: great, good, flat, low, upset
npc.traits = ['warm', 'proud']   // 2 per person
npc.wealth = 40000; npc.health = 80
npc.memories = [{ age: 14, type: 'stood_by', text: 'the year you stood by them' }] // newest 8
npc.lastSeen = 14            // your age when you last did something together
npc.home = true              // lives with you
npc.saidLines = []           // ids used in the last 10 years
```

## Rules

- **Energy** refills to 18 on Age Up; 12 before age 8, 14 from age 70. Talk 1, spend time 2, gift 1, ask 1, everyone 5.
- **Reputation** 0-100 moves at most 3 a year from karma above 60 (+1) or below 35 (-1), fame, wealth, volunteering (+1) and convictions (-3). Keep a short note for each change and show them.
- **Drift.** People outside your home lose 2-4 closeness a year without contact. After three years, friends and siblings become "distant": a different card label, and Talk starts with a reconnecting line.
- **Moods** depend on last year: a death in the family, a new job, a fight with you, or their trait.
- **Traits:** warm, proud, funny, anxious, blunt, loyal, jealous, generous, distant, ambitious. Each changes two reply results.

## Screens

- **People:** reputation and energy at the top, "Spend time with everyone", then cards grouped as Family, Love, Children, Friends, Exes. A card has avatar, name, role, closeness bar and a mood word. Tapping opens the profile.
- **Family:** a tree by generation, up to grandparents and down to grandchildren, with nieces and nephews. Siblings marry and have children on their own.

## Profile popup

Bond meter, age, job, health, wealth, mood sentence, one memory if there is one. Options:

| Option | Cost | Notes |
| --- | --- | --- |
| Talk | 1 | Conversation below |
| Spend time | 2 | Four choices that fit your age and theirs |
| Give a gift | 1 + money | $20, $100, $500, or something handmade (Creative check) |
| Ask for something | 1 | Money, advice, permission, a favour, an introduction |
| Difficult conversation | 1 | Apologise, confront, tell a secret |
| Role actions | varies | Existing ones: propose, break up, baby, divorce, dates |

## Conversations

Three beats, all through the popup engine:

1. **Opener.** A mood sentence plus something they say, chosen by role, your age band, mood, memories and traits.
2. **Reply.** Pick 4 of: listen, make light of it, share your own, give advice, push back, change the subject.
3. **Result.** Two sentences and a closeness change from -6 to +7. One time in three they ask something back, with two more replies.

Which reply works depends on mood and trait: jokes help "good" and hurt "upset"; advice helps "ambitious" and annoys "proud"; pushing back works on "blunt". Doing well three times in a row adds a memory.

Data shape:

```js
{ id: 'mom_day_1', roles: ['mother'], ages: [5, 11], moods: ['good', 'great'],
  text: n => `${n.first} wants to know the best bit of your day, and then the worst bit.`,
  works: ['share', 'listen'], fails: ['subject'],
  result: { share: '...', listen: '...', other: '...', bad: '...' } }
```

Write at least 120 openers: parents 40 (across child, teen, adult, elderly parent), siblings 15, friends 25, partner 25, children 15. Memories feed ten special openers.

## Checks

- Energy drops by the listed cost, blocks at 0 with a reason, and refills on Age Up.
- 200 random conversations: every reply leads to text, never "undefined", and closeness stays 0-100.
- The same opener never appears twice for one person within ten years.
- With mood "upset", joking averages below listening over 300 runs.
- A parent at home never becomes distant; a friend ignored for three years does.
- By age 40 in random lives, at least 30% of players with siblings have a niece or nephew.
