# CO-017: Without 3D, a ticket and "How it works" open within the screen

| | |
|---|---|
| Type | Bug |
| Status | Proposed |
| Requested | 2026-12-28 |
| Approved | |
| Completed | |
| Ticket | ZZF-118 |

## Request

"When a phone's browser cannot draw in 3D, the list of tickets takes the place of the picture. Tapping a ticket there should open its panel, but the panel opens above the top of the screen, where it cannot be read or closed by touch. To the visitor, the tap seems to do nothing. It happens both when 3D was never available and when it is lost while the page is open. Phones that can draw in 3D are not affected.

Without 3D, both panels" (the ticket's and "How it works") "open fully within the screen, at phone and laptop sizes, and can be read, scrolled and closed by touch and by keyboard. With 3D nothing changes."

The ticket also names two problems with text at twice its size while 3D works, to be repaired here if the cause is the same: on a phone the lower part of the page covers Live, Replay and most of "Busy day", and on a laptop a ticket's panel shrinks to a strip.

## Intent

A visitor whose browser cannot draw in 3D can open a ticket and "How it works", read them and close them. Today both stand above the footer, as they do with 3D; but without 3D the footer holds the tickets and fills the page, so on a phone the panels end up above the top of the screen, and on a low laptop window they are a strip 30 pixels high. This breaks BOARD-034, by which the list and the panel take the scene's place.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | Choosing a step | Its last paragraph, about what differs without 3D, says where the panels stand then: at the lower edge of the screen, all in the same place |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-085` | Add | While the scene cannot draw (SCENE-043), the panel of a chosen run and "How it works" shall open whole within the screen, with their close button in sight, and be scrollable where their content does not fit, on every screen at least 360 CSS pixels wide and 550 high and every sideways screen at least 640 wide and 340 high, with text at up to twice its usual size. With text at its usual size they shall cover neither the header nor the button "Steps". |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/floor.spec.ts` | Change | `BOARD-085`: a new test opens a ticket and "How it works" without 3D on eight screens, from 360 × 550 to 1280 × 800, at the usual text size and at twice that. Each time the panel and its close button are whole within the screen, nothing covers the close button, the panel's end can be scrolled to, and the panel closes, with the button or with Escape. `SCENE-043`, `BOARD-034`: the test "when 3D is lost the list stands in" also checks that the panel is within the screen |

### Code

| File | Action | What changes |
|---|---|---|
| `src/style.css` | Change | The rule that places a step's panel and the guided walk's without 3D applies to every panel, and leaves each at least 45% of the screen's height when very large text makes the header high |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **With 3D nothing changes.** The rule counts only while the page says that it cannot draw.
- **On a laptop without 3D** the two panels move from the upper right to the lower right, where a step's panel already stands.
- **The panel covers tickets** of the list behind it on a phone. Closing it gives them back, as with a step's panel today.
- **Text at twice its size:** the header is then so high that a panel may cover its lower part or the button "Steps". Closing the panel gives them back.
- **Held sideways with text at twice its size,** the header is higher than a small screen and covers the tickets, with 3D and without. They can be chosen there with the keyboard only, and the test does so. CO-016 left very large text on a sideways phone out as well.
- **The two problems with 3D and very large text** have other causes. The phone's is taken care of by CO-016 (ZZF-202), which keeps the header to less than half of the screen and lets it scroll. The laptop's strip stays: a ticket's panel is 61 pixels high at 1280 × 800 with text at twice its size, because the header and the footer leave no more. To repair it, one of them has to give way, which is a choice of its own and needs a ticket of its own.
- **Order with ZZF-202.** Both change `src/style.css`, in different rules. This change was tried on top of it.
- **Going back.** Nothing is saved, so undoing the change takes nothing from anyone.

## Verification

- Tried in a trial copy of the page that includes CO-016: before the change a ticket's panel stood from 494 to 296 pixels above the top of a 360 × 550 screen; after it, both panels are whole within the screen on all sizes of the test, and so is a step's. The new test fails on the page as it is and passes with the change, in Chrome and Safari's engine; all other browser tests pass with it too.
- Typecheck, unit tests, the spec check, the build and the browser tests pass.
- On the ticket's site, on a computer whose browser has graphics acceleration switched off so that the page says "This browser cannot draw the floor": make the window as narrow as a phone, turn on "Busy day" and choose a ticket. Its panel opens at the lower edge of the screen and can be read and closed. The same holds for "How it works".
- On a phone with 3D: a ticket's panel opens where it did before.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | n changes | n changes | |
| LLDs | n sections | n sections | |
| Specs | +a ~r −d | +a ~r −d | |
| Tests | n files | n files | |
| Code | n files | n files | |

### Surprises

Anything the prediction missed or got wrong, and why: a hidden dependency, a spec that turned out ambiguous, a test that exposed a wrong assumption.

### Commits

| Hash | Message |
|---|---|
| `abc1234` | ... |

### Measurements

| | |
|---|---|
| Tests before → after | unit n → n, browser n → n |
| Lines changed | +n −n (code), +n −n (tests), +n −n (docs) |
| Agent time | approximate active time |
| Deployed | YYYY-MM-DD, or not deployed |
