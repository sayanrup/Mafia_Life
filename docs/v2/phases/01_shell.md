# Phase 1: the shell

> Covered by build phase 1 in [`docs/build/`](../../build/00_START_HERE.md). Kept for reference.

**Model:** Sonnet. **Needs:** nothing. **New files:** `css/theme.css`, `js/screens.js`, `js/popups.js`, `js/avatar.js`, `js/home.js`. **Rewrites:** `js/ui.js`, most of `js/main.js`.

Everything the player sees changes. No game rules change.

## Build

1. **Theme.** Copy `docs/v2/theme.css` to `css/theme.css`. Move over only the parts of `css/style.css` still used (crime iframe, start and death screens), restyled with the theme variables, then delete `style.css`.
2. **Registry and popups** as written in `02_ARCHITECTURE.md` sections 3 and 4.
3. **Home screen**, matching the mockup's `life` view: identity card, eight stat tiles, pills, story filters, story, Age Up, sheet, bottom bar. The first six stay on screen for every hub.
4. **Street Smarts** is a ninth tile, shown only once it is above 0.
5. **Everything menu**, matching the `everything` view. Tiles for screens that do not exist yet are not shown.
6. **Desktop** at 1000px and wider: bar on the left, home in the middle, sheet on the right.
7. **Port each old tab** to a screen: `school`, `career`, `people`, `lifestyle` (split into Hobbies and Health popups), `money` (as Finance), `law`, `crime`, `legacy`, `settings`.
8. **Life screen** is the tile grid. Each tile opens a popup of the actions in that group. Subtitle shows what is left, for example "2 of 3 left".
9. **Avatar.** `renderAvatar(look, age)` returns SVG. `look = { skin: 0-5, hair: 0-7, style: 0-5 }`. Five age looks: baby, child, teen, adult, old (grey hair, lines). Store as `person.look` and on every NPC. Partners and parents pass looks to children.
10. **Settings:** light, dark or match device; text size (3 steps); how much to be asked (every event, or only big ones); start a new life; main menu.

## Life tiles by age

| Tile | Icon | Ages | Opens |
| --- | --- | --- | --- |
| Baby things | 🍼 | 0-3 | Nap, cry, play |
| Study | 📚 | 5+ | Study group |
| Body and mind | 💪 | 8+ | Exercise, Mind & Wellbeing, Self-Care as three choices |
| Socialise | 🧑‍🤝‍🧑 | 4+ | Socialise group |
| Hobbies | 🎨 | 8+ | Hobby list |
| Health | 🩺 | all | Conditions, check-up, insurance (18+) |
| Chores | 🧹 | 4-15 | Chores group |
| Mischief | 😈 | 5-17 | Mischief group |
| Go out | 🌆 | 16+ | Leisure group |
| Volunteer | 🤝 | 10+ | Volunteer group |
| Street crime | 🕶️ | 16+ | Crime group |
| Life moves | 🧭 | 18+ | Move out, move home, adopt |
| Prison life | ⛓️ | in prison | Replaces every tile above except Health |

## Stat breakdown

Tapping any stat tile opens one popup listing every stat: number, one-line meaning, what raises it, what lowers it. For Smarts, include the IQ line and the level above which it fades. Before 8, say "Your IQ is tested at 8."

## Age Up

- The label says the next age: "Age Up to 15".
- After pressing: the number ticks, changed stats flash green or red with their change for 1.5 seconds, and the story scrolls to the new year. Skip motion when reduced motion is set.
- If more than half of this year's actions are unused, show a quiet line under the button: "You still have things to do this year." Never block.
- Space and Enter work when no popup is open and focus is not in a control.

## Checks

- At 390x844: identity card and the whole Age Up button are visible without scrolling, and there is no sideways scroll. Same for sideways scroll at 1280x800.
- The bar has exactly six buttons at ages 0, 10 and 30. Slot five is School at 10 and Law at 30.
- Every screen in the registry renders at ages 0, 6, 12, 16, 25 and 70 without errors.
- Study popup: choosing an option shows a result popup with a "Smarts +" tag, and the tile's count drops by one.
- With $0, every option that costs money is disabled and its description starts with "Needs $".
- Escape closes the Study popup and does not close an event popup. Focus returns to the tile.
- Aging twice through the DOM puts two new years in the story.
- Dark mode sets `data-theme="dark"` and survives a reload.
- A save from before this phase loads and every person has a `look`.
- The crime iframe still opens, plays one turn, and returns.
