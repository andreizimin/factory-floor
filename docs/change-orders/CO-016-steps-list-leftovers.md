# CO-016: The Steps list shows that it goes on, stays in reach and is heard

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-202 |

## Request

"The Steps list is live. Its reviewers found nothing serious, but left these four small problems.

1. The list shows that it goes on. In a replay on a computer (seen at 1280 × 800), the open list is cut off right after '9 Deploy to prod', and nothing shows that it scrolls. A person can think there are nine steps and miss 'Check and record'.
2. At Gate, the ticket being checked can be seen.
3. The Steps button can be pressed with very large text on a phone. With the browser's text size at 200% on a 390 × 664 screen, the header is 744 pixels high and covers the button and the list. At 150% both work.
4. A screen reader hears that a step's panel has opened, on a computer too. There the focus stays in the list and nothing is announced. On a phone the focus moves to the panel."

The second point is done: ZZF-205 (CO-014) opened the Gate so that the ticket in it can be seen. This change order is about the other three.

## Intent

Whoever opens the list of steps can find all ten of them: seeing that there are more below, with text twice as large on a phone held upright, and with a screen reader on a computer. Today the list can end at the edge of a row as if it were complete, the header covers the button and the list when text is very large, and a step's panel opens without a word.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | Choosing a step | What shows that the list goes on; what stays in reach with very large text on an upright screen; when a screen reader is told of a chosen step |
| `board` | For everyone | A chosen step is among what a screen reader is told |
| `board` | Decisions & Alternatives | Two rows: a mark over the list's lower edge instead of a list cut in the middle of a row or a scroll bar; a header that scrolls instead of one that leaves things out |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-082` | Add | While the list of steps is shown and its last step is not whole in sight because the list scrolls, a mark at the list's lower edge shall show that more follows; otherwise there shall be none. The mark shall take no click or tap from the step beneath it, shall never cover the step that has the keyboard's focus, and screen readers shall pass over it. |
| `BOARD-083` | Add | With text at up to twice its usual size, on every upright screen at least 360 CSS pixels wide and 550 high, and while no panel, no "How it works" and no guided walk is open, the button "Steps" shall be whole in sight and nothing shall cover it, and the list it opens shall begin below the header and show at least one whole step; what does not fit into the header or the footer shall be reached there by scrolling. |
| `BOARD-084` | Add | When a step that was not chosen already is chosen and the keyboard's focus does not move to its panel, the page shall announce the step's name and its sentence to screen readers once, live and in a replay. When the step has been let go, choosing it again shall announce it again. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/board/board.test.ts` | Change | `BOARD-084`: chosen from the list on a wide screen, from the scene, and in a replay; not where the focus moves to the panel, on a small screen and when a click in the scene ends the guided walk; again after it was let go; the words are gone when it is let go, and news of a run that came after them stays |
| `e2e/floor.spec.ts` | Change | `BOARD-082`: on 1280 × 800 in a replay of the made-up day and on 1280 × 600, the mark is there, goes at the end of the list and comes back; a click on it chooses the step beneath; with the keyboard through all ten, the focused step is never under it; no mark where all ten fit. `BOARD-083`: at 200% on 360 × 550, 390 × 664 and 390 × 844, live and in a replay: the button is what is found at its own place, the list shows a whole step, and "Replay" and the last ticket can be scrolled to; at the usual size on the same screens neither the header nor the footer scrolls |

### Code

| File | Action | What changes |
|---|---|---|
| `src/board/board.ts` | Change | The mark and when it is there; the announcement of a chosen step |
| `src/main.ts` | Change | Tells the board when the room of the list has changed |
| `src/style.css` | Change | The mark; on an upright screen the header takes at most 45% of the height and the footer leaves room for the button, and both scroll beyond that |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None. The scene already measures the header and the footer, whatever their height is, to find the free part of the screen (SCENE-038).

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **The mark hides a part of a step.** It lies over the last row in sight, fading it out. That row can still be clicked through the mark, and the list makes room for the mark when the keyboard moves the focus.
- **A header that scrolls** can hide its own last buttons. With text at 200% on a phone that is better than today, where it covers the rest of the page. At the usual size nothing changes: on 7 upright screens from 360 × 550 on, live, in a replay, with the made-up day and before anything can be replayed, neither header nor footer scrolled in a trial.
- **Text at 150%** on a phone: the header is 393 pixels high there and covered no button. It now scrolls too, at 299 pixels on 390 × 664.
- **A step's panel with very large text** still covers the button "Steps" on a small phone. Its close button is in sight, and closing it gives the button back.
- **A phone held sideways, and a wide screen, with very large text** are not part of this. There the header and footer leave room for less than one step. ZZF-169, ZZF-189 and ZZF-195 are about what else is covered on phones.
- **Heard twice.** When the focus moves to the panel, a screen reader reads the panel's name by itself, so nothing is announced then. Choosing the chosen step again opens nothing new and is not announced.
- **Two things to hear at the same moment.** A ticket that moves on right after a step was chosen replaces the step's words, as one ticket's news replaces another's today. Letting the step go takes away only its own words.
- **Going back.** Nothing is saved, so undoing the change takes nothing from anyone.

## Verification

- Tried in a trial copy of the page, in a browser: in a replay of the busy day at 1280 × 800 the mark stands over step 8, goes when the list is scrolled to its end, and never covers the focused step on the way through with the Tab key. At 200% on 390 × 664 the button is at 323 to 411 pixels, below a header that ends at 299, and the list shows two steps. The same holds, live and in a replay of the busy day, on 360 × 550, 390 × 844, 500 × 550 and 700 × 900: nothing covers the button, and at least one whole step is in sight.
- Typecheck, unit tests, the spec check, the build and the browser tests pass.
- On the ticket's site, on a computer: turn on the "Busy day", press Replay, then Steps. A small arrow at the list's lower edge shows that there is more. Scroll down: after "Check and record" it is gone.
- On a computer with VoiceOver on: choose a step in the open list. Its name and sentence are read out.
- On a phone held upright, with the browser's text size at 200%: the Steps button is in sight, opens the list, and the list scrolls to its end.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | `board` § Choosing a step, § For everyone, 2 decisions | As predicted | |
| Specs | 3 added | 3 added | |
| Tests | 2 files | 2 files | |
| Code | 3 files | 3 files | |

### Surprises

- The mark goes one frame after the list has reached its end, because the page hears of scrolling only then. For that frame it lies over the last step.
- The first version watched the list's size while it changed that size. Safari reports this as an error, which fails eight of the phone's browser tests. They had failed in the first local run too, but the end of the output was read and not the failures above it, so GitHub found it. The list is now measured when it opens and when the header, the footer or the window changes.

### Commits

Two commits on this branch after the change order's, the second with the fix for Safari.

### Measurements

| | |
|---|---|
| Tests before → after | unit 365 → 367, browser 138 → 142, of which 28 are skipped because they are for the other device |
| Checks | typecheck, unit tests, spec check, build and browser tests pass on a laptop. Both new browser tests and both new unit tests fail without the change |
| Lines changed | see the pull request |
| Agent time | not measured |
| Deployed | on merge |
