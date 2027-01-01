# CO-018: On a phone, the first view shows where the line starts and how to move it

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-117 |

## Request

"On a phone, the page opens in the middle of the line. With no runs, a visitor sees only 3 of the 10 step names (Approve the plan, Build, Approve the result), and neither the start nor the end of the journey that the introduction describes. Nothing on the screen says that the floor can be dragged, although dragging works and brings the other steps into view.

Someone who opens the page on a phone for the first time understands, without help: that this is one part of a longer line, where the line starts and where it ends, that they can move the floor to see the rest."

The ticket names three ways: start at Intake when there is no crate to show, travel along the line once when the page opens, or a short hint, such as "Drag to look around", that goes away after the first drag. It suggests the first and the third.

What it wants kept: with crates a phone starts at the one that changed last; the whole line is not shown on a phone; on a laptop nothing changes; the page stores nothing in the browser.

## Intent

A visitor who opens the page on a phone sees the line from its beginning: the start of the belt, Intake above it and "Check and record", the last step, below. A short line over the lower edge of the picture says how the floor is moved, until they have moved it.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `scene` | The camera | On a screen that does not fit the line, the camera starts where the line begins when no crate is on the floor. The scene tells the board when the viewer has moved the camera |
| `scene` | Decisions & Alternatives | The row "Phones" gets the case without crates; a new row: a start at Intake, not a ride along the line, because a ride takes time, moves the picture under the finger and has to be left out with reduced motion |
| `scene` | Relies on | Where the board's hint stands |
| `board` | The page | The hint: its words, where it stands, when it is there and when it goes |
| `board` | For everyone | Screen readers pass over the hint, as they do over the picture it is about |
| `board` | Relies on | That the scene says when the viewer has moved the camera |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `SCENE-030` | Revise | While no run and no step is chosen, the viewer has not moved the camera and the guided walk is not at a stop (SCENE-039), the camera shall show the whole line on a screen at least as wide as it is high, and on any other screen the part of the line around the crate whose run changed last by the times in its record, or in a replay the run being replayed. Where there is no such crate, it shall show on such a screen the part where the line begins: the beginning of the belt, and the machine and the name of `intake`; on such a screen at least 375 CSS pixels wide and 660 high, with text at its usual size, also the name of `check-and-record`, where the line ends. |
| `SCENE-022` | Revise | Its last sentence: "Of the names that one of the board's buttons lying over the picture, or the hint of BOARD-086, would cover, even in part, the scene shall show only that of a chosen step." The rest stays as it is. |
| `SCENE-058` | Add | When the viewer first turns the camera, moves it closer or moves it away after the page was loaded, the scene shall report this to the board; a click or a tap (SCENE-035) and movements the camera makes by itself shall not count. |
| `BOARD-086` | Add | On a screen at least as high as it is wide, the page shall show the hint "Drag to look around" in the middle just above the footer, until the scene reports that the viewer has moved the camera (SCENE-058); from then on it shall not come back until the page is loaded again. The hint shall be left out while a run or a step is chosen, the list of steps or "How it works" is open, the guided walk is on or the scene cannot draw (SCENE-043). It shall take no click or tap from the picture, and screen readers shall pass over it. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/floor.spec.ts` | Change | `SCENE-030`: a new test opens the page without runs on upright screens of 360 × 550, 390 × 664 and 768 × 1024: the beginning of the belt lies in the free part of the picture, the name of `intake` is shown there, from 390 × 664 on that of `check-and-record` too, and its machine is not behind "Steps"; with the first crate the camera goes there. On a laptop the whole line is shown, as before. `BOARD-086`, `SCENE-058`, `SCENE-022`: the hint is there on those screens with and without runs, clear of the footer, of "Steps" and of every name; a tap leaves it there, a drag takes it away, also after a step was chosen and let go; it is away while a step or a run is chosen, the list or "How it works" is open and after 3D is lost; it is never there on a wide screen; what lies under it can be tapped |
| `e2e/walk.spec.ts` | Change | `BOARD-086`: the hint is away during the guided walk |
| `src/board/board.test.ts` | Change | `BOARD-086`: when the hint is left out, that it goes for good once the camera was moved, also when the made-up day is switched, and that screen readers pass over it |

### Code

| File | Action | What changes |
|---|---|---|
| `src/scene/scene.ts` | Change | Where the camera starts on a tall screen without a crate; the report that the viewer moved it; names keep clear of several boxes, not of one |
| `src/scene/view.ts` | Change | Where the belt begins on the screen, for the browser tests |
| `src/board/board.ts` | Change | The hint |
| `src/main.ts` | Change | Passes the report and the hint's place between the two |
| `src/style.css` | Change | The hint's look and place, on tall screens only. It has a dark background of its own, so that it can be read over every part of the picture (BOARD-045) |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

`board` and `scene` each learn one thing of the other: where the hint stands, and that the camera was moved. Nothing else changes for them.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **What the hint promises.** A drag turns the floor around the middle of the picture; it does not slide along the line. From the new first view, a drag of a third of the screen's width to the side looks along the whole line, with the last steps far off. Close to, the steps are reached with "Steps", with the guided walk or by tapping a name, as before.
- **With crates** the phone starts at the one that changed last, as the ticket wants, so the beginning of the line is not in view then. The hint is.
- **The end of the line.** On screens smaller than that the machine of "Check and record" is in the first view, but its name has no room beside the hint. It appears once the hint has gone.
- **The first crate.** When one comes onto the floor while the visitor still has the first view, the camera goes to it, as it does today from the middle of the line.
- **A tall window on a laptop** counts as a tall screen, as it does for the camera and the panels. There the mouse turns the floor and its wheel zooms.
- **Very large text.** The hint breaks into lines within the screen's width. Where header and footer leave little of the picture, it takes its part of that; it lies under the buttons and the panels and never takes a tap.
- **Nothing is stored.** After a reload the hint is there again.
- **Order with ZZF-136 and ZZF-166.** Both are planned and will change the picture or the page: ZZF-136 lets the line grow, and the first view has to follow where it begins; ZZF-166 shows a flat view, which has no camera and so no hint. Whichever ships later takes the other in.
- **Going back.** Nothing is saved, so undoing the change takes nothing from anyone.

## Verification

- Tried in a trial copy of the page, in Safari's engine at 360 × 550, 375 × 667, 390 × 664 and 768 × 1024, without runs and with a busy day: the beginning of the belt and Intake are in view, "Check and record" stands below them, the hint is clear of names and buttons, and with a busy day the view is at the crate that changed last, as before. A drag from there to the side showed both rows of the line to their far end, and the hint was gone. All browser tests for the phone pass there.
- Typecheck, unit tests, the spec check, the build and the browser tests pass.
- On a phone, on the ticket's site, which starts without runs: the page opens at Intake with the hint. Tap Intake and close its panel: the hint is there again. Drag: it goes, and stays away.
- On a laptop the page looks as it did.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | `scene`: 3 sections, `board`: 3 sections | As predicted | |
| Specs | 2 added, 2 revised | 2 added, 2 revised | |
| Tests | 3 files | 3 files | Two unit tests and three browser tests added |
| Code | 5 files | 5 files | |

### Surprises

- The first form of the browser test waited for the first crate on each of three screens and took 19 seconds. It now does so on one, and takes 8.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 367 → 369, browser 146 → 152 over both devices, 28 of them skipped because they are for the other device |
| Checks | Typecheck, unit tests, spec check, build and browser tests pass |
| Lines changed | +42 −13 (code), +118 (tests), +12 −5 (design and specs) |
| Agent time | not measured |
| Deployed | on merge |
