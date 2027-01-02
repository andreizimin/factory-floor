# CO-019: The floor can be seen flat, as boxes with arrows

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-166 |

## Request

A flat view of the factory beside the one in 3D, with a switch between them: "each step a box", arrows for the order, steps that run in parallel side by side, gates and approvals marked, each ticket at its step, and for a ticket the state of every step: waiting, running, passed, failed, or waiting on Andrei. Finished tickets can be picked too. It works on a phone and on a computer.

## Intent

Andrei, or a visitor, can switch the picture from 3D to a plain drawing: the ten places of the line as boxes with arrows, each open ticket in the box where it is. Choosing a ticket, also one that has shipped, shows in every box how it fared there. A browser that cannot draw in 3D shows this drawing instead of no picture at all.

- The page opens in 3D. The button "Flat view", beside "Steps", switches over and back.
- The boxes are the same ten places as in 3D, in a line, with one way back from Gate to Build. No steps of today's factory run side by side, so none are drawn so; the reviewers who do are counted at Preview, as today.
- Nothing moves in the flat view. A ticket that goes on is simply in the next box.
- The list of tickets, the panels, the replay and the guided walk work in it as they do in 3D.

## Predicted Impact

### HLD

- § Approach, new part "The same floor, laid flat": what the flat view is for and that it shows the same record.
- § A show for a picked step: a step's small drawing belongs to the flat view, whether the viewer chose it or the browser cannot draw in 3D.
- § The same in words: a device that cannot draw in 3D has the flat view and the list.
- § System Design: a sixth component, `flat`, in the sentence, the diagram and the table.
- § Key Design Decisions, Drawn in the browser: a flat drawing is rejected as the only picture, no longer altogether.

Non-Goals and tenets stay as they are.

### LLDs

| Component | Section | Change |
|---|---|---|
| `flat` | All | New document: what a box shows, the words for a ticket's state, a chosen ticket, the two arrangements, its decisions, what it relies on |
| `board` | The page | The button "Flat view", and how the page is arranged while the flat view is shown |
| `board` | Choosing a step, The guided walk, How things stand | What held without 3D holds for the flat view; the words for a browser without 3D |
| `board` | Decisions & Alternatives, Relies on | Where the switch stands, that the choice is not remembered; what the board relies on in `flat` |
| `scene` | Staying smooth | The scene rests while the flat view is shown |
| `scene` | Relies on | That the board says which picture is shown |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `FLAT-001` | Add | The flat view shall show one box for each of the ten places of PLAY-001, in that order, with the place's name (as in the list of steps, BOARD-060), its number in that order and the drawing of its machine or barrier at rest (BOARD-068), and after them a box "Shipped"; an arrow shall lead from each box to the next, and one from `gate` back to `build`. |
| `FLAT-002` | Add | The boxes of the two barriers and of every other place where a person always decides (PLAY-008) shall say "A person decides here"; the barriers' boxes shall also have another outline than the others, and the box of `gate` shall say "Checks that must pass". |
| `FLAT-003` | Add | Each crate that playback has at a place, on a way or leaving the line shall be shown as a ticket in one box: at a place, in that place's box; on a way between places, in the box it goes to; on its way to the shelf, in "Shipped"; and while it leaves the line, in the box it leaves from. Tickets in one box shall stand in the order of their queue, those on a way last. |
| `FLAT-004` | Add | Each ticket in a box shall show its project's color, its identifier and its state in the words of the design's table, and, where BOARD-079 would add it to the list, how many of the reviewers are done. A ticket that waits for Andrei, asks or has stopped, and one that did not pass, shall be told apart from the others by words and by color, never by color alone. |
| `FLAT-005` | Add | The box "Shipped" shall show the five crates on the shelf whose runs ended last, the latest first, by color and identifier, and any that is on its way there before them. |
| `FLAT-006` | Add | While playback shows a thumbs up at a place (PLAY-034), that place's box shall show a thumbs up with the ticket's identifier and how the approval ended, in the words of BOARD-027. |
| `FLAT-007` | Add | While a run is chosen, each of the ten boxes shall show how that run stands there by its record: how its last stay there ended, in the words of BOARD-023, BOARD-025 and BOARD-027, with "Now" and the state's words of FLAT-004 for its present one; for an approval recorded there without a stay, how that ended; "Not reached" where neither it nor any later place has a stay; and "Did not stop here" otherwise. A box from which the run went back to an earlier place shall also say how often (PLAY-065). The boxes shall show this also in a replay, whatever its moment, as the run's panel does. |
| `FLAT-008` | Add | While a run is chosen, each arrow over which it went forward shall be marked, whether it stopped at both ends or not, and the arrow back from `gate` to `build` if it went back from `gate`; the run's ticket shall be marked in its box. |
| `FLAT-009` | Add | When the viewer chooses a ticket in the flat view, that run shall be chosen as if in the list of tickets (BOARD-020, BOARD-021), and when the viewer chooses a box's name, that step as if in the list of steps (BOARD-061); the box of a chosen step shall be marked. Both shall work with the keyboard. |
| `FLAT-010` | Add | Where the flat view is at least 40 rem wide, the boxes of the ten places shall stand in two rows of five, each read from left to right, with an arrow from the end of the first to the beginning of the second, and "Shipped" shall stand under the second; otherwise all shall stand in one column from top to bottom. |
| `FLAT-011` | Add | On every screen at least 360 CSS pixels wide, with text at up to twice its usual size, no text in the flat view shall be cut off or lie over another, and nothing shall make the page scroll sideways. |
| `FLAT-012` | Add | When a run or a step is chosen, or the guided walk comes to a stop, the page shall scroll so that the box of the step, of the run's present place or of the stop, or for a run that has ended the box of its last stay or "Shipped", is in sight, clear of the header, the buttons over the page and the open panel, on every upright screen at least 360 CSS pixels wide and 640 high and every sideways screen at least 1024 wide and 640 high, with text at its usual size. A change in the runs alone shall not scroll the page. |
| `FLAT-013` | Add | Nothing in the flat view shall move or flash by itself, other than the drawing in a step's panel (BOARD-068). |
| `FLAT-014` | Add | The flat view shall show the crates, thumbs up and people that playback gives for the same moment as the board's words, live, in a replay and in the guided walk, and no other. |
| `BOARD-087` | Add | While the scene can draw, the page shall offer beside the button "Steps" a button "Flat view" that shows the flat view in place of the scene, and on a second press the scene again, and that says to screen readers which of the two is shown. The page shall open with the scene. Switching shall keep the chosen run or step, live or replay with its moment, and the made-up day. |
| `BOARD-088` | Add | While the flat view is shown, it shall stand in the page between the line of BOARD-030 and the list of tickets, and the page shall scroll as a whole. On a screen at least as high as it is wide, an open panel of a run or a step shall take at most half of the height below the header, with text at its usual size. On a screen wider than high and at least 64 rem wide, the flat view and the list shall leave the width of every open panel free beside them; on any other screen the panel shall lie over them. |
| `BOARD-034` | Revise | When the scene reports that it cannot draw (SCENE-043), the page shall say so in the design's words, show the flat view in place of the scene and leave out the button "Flat view". |
| `BOARD-065` | Revise | "also while the scene cannot draw (SCENE-043)" becomes "also while the flat view is shown (BOARD-087, BOARD-034)". The rest stays as it is. |
| `BOARD-067` | Revise | "While the scene can draw" becomes "While the scene is shown". The rest stays as it is. |
| `BOARD-068` | Revise | "While the scene cannot draw (SCENE-043)" becomes "While the flat view is shown (BOARD-087, BOARD-034)". The rest stays as it is, except that the drawing also stands still when it appears because the viewer switched over while the step was chosen. |
| `BOARD-078` | Revise | "also while the scene cannot draw (SCENE-043)" becomes "also while the flat view is shown (BOARD-087, BOARD-034)". The rest stays as it is. |
| `BOARD-085` | Revise | "While the scene cannot draw (SCENE-043)" becomes "While the flat view is shown (BOARD-087, BOARD-034)". The rest stays as it is. |
| `BOARD-086` | Revise | "or the scene cannot draw (SCENE-043)" becomes "or the flat view is shown (BOARD-087, BOARD-034)". The rest stays as it is. |
| `SCENE-042` | Revise | While the page is hidden or the flat view is shown (BOARD-087), the scene shall draw no frame, and shall show none of its names; when the scene is shown again, its first frame shall show the floor of that moment, with the camera where the viewer left it or where SCENE-030 or SCENE-037 would have it by then. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/flat/flat.test.ts` | Add | `FLAT-001` to `FLAT-008`, `FLAT-014`: what every box holds for each state, for several tickets at one place, on a way, sent back, leaving and shipped; for a chosen run that is open, sent back twice, shipped without stopping at an approval, given up; in a replay and in the walk |
| `src/board/board.test.ts` | Change | `FLAT-009`, `BOARD-087`, `BOARD-034`, `BOARD-086`: the button, what is kept when switching, when it is left out |
| `e2e/flat.spec.ts` | Add | `FLAT-009` to `FLAT-013`, `BOARD-087`, `BOARD-088`, `SCENE-042`: on a phone upright and on a laptop, the made-up day: switching over and back, choosing a ticket and a step by keyboard and by tap, the box in sight beside the panel, text at twice its size, nothing cut off |
| `e2e/floor.spec.ts` | Change | `BOARD-034`, `BOARD-065`, `BOARD-068`, `BOARD-085`: the tests without 3D find the flat view above the list |
| `e2e/walk.spec.ts` | Change | `BOARD-078`, `FLAT-012`: the walk in the flat view |

### Code

| File | Action | What changes |
|---|---|---|
| `src/flat/flat.ts` | Add | What each box holds at a moment, and the drawing of it as part of the page |
| `src/playback/walk.ts` | Change | Gives what happened to a run at each place, which so far only the guided walk reads, to the flat view too |
| `src/board/board.ts` | Change | The button, where the flat view stands, which arrangement the page has |
| `src/board/words.ts` | Change | The words for a ticket's state, for a box of a chosen run and for a browser without 3D |
| `src/board/drawings.ts` | Change | The drawings at rest for the boxes |
| `src/main.ts` | Change | Gives the flat view its floor; the scene rests meanwhile |
| `src/scene/scene.ts` | Change | Resting and going on |
| `src/style.css` | Change | The boxes, the arrows and the arrangement, which so far is the one without 3D |

### Other

- `docs/change-orders/README.md`: this change order's row.

## Cross-Segment Effects

- `board` keeps one arrangement for the flat view, chosen or not, so the page does not have a third one to keep right.
- `scene` learns to rest while the page is visible. It already does so while the page is hidden.
- `playback` and `feed` behave as before: the flat view reads the same floor as the scene and the board, and what `playback` already works out for the guided walk about a run at each place.

## Decisions Needed

Answered on 2027-01-01:

1. Wait for ZZF-136, which takes the steps from the factory's own description, or build on the ten places the page knows? — **Build it now**, on the ten places. ZZF-136 then brings both pictures to the described steps.
2. What does a browser without 3D show? — **The flat view**, in place of the picture, with the list below it.

## Must-Stop Areas

None

## Risks and Edge Cases

- **Two pictures that disagree.** Both draw what playback gives for the same moment (`FLAT-014`), and the words come from the same functions as the list's.
- **A phone.** Ten boxes in a column are higher than the screen. The page scrolls, and choosing a ticket brings its box into sight above the panel (`FLAT-012`). A chosen ticket's whole way is then seen by scrolling behind the panel, which covers at most half.
- **The switch on a small phone.** It stands beside "Steps" and "Guided walk", not in the header, whose height is already at its limit (`BOARD-067`). Where three buttons do not fit side by side, as with large text, they wrap.
- **Sent back from elsewhere.** Only Gate has an arrow back. A change that Andrei or the reviewers sent back says so in the box it left, in words.
- **Motion.** A ticket changes its box at once. The 3D picture shows the movement for those who want it.
- **3D is lost while the flat view is shown.** Nothing changes but that the button goes.
- **The browser tests' time.** The new tests share pages where they can, and the run's time is compared with the 7-minute limit before it is handed over.
- **ZZF-136 and ZZF-149** are under way at the same time. The first changes which places there are, the second the panel of a ticket. Whichever ships later takes in the other.

## Verification

- `npm test`, the browser tests, type check, spec check and build.
- On the ticket's own address, with "Busy day" on, on a phone and on a computer: switch to the flat view and back; find each ticket of the list in its box; choose one that was sent back, one that waits for Andrei and one that has shipped, and compare the boxes with the panel; start the guided walk in the flat view.
- The same with 3D switched off in the browser.
- A production deploy follows the behavior approval.

---

## Outcome

**As declared:** the flat view, its button, the arrangement of the page and the words, with 16 new specs and 8 revised ones. Every declared file was changed. The high-level design, `board` and `scene` were changed in the sections named.

**Predicted vs actual**

| Level | Predicted | Actual |
|---|---|---|
| HLD | Five sections | The same |
| LLDs | `flat` new, `board`, `scene` | The same |
| Specs | +16 ~8 | +16 ~8 |
| Tests | Five files | The same, and `e2e/saved-data.spec.ts` |
| Code | Eight files | The same |

**Surprises**

- `e2e/saved-data.spec.ts` opens the page without 3D, where the flat view now stands, so what it looks for and presses changed with it. What it demands of the saved data did not.
- `src/board/drawings.ts` could be used as it was for the drawings at rest; only the comment that says who uses it changed.
- In the two rows of five, a box between 40 and 50 rem of room is too narrow for its number beside its name, so there the number stands above it.
- On an upright tablet the box of a ticket far down could not be scrolled clear of the panel, so the page has more room below the boxes there.
- Safari on a phone gives a tap close beside a button to that button. The test that taps the floor beside the buttons taps a little further away.

**Measurements**

- Unit tests: 401 pass. The whole browser suite took 5.9 minutes on Andrei's computer, both devices on one machine; GitHub splits it over two.
- Spec check: 244 specs, no problems.

**Commits:** on the ticket's branch, one for the change order and one for the change.
