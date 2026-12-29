# CO-003: Say when there is nothing to replay

| | |
|---|---|
| Type | Bug |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-28 |
| Completed | 2026-12-28 |
| Ticket | ZZF-116 |

## Request

"When no run has ended yet, pressing **Replay** does nothing: the button is not highlighted, the floor stays as it is and no message says why. A visitor will think the page is broken."

"A visitor can tell that there is nothing to replay yet, without having to press the button to find out. As soon as a run has ended, Replay works as it does now."

"The reason must also reach people who use a phone, a keyboard or a screen reader, so a hint that appears only under the mouse is not enough."

## Intent

While no run has ended, the Replay button looks unavailable and the words "Nothing to replay yet" stand under it. Today the button looks usable, and pressing it does nothing. No spec is violated: that there is no replay then is intended, but no spec says what the button shows. PLAY-048 also speaks only of a page without any runs, while the page behaves the same when the only runs are still open.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | The page | While no run has ended, Replay is shown as unavailable with "Nothing to replay yet" under it; until the factory's first answer the button is unavailable without these words, because the page does not know yet |
| `board` | Decisions & Alternatives | A row: an unavailable button with its reason always in sight, instead of hiding the button, a message after pressing it, or a hint under the mouse |
| `board` | Relies on | That there is a replay only once a run has ended comes from `playback` |
| `playback` | Replay | Says that there is nothing to replay as long as no run has ended, also while runs are open; today it speaks only of a page without runs |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-007` | Add | While none of the page's runs has ended, the page shall show Replay as unavailable, to screen readers too, and keep it reachable with the keyboard; and unless the feed's state is `waiting`, it shall show "Nothing to replay yet" under the choice between Live and Replay and give these words to screen readers as the button's description. |
| `PLAY-048` | Revise | While no run has ended, there shall be no replay, and the viewer's choice of it shall change nothing; while there are no runs, the line and the shelf shall be empty. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/board/board.test.ts` | Change | `BOARD-007`: without runs, with only open runs, before the first answer, and once a run has ended |
| `src/playback/playback.test.ts` | Change | `PLAY-048`: with only open runs, choosing the replay changes nothing, also after a run has ended later |
| `e2e/floor.spec.ts` | Change | `BOARD-007`, with `BOARD-040`, `BOARD-043` and `BOARD-045` in that state: the words are in sight on the laptop and the phone, the button can be reached with the keyboard, nothing scrolls sideways at 360 pixels or with text at twice its size, and the words and the button keep the contrast |

### Code

| File | Action | What changes |
|---|---|---|
| `src/playback/playback.ts` | Change | The rule "a run has ended" becomes one function, used by playback and by the board; what playback does stays the same |
| `src/board/board.ts` | Change | The button's unavailable state, the words under it and their link to the button |
| `src/style.css` | Change | The look of the unavailable button and of the words |

### Other

- `docs/change-orders/README.md`: this change order's row.

## Cross-Segment Effects

- `playback` offers its existing rule to `board`, so that the button and the floor cannot disagree. PLAY-048 is reworded to say what playback already does; its behavior does not change.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **The button must not be switched off in the browser's own way** (`disabled`). A keyboard would then skip it, and its reason would not be heard. It is marked with `aria-disabled` instead, and pressing it still does nothing.
- **An unavailable button is usually faint,** but BOARD-045 asks for a contrast of 4.5 to 1 for all text. It is set apart by a softer color that keeps this contrast.
- **The header gets a line taller on a phone** while the words are there, and shorter when the first run ends. The panels already follow the header's height.
- **Before the first answer the page knows nothing about runs.** The words would flash each time the page opens, so they wait for the answer. The line below the picture says "Asking the factory" meanwhile.
- **If the factory cannot be reached and the page never had a run,** the words are shown too, beside the line that says it cannot be reached. ZZF-167 is about that line and is not part of this change.
- **The words are not announced** when they appear or go. A screen reader gives them at the button.

## Verification

- The new tests of `BOARD-007` fail before the change and pass after it. That of `PLAY-048` holds already, because the behavior is there.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site, on a laptop and a phone, without Busy day and as long as no run has ended: Replay looks unavailable and "Nothing to replay yet" stands under it. With Busy day on and a run ended, the words are gone and Replay plays.
- The release to production follows the approval of the result.

---

## Outcome

Written before the first deploy.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | 4 sections | 4 sections | The design of `board` also says why the words are shown when the first answer never comes or cannot be understood |
| Specs | +1 ~1 −0 | +1 ~1 −0 | Worded as in the table above |
| Tests | 3 files | 3 files | |
| Code | 3 files | 3 files | |

### What the review of the plan led to

- Replay is unavailable from the moment the page is built, before it has any data.
- The unavailable button has a clearly softer color and no pointer. A browser test checks both.
- The tests check that the description for screen readers is gone, not only hidden, once a run has ended.
- The test of `PLAY-048` checks that a choice made too early is not remembered. The spec line stays as approved.
- The browser test also covers a phone held sideways. There the header does not hold more lines than before, because the title's text beside the buttons is taller.

### Checks

- The two unit tests of `BOARD-007` failed before the code was written, and that of `PLAY-048` passed, as predicted. The browser test was first run with the code in place.
- Seen in a browser without runs, at the sizes of a laptop, a phone, and a phone held sideways with "How it works" open.

### Surprises

None. The measuring of contrast in `e2e/floor.spec.ts` became a function of its own, so that two tests can use it.

### Commits

| Hash | Message |
|---|---|
| `9522cd2` | CO-003: Say when there is nothing to replay |

This Outcome is in a commit of its own after it.

### Measurements

| | |
|---|---|
| Tests before → after | unit 160 → 163, browser 42 → 44 |
| Lines changed | +27 −7 (code), +112 −27 (tests), +7 −2 (docs, without this file and its row) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
