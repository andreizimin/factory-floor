# CO-005: A list of the steps that takes the camera to the one picked

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-29 |
| Completed | 2026-12-29 |
| Ticket | ZZF-142 |

## Request

"Moving the camera around the floor is very hard. I want a way to pick a step from a list instead."

- "A panel on the left hand side that I can expand and hide"
- "It lists every step of the factory, in order"
- "Picking a step zooms the camera in on that exact step"
- "Picking a step also opens that step's panel (ZZF-141)"
- "It works on a phone as well as on a computer"

## Intent

A viewer can look at any step of the factory without steering the camera. A "Steps" button at the left opens a list of the ten places on the line; picking one takes the camera to it and opens a small panel that says what the step does. Clicking a step's name on the floor does the same.

## Predicted Impact

### HLD

- **The same in words:** a paragraph is added. A list names the steps in order, and choosing one shows it from close by and says what it does.
- **System Design:** in the diagram, `board` gives `scene` the chosen run or step, and `scene` gives `board` the chosen crate or step. In the table of components, `board` also owns the list of steps and a step's panel.

No tenet, goal or key decision changes.

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | The page | The "Steps" button at the left. Clicking a place's name in the scene chooses that step and no longer opens "How it works", which stays behind its own button |
| `board` | Choosing a step (new) | The list, the step's panel, how a step is let go, that a step and a run are never chosen together, and what happens on a screen without room for both the list and the panel |
| `board` | The page | On a phone, held upright or sideways, the page puts the step first: the sentence for visitors, the tickets and the replay's controls make way while the list of steps is shown or a step is chosen, and come back afterwards. Without 3D they stay, because no picture needs the room |
| `board` | Choosing a run | Choosing a run lets a chosen step go |
| `board` | Decisions & Alternatives | Rows: the list starts hidden; a step has a small panel of its own instead of "How it works" at that step; a click on the floor and a pick in the list are the same act; picking the chosen step again shows it anew, where a ticket is let go |
| `board` | Relies on | The order of the places comes from `playback`; that a click on a name chooses a step, and that the camera goes there, from `scene` |
| `scene` | The camera | Where the camera goes for a chosen step, that the viewer can then turn and zoom around it, and that everything the camera shows is placed in the part of the screen the board leaves free |
| `scene` | Crates | Which names get room first: the chosen step's before all others. No other place's name stands on the chosen step's machine or just above it, where it would seem to be that machine's name |
| `scene` | Decisions & Alternatives | A row: a step is shown from the front each time, instead of from the angle the viewer had |
| `scene` | Relies on | Which step is chosen, how much of the screen the header, the footer, the list and the panels cover, and on which screens the list makes way come from `board` |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-001` | Revise | The page shall show the title "Factory floor", the design's sentence for visitors, a choice between Live and Replay, the list of tickets, and the line that says how things stand (BOARD-030), except for what BOARD-067 leaves out. |
| `BOARD-002` | Revise | While the floor replays, the page shall show controls for everything PLAY-044 lets the viewer do, except while BOARD-067 leaves them out. |
| `BOARD-004` | Revise | When the scene reports that a place's name was clicked or tapped, the board shall choose that step as when the viewer chooses it in the list of steps (BOARD-061, BOARD-064). |
| `BOARD-020` | Revise | When the viewer chooses an entry of the list, or the scene reports a chosen crate, that one run shall be chosen, whichever other runs its ticket has, and any other run and any step shall be let go. |
| `BOARD-021` | Revise | When the viewer chooses the chosen entry or crate again, closes the panel, or presses Escape and the order of BOARD-063 comes to the run, the run shall be let go. |
| `BOARD-060` | Add | The page shall offer at its left edge a button "Steps" that shows and hides a list of the ten places of PLAY-001, in that order and by the names they have in the scene; the list shall be hidden when the page opens. |
| `BOARD-061` | Add | When the viewer chooses a step in the list of steps, that step shall be chosen and marked in the list, to screen readers too, and any other step and any run shall be let go; when it was already chosen, it shall stay so and the board shall ask the scene to show it anew (SCENE-037). A chosen step shall stay chosen when the made-up day is switched on or off. |
| `BOARD-062` | Add | While a step is chosen, the board shall show a panel with the step's name and its sentence from "How it works" (BOARD-003); when a step is chosen while "How it works" is open, "How it works" shall close. |
| `BOARD-063` | Add | When the viewer closes the panel of a chosen step, the step shall be let go; and when the viewer presses Escape, the board shall do the first of these that applies: close "How it works", hide the list of steps where it lies over a panel (BOARD-064), let the chosen step or run go, hide the list of steps. |
| `BOARD-064` | Add | While the screen is taller than wide or narrower than 64 rem, the list of steps shall be hidden when a step or a run is chosen in any way or "How it works" is opened, and also when the screen takes this shape while a step or a run is chosen or "How it works" is open; while it is shown it shall lie over any panel and over the footer; on any other screen it shall stay as the viewer left it and stand between the header and the footer without covering them or a panel. |
| `BOARD-065` | Add | The list of steps and a step's panel shall lie within the screen and be scrollable where they do not fit, also while the scene cannot draw (SCENE-043), and the list shall never cover the button "Steps". |
| `BOARD-066` | Add | When the list of steps is hidden while the keyboard's focus is in it, the focus shall go to the step's panel if a step was chosen, and to the button "Steps" otherwise; when a step is let go while the focus is in its panel, the focus shall go to that step in the list, or to the button "Steps" while the list is hidden. |
| `BOARD-067` | Add | While the scene can draw, the screen is less than 30 rem high or less than 44 rem wide, and the list of steps is shown or a step is chosen, the page shall leave out the sentence for visitors, the list of tickets and the controls of a replay. With text at its usual size, live or in a replay, with the made-up day on or off, and whatever the line of BOARD-030 and the words of BOARD-007 say, the header and the footer shall then leave at least two fifths of the height free on every sideways screen at least 640 CSS pixels wide and 340 high, and the header, the footer and the step's panel together at least three tenths on every upright screen at least 360 CSS pixels wide and 550 high; and on a screen less than 30 rem high the step's panel shall show its name and its whole sentence without scrolling. |
| `SCENE-022` | Revise | If there is no room for every name, then the scene shall show that of the chosen step first, then those of crates, then those of places where a crate is, then the others; and while a step is chosen, the scene shall not show another place's name where it would stand on that step's machine or barrier or within 48 pixels above it. |
| `SCENE-030` | Revise | While no run and no step is chosen and the viewer has not moved the camera, the camera shall show the whole line on a screen at least as wide as it is high, and on any other screen the part of the line around the crate whose run changed last by the times in its record, or in a replay the run being replayed. |
| `SCENE-033` | Revise | When a chosen run or step is let go and nothing else is chosen, or a chosen run's crate is not shown, the camera shall go back to what SCENE-030 describes. |
| `SCENE-034` | Revise | When the viewer has moved the camera while no run and no step is chosen, the camera shall stay as the viewer left it until a run or a step is chosen or let go. |
| `SCENE-035` | Revise | When the viewer clicks or taps a crate, the scene shall report its run as chosen (BOARD-020), and when the viewer clicks or taps a place's name, it shall report that place to the board (BOARD-004); a press that moves more than six pixels shall do neither. |
| `SCENE-037` | Add | When a step is chosen, also when it was chosen already, the camera shall go to it and show its machine or barrier from the front, whole and with its name, as close as the free part of the screen (SCENE-038) allows within the limits of SCENE-031, and shall keep it so when the free part changes; once the viewer turns the camera or moves it closer or away, also while it is on its way, it shall still arrive at the step but keep the angle or distance the viewer gives it, until a step or run is chosen or let go. |
| `SCENE-038` | Add | The middle of the picture shall be the middle of the part of the screen that the page's header and footer, the open list of steps and an open panel of a step or run leave free, except that on a screen where BOARD-064 hides the list, the list shall not count; and the whole line of SCENE-030, the shelf included, shall lie within that part as far as the limits of SCENE-031 allow. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/board/board.test.ts` | Change | `BOARD-004`, `BOARD-020`, `BOARD-060` to `BOARD-064`, `BOARD-066`; and that the made-up day keeps a chosen step |
| `src/scene/scene.test.ts` | Change | `SCENE-037`, `SCENE-038`: how far away the camera stands for a given free part of the screen |
| `e2e/floor.spec.ts` | Change | `BOARD-004`, `BOARD-060`, `BOARD-061`, `BOARD-064` to `BOARD-067`, `SCENE-022` (with each step chosen), `SCENE-033`, `SCENE-034`, `SCENE-035`, `SCENE-037` (also after a drag on the way, a changed size of the window, and choosing the step again), `SCENE-038` (the whole line and the shelf beside the open list, and a followed crate), and `SCENE-036`, `BOARD-040`, `BOARD-043`, `BOARD-045` with the list and a step's panel open; on the laptop and the phone, and without 3D. The test that a click on a name opens "How it works" is replaced |
| `e2e/saved-data.spec.ts` | Change | `BOARD-051`: using the list and choosing a step save nothing either |

### Code

| File | Action | What changes |
|---|---|---|
| `src/board/board.ts` | Change | The button, the list, the step's panel, choosing and letting go, the order in which Escape closes things |
| `src/style.css` | Change | The look and place of the list and the step's panel on a computer, on a phone and without 3D |
| `src/scene/scene.ts` | Change | The camera goes to a chosen step and makes room for the open list and panels; a click on a name reports the step |
| `src/scene/look.ts` | Change | A calculation, without 3D, of how far away the camera must stand |
| `src/scene/machines.ts` | Change | Each machine and barrier says how much room it takes |
| `src/scene/view.ts` | Change | The browser tests can ask where the chosen step's machine is on the screen |
| `src/main.ts` | Change | Passes the chosen step to the scene, clicks on names to the board, and which parts of the screen the board covers at the sides |

### Other

- `docs/change-orders/README.md`: this change order's row.
- No dependency, asset or deploy change.

## Cross-Segment Effects

The change is mainly in `board`. `scene` absorbs a second thing that can be chosen, and its click on a name now chooses a step. `playback`, `feed` and `hosting` are not touched: a replay goes on while a step is chosen, and the camera stays at the step. With a ticket chosen, its crate now stands in the middle of what its panel leaves free on a computer, instead of in the middle of the screen; that follows from the one rule for all cases (SCENE-038).

## Decisions Needed

1. ZZF-141, which gives a step its own panel, is not built. What opens for now? Recommended: a small panel for that one step.
   **Answer (Andrei, 2026-12-29):** a small panel, with the step's name and the sentence the page already has. ZZF-141 later adds the setup details to it.
2. Is the list hidden or open when the page opens on a computer? Recommended: hidden.
   **Answer (Andrei, 2026-12-29):** hidden, behind a "Steps" button at the left.
3. Does clicking a step's name on the floor do the same as picking it in the list? Recommended: yes.
   **Answer (Andrei, 2026-12-29):** yes. "How it works" stays available from its button.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **"Every step" is read as the ten places on the line,** Andrei's two approvals included, because that is what stands on the floor.
- **Room on a phone.** The list, a panel and the picture do not fit together, so the list goes away once anything is picked. The step's panel stands where a ticket's panel stands today: at the bottom under the picture on a phone held upright, at the right on one held sideways. A ticket's panel does not move. One rule, taller than wide or narrower than 64 rem, decides in all parts of the page whether the list makes way; the limit follows the browser's text size.
- **A phone** has little room between the header and the footer: 21 pixels were measured on a sideways screen 750 wide and 340 high with the made-up day. On an upright one, 390 wide and 664 high, a replay left so little that picking a step moved the camera away from it, to a distance of 92 where it stood at 40 before. Therefore the sentence, the tickets and the replay's controls make way on both while a step is chosen (BOARD-067). Tried out on that upright screen, the camera then stands at 18 to 27. The tickets and the controls come back when the step is let go. A ticket's own panel lacks room on a sideways phone today; that is ZZF-195.
- **Without 3D** nothing zooms, but the list and the step's panel work. A ticket's panel opens off the screen there on a phone (ZZF-118). The step's panel is placed so that it does not share that fault; the ticket's panel is left to ZZF-118.
- **A press on the picture while the camera is on its way** must not leave it halfway: it still arrives at the step (SCENE-037).
- **A very small free area,** such as with text at twice its size, may be too small for a whole machine at the farthest distance allowed. The camera then stands at that distance.
- **Picking the chosen step again** does not let it go, as it does for a ticket. Someone who has turned the camera away picks the step again to get back to it, above all on a phone, where the list has closed meanwhile. The panel's close button and Escape lead back to the whole floor.
- **Going from step to step on a phone** takes two taps each time, because the list closes after a pick. ZZF-147 adds back and forward buttons.
- **A very short phone,** such as 320 by 568, still shows a step from farther away than the camera stood before. It is whole and in the middle there.
- **A name that is left out** because it would stand on the chosen machine cannot be clicked meanwhile. That step is still in the list.
- **A replay on a phone** goes on while a step is chosen, and cannot be paused until the step is let go.
- **"How it works" loses its way in from the floor.** A visitor who clicks a name now gets the one sentence for that step, and the button for all of them.
- **Other tickets under way.** ZZF-146 (a show when a step is picked) and ZZF-148 (where a human is involved) are being worked on at the same time and touch the same files. Whichever is released later is merged with the earlier one. ZZF-146 builds on the choosing of a step that this change adds.

## Verification

- The new and changed tests fail before the code is written, apart from those that check existing behavior with the list open.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site, on a computer and on a phone held upright and sideways: open Steps, pick several steps in a row, first and last included, and see each machine whole and in the middle, with its panel; turn and zoom from there and pick the same step again; close the panel and see the whole floor again, on a computer beside the open list with the shelf in view; click a step's name on the floor. On an upright phone, also pick steps during a replay, and see each one larger than the machines were before.
- The release to production follows the approval of the result.

---

## Outcome

The change was built twice. The review of the first build, on the ticket's own site, led to the amended change order; both builds are described here.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 2 changes | 2 changes | |
| LLDs | 10 rows | 10 rows | |
| Specs | +10 ~10 −0 | +10 ~10 −0 | Worded as in the table above, but for the end of the first half of SCENE-038: see the first surprise |
| Tests | 4 files | 4 files | |
| Code | 7 files | 7 files | |

### Surprises

- **CO-004 was released first** and changed the same files. Its rules and these are combined as follows. On a tall screen the picture also moves up for "How it works", as CO-004 has it, so SCENE-038 names that too. A thumbs up also stays above the panel of a step. It hides the name of a chosen step that would stand in front of it, as SCENE-024 says of every place. At a barrier the camera fits the barrier and its name, not the person beside it, who is in the picture all the same; on a phone the button "Steps" covers a corner of that figure.
- **Names.** On a small screen the name of the chosen step could lose its room to a neighbor's, and names of other steps stood on the chosen machine as if they were its own. The first was found while building, the second by the review. SCENE-022 now settles both.
- **How close a phone gets.** The first build gave the step room only on a phone held sideways. On an upright one a replay left so little that picking a step moved the camera away from it. The review found that, and BOARD-067 now covers both.
- **A test that measured too early.** The test for a phone held sideways could look at the page before it had measured itself after a change of size. It now waits for that.
- **Time on the test server.** The first run of the new browser tests went over the server's limit of 25 minutes, because it draws without a graphics chip. The tests that look only at where the camera ends up now run with reduced motion, and two use a smaller window. That was not enough for every run. Sharing the longest file between the server's two workers was not either: two tests that painted at once could take longer than 30 seconds to open the page, and one failed. Now, on the laptop, only the three tests about the drawing itself paint the picture; on the phone every test does. With software drawing on a Mac the suite takes 2m19s with the tests of CO-004, where it took 9m19s without them.
- **A press that stays in place** counted as moving the camera. It no longer does, so a tap while the camera is on its way does not freeze its angle.

### Checks

- The twelve new unit tests failed before the code was written. The browser tests of the first build were first run with its code in place; those of the second failed before its code was written.
- The heaviest browser tests also passed with software drawing, as on the test server.
- Measured with each of the ten steps chosen, in a replay of the made-up day: the camera stands at 18 to 27 on a screen of 390×664, 19 to 28 at 360×640, 23 to 36 at 375×553 and 29 to 54 at 320×568. No other place's name stood on a machine.
- The first build was seen in a browser at 1280×800, 390×740, 390×664, 740×340 and 640×340, and without 3D at the first two; the second, together with CO-004, at 1280×800 and 390×664.

### Commits

| Hash | Message |
|---|---|
| `5f54503` | CO-005: A list of the steps that takes the camera to the one picked |
| `815e28c`, `e6216c0` | The first Outcome, and faster browser tests |
| `9adc88e` | The amended change order |
| `4ab31ae` | CO-005: A phone gives the picked step its room, and no other name on it |
| `21d3c37` | The second Outcome |
| `49eb3ba` | Merge main, with CO-004 |
| `fa46426` | CO-005: Browser tests share the workers and paint only where it matters |
| `882d37b` | CO-005: On the laptop only tests about the drawing paint the picture |

This Outcome is in a commit of its own after it.

### Measurements

| | |
|---|---|
| Tests before → after | unit 213 → 225, browser 68 → 88 (6 of the 20 new ones skipped on the phone), counted with CO-004 |
| Lines changed | +301 −62 (code), +535 −24 (tests), +64 −22 (docs, without the change orders) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
