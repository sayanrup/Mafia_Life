# Architecture and UI contract

Read this before writing any code. Every phase depends on these names.

## 1. Ground rules

1. Vanilla JS, HTML and CSS. No build step, no libraries, no network requests.
2. Scripts share one global scope. Search for a name before you add it: `grep -rn "function name\|const name" js/`.
3. **All game state lives in `G`** and must survive `JSON.stringify`. No functions, DOM nodes, Dates, Maps or Sets in it.
4. **Logic never touches the DOM. Rendering never changes `G`.**
5. New state goes through a registered system with `init`, `migrate` and, if needed, `heir`. `migrate` must cope with every older save.
6. One function per number. Use `netWorth(s)`, `jobSalary(job)` and so on. Never recompute them in a screen.
7. Escape names and other player-typed text with `esc()`.
8. Use `rand`, `chance`, `pick`, `weightedPick` and `statCheck` from `js/util.js`.
9. Refer to other characters by name, role or "they".

## 2. What exists

`registerSystem({id, order, init, migrate, year, heir})`, `log(s, text, tag)`, `adjust(s, {smarts: 2, money: -50})`, `adjustCloseness(npc, n)`, `effectSnapshot(s)`, `effectSummary(s, before)`, `usedThisYear`, `markUsed`, `defineActionGroup`, `groupFull`, `setPendingEvent(s, id)`, `s.eventQueue`, `partnerOf`, `parents`, `livingPeople`, `addPerson`, `commit(result)`.

Age Up runs in this order: prison, school, work, crime, money, body, people, registered systems by `order`, death, milestones, one event, job board.

## 3. Screens (phase 1 builds this in `js/screens.js`)

```js
registerScreen({
  id: 'school',           // unique
  hub: 'work',            // life | people | work | money | law | none
  group: 'Work and school', // heading in the Everything menu
  label: 'School', icon: '🎓', order: 10,
  show: s => s.person.age >= 5,   // hidden everywhere when false
  render: s => '<div>...</div>'   // returns HTML, no side effects
});
```

- The bottom bar has six fixed buttons: Life, People, Work, Money, Law, More. More opens Everything.
- Law shows from 16. Before that its slot shows School, which opens the School screen.
- Opening a hub shows its first visible screen, with the hub's other screens as chips.
- UI state is `const UI = { screen: 'life', popup: null, filter: 'all' }`. It is not saved.

Hub order, once every phase is built:

| Hub | Screens |
| --- | --- |
| Life | Life, Legacy |
| People | People, Family, Pets |
| Work | School (first until 18), Career, Hustles, Business |
| Money | Finance, Bank, Invest, Property |
| Law | Law, Crime |
| none (Everything only) | Vehicles, Mall, Style, Home, Travel, Social media, Settings |

## 4. Popups (phase 1 builds this in `js/popups.js`)

One component for every choice in the game.

```js
registerPopup('study', (s, args) => ({
  title: 'Study',
  text: `Smarts ${s.person.stats.smarts}. ${left} sessions left this year.`,
  meter: null,                         // or { value: 83, color: 'good' }
  options: [
    { label: 'Hit the library', desc: 'Deep reading.',
      fx: [['Smarts +3'], ['Stress +3', 'down'], ['$300', 'cost']],
      locked: null,                    // or 'Needs $300. You have $240.'
      act: 'study', args: ['library'] }
  ],
  close: 'Close'                       // null when a choice is required
}));
openPopup('study', args);
```

- `act` names a handler registered with `registerAct('study', (s, id) => result)`.
- A handler returns one of:
  - `{ ok, text }` shows a result popup with the text, effect tags and one Continue button.
  - `{ popup: 'name', args }` moves to another popup. Use it for chains.
  - `null` closes.
- Handlers run through one dispatcher, which takes `effectSnapshot` before and turns the difference into effect tags. **Handlers never write "(Smarts +3)" themselves.**
- Buttons use `data-act` and `data-args` (JSON) with one delegated click listener. No inline `onclick` in new code.
- A chain keeps its choices in `args` and changes `G` only on its last step, so backing out costs nothing.
- `G.pendingEvent` renders through the same component with `close: null`.
- Popups trap focus, close on Escape when `close` is set, and return focus to the button that opened them.

## 5. Look

- Load `css/theme.css` (a copy of `docs/v2/theme.css`). Use its classes: `panel`, `stat`, `pill`, `chip`, `tile`, `opt`, `kv`, `popup`, `fx`, `grade`. Add a class only when none fits.
- No colour, radius or shadow outside the variables at the top of the theme.
- Fonts: serif for the story, names, titles and option labels. Sans for numbers and small text.
- Sentence case. No all-caps labels.
- One emoji per tile. Mark it `aria-hidden="true"`; the label carries the meaning.
- Purple is for the main action and the selected state only. Red means loss, amber means cost or warning, green means gain, brown means crime.

## 6. Writing

The writing is half the game. Aim for dry, warm and specific.

| Weak | Better |
| --- | --- |
| You had a fun day with your friend. | You and Priya built a raft. It floated for eleven seconds. |
| You failed the test. | You answered question four twice and question five not at all. |
| Your relationship improved. | They kept the ticket stub. You saw it on the fridge a year later. |

- One or two short sentences. Second person, past tense for results.
- One concrete detail each time. No morals, no exclamation marks except in speech.
- Every option in an event should tempt someone. If one is always best, change it.
- Children get childish stakes; the old get memory and time.
- No line shows twice within ten years. Give every repeatable result at least four variants.

## 7. Balance

| Measure | Target |
| --- | --- |
| Median age at death | 74-82 |
| Smarts at 18: no study, one session a year, three | about 55, 72, 81 |
| Net worth at 40, ordinary job, average choices | $40,000-$250,000 |
| Millionaires by 60 with random play | under 8% |
| Popups per Age Up | 1 to 3, never more than 4 |
| Things to do in a year, ages 5+ | at least 8 |
| Taps to do any common action | 3 or fewer |

Stats behave like this from now on:

- Every deliberate action visibly moves something.
- Gains shrink near the top. High values fade slowly without upkeep.
- IQ sets how fast Smarts grows. It never blocks growth.

## 8. Checks

`docs/v2/checks/pN.js` exports `async (page, fail) => {}`, like the files in `docs/haiku/checks/`. Test behaviour through the same functions the buttons call, and click at least one real path through the DOM. When a phase replaces an old screen or selector, update `smoke.js` and the older checks in the same commit.
