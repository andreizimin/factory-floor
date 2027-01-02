# CO-021: Back and Forward go from step to step

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-147 |

## Request

"I want to walk through the factory one step at a time, rather than having to click on an arbitrary step."

- A back button and a forward button at the bottom of the screen
- Forward moves the camera to the next step and opens its panel, back does the same for the previous step
- The buttons follow the order of the steps in the factory
- The left and right arrow keys do the same on a computer
- It stays in step with the side panel (ZZF-142): whichever way I pick a step, both show the same one

## Intent

Two buttons, Back and Forward, stand at the lower right of the screen and never move, so that one can press the same spot again and again and go along the whole line. Each press chooses the next or the previous step exactly as if it had been chosen in the list of steps: the camera goes there, its panel opens, and the list marks it. The left and right arrow keys do the same.

The buttons are there when the page opens. The first press of Forward goes to the first step, Intake. At either end of the line the button that leads no further is dimmed and does nothing. During the guided walk, which has its own buttons, both are gone.

## Predicted Impact

### HLD

None

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | The page | Where the two buttons stand, beside the line that says how things stand, which becomes the lowest thing on the page; in the flat view, over the foot of an open panel |
| `board` | Choosing a step | Back, Forward and the arrow keys: what they choose, where they begin and end, when the keys belong to something else |
| `board` | The guided walk | The two buttons make way |
| `board` | Decisions & Alternatives | Always there instead of only once a step is chosen; an end is an end instead of going round; the same spot instead of in the step's panel, which changes its height; from a chosen ticket Forward begins at the first step instead of at the ticket's place |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-093` | Add | The page shall offer two buttons, "Back one step" and "Forward one step", at the lower right of the screen, live and in a replay, whether or not anything is chosen, and also while the flat view is shown (BOARD-087, BOARD-034). BOARD-072 leaves both out during the guided walk. |
| `BOARD-094` | Add | When the viewer presses Forward or Back, the board shall choose the step after or before the chosen one in the order of PLAY-001 as if it had been chosen in the list of steps (BOARD-061), and leave the keyboard's focus on the button; while no step is chosen, Forward shall choose the first step, also while a run is chosen. While no step is chosen or the first one is, Back, and while the last one is chosen, Forward, shall look dimmed, be unavailable to screen readers, stay reachable with the keyboard and do nothing. |
| `BOARD-095` | Add | When the viewer presses the right or the left arrow key without Shift, Control, Alt or Command, the board shall do what Forward or Back does, except while the guided walk is on or the keyboard's focus is on the slider of a replay or in the list of tickets, where these keys do what the browser lets them do there. |
| `BOARD-096` | Add | With text at its usual size, on every upright screen at least 360 CSS pixels wide and 550 high and every sideways screen at least 640 wide and 340 high, both buttons shall be whole in sight, at least 44 CSS pixels high and wide, and, in the same view, at the same spot whatever is chosen, open or said on the page; no words of the page and no control shall lie under them where scrolling cannot bring these clear of them; and with text at twice its usual size both shall still be whole in sight on these screens. |
| `BOARD-072` | Revise | After the buttons "How it works", "Busy day", "Steps" and "Guided walk" come "and those of BOARD-093". The rest stays as it is. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/board/board.test.ts` | Change | `BOARD-093`, `BOARD-094`, `BOARD-095`, `BOARD-072`: along the whole line and back, from nothing, from a chosen run, from a step chosen in the list and in the scene, at both ends, with "How it works" open; the keys, with each other key held, on the slider, in the list of tickets and during the walk; the focus, and what a screen reader is told (BOARD-084) |
| `e2e/floor.spec.ts` | Change | `BOARD-096`, `BOARD-094`: the buttons on each size of screen, at usual and double text, with nothing, a run and a step chosen, in a replay and on the made-up day; pressed through the line with the camera following. The checks of `BOARD-067`, `BOARD-083` and `BOARD-085` stay as they are and must still pass |
| `e2e/flat.spec.ts` | Change | `BOARD-096`, `BOARD-093`: the same in the flat view, where the last line of a panel and of the page can be scrolled clear of the buttons |

### Code

| File | Action | What changes |
|---|---|---|
| `src/board/board.ts` | Change | The two buttons, what they and the keys do, and when they make way |
| `src/style.css` | Change | Their place, and the room beside the lowest line and at the foot of a panel in the flat view |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

- `scene`, `playback` and `flat` are unchanged. The camera and the flat view follow a chosen step as they do today.

## Decisions Needed

Answered on 2027-01-01:

1. Are the buttons always there, or only once a step is chosen? — **Always.** With nothing chosen, Forward begins at the first step.

What forward means where steps run in parallel does not come up yet: no steps of the factory do today. The order is the one of the list of steps. ZZF-136, which takes the steps from the factory's own description, keeps the two together.

## Must-Stop Areas

None

## Risks and Edge Cases

- **Little room on a phone.** The two buttons stand beside the line that says how things stand, which becomes the lowest line, so the picture loses nothing. On a narrow screen they show only the signs ‹ and ›; a screen reader hears their names everywhere.
- **Text at twice its size.** The buttons keep their height and only what stands on them grows, because they would otherwise cover the button that closes a panel on a small phone held sideways.
- **Long words beside them.** The line keeps the room beside the buttons free and breaks into more lines where it has to.
- **The flat view** has no footer that stays. There the buttons lie over the page, and over the foot of an open panel, which keeps free room for them at its end.
- **Something is happening on the floor.** Going from step to step lets go of a chosen ticket, like any choice of a step. The floor itself goes on.
- **An arrow key pressed by someone who wants to scroll.** The page never scrolls sideways (BOARD-043). The keys stay with the slider and with the list of tickets, which does.
- **ZZF-136 and ZZF-150** are under way at the same time and touch the same files.

## Verification

- `npm test`, the browser tests, type check, spec check and build.
- On the ticket's own address, on a phone held upright and sideways and on a computer: press Forward from the beginning to the end of the line and Back again. The camera, the panel and the list "Steps" always show the same step, and the buttons stay where they are.
- On a computer: the same with the arrow keys; then click the slider of a replay and use them there.
- The same in the flat view.
- A production deploy follows the behavior approval.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | 4 sections of `board` | 4 sections of `board` | |
| Specs | +4 ~1 −0 | +4 ~1 −0 | |
| Tests | 3 files | 3 files | |
| Code | 2 files | 2 files | |

### Surprises

- On a phone held upright the open list of steps reached down to the edge, so its last steps lay under the two buttons. It now ends above them, unless large text leaves too little room; then it scrolls.
- On a phone held sideways the controls of a replay reached down to the two buttons. The footer there has less space above and below its lines, and may take 64% of the height instead of 60% before it scrolls.
- The browser test "in the flat view each stop has its box in sight, clear of the panel" (`e2e/walk.spec.ts`) sometimes fails on a phone: 4 times in 16 without this change, 5 times in 12 with it. It is not caused by this change and is left as it is.

### Commits

| Hash | Message |
|---|---|
| `e76217c` | CO-021: Back and Forward go from step to step: the change |

### Measurements

| | |
|---|---|
| Tests before → after | unit 401 → 409, browser 170 → 178 |
| Lines changed | +49 −6 (code), +252 −0 (tests), +20 −2 (docs, without this change order) |
| Agent time | not measured |
| Deployed | not deployed |
