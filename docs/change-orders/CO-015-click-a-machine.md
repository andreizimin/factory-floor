# CO-015: Clicking a machine picks its step

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-204 |

## Request

"On the 3D floor, only a step's name or the Steps list picks a step. Clicking the machine itself does nothing. Clicking or tapping a machine does the same as clicking its step's name: the step's panel opens and its show plays, under the same rules as today. On a computer, the pointer shows that a machine can be clicked. Clicking a ticket's crate still picks the ticket, also when it stands in or in front of a machine. Dragging to turn the camera, or pinching to zoom, never picks a step by accident."

## Intent

A visitor who wants to know what a machine does clicks the machine. Today nothing happens, and the small name below it is the only thing in the picture that answers. Afterwards a click or tap on a machine, or on the barrier of an approval, chooses its step exactly as its name does, and a computer's pointer shows it beforehand. Tickets keep their place: a click on a crate chooses the ticket, wherever the crate stands.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `scene` | The camera | A click or tap on a machine or barrier chooses its step, as one on its name does; what counts as on a machine and what as on a crate; the pointer |
| `scene` | Decisions & Alternatives | Two rows: a crate that stands in a machine wins over the machine; the gaps of a machine count as the machine |
| `board` | The page, The guided walk, Decisions & Alternatives, Relies on | Where a click on a place's name is described, its machine or barrier is named too |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `SCENE-035` | Revise | When the viewer clicks or taps a crate (SCENE-056), the scene shall report its run as chosen (BOARD-020), and when the viewer clicks or taps a place's name, or its machine or barrier (SCENE-056), it shall report that place to the board (BOARD-004). A press on the picture that moves more than six pixels, during which a second finger touches the picture, or that is made with another button of the mouse than the main one, shall do neither. |
| `SCENE-056` | Add | A point of the picture shall count as on the nearest crate there, unless before that crate lies a part of a machine or barrier whose room (the box around it that SCENE-037 shows whole) is more than half a crate's width away from the crate. Any other point shall count as on the machine or barrier whose part is the nearest there, and where there is no part, as on the one whose room is the nearest there. People, a thumbs up and what only a show brings shall not count. |
| `SCENE-057` | Add | When a mouse moves over the picture with no button pressed, the pointer shall be the one for links where a click would choose a run or a step, and an open hand elsewhere. |
| `BOARD-004` | Revise | When the scene reports that a place's name, machine or barrier was clicked or tapped, the board shall choose that step as when the viewer chooses it in the list of steps (BOARD-061, BOARD-064). |
| `BOARD-074` | Revise | The walk's panel shall have a button that pauses the walk and goes on with it, and one that leaves it; Escape shall leave it too. When the scene reports a clicked crate, or a clicked name, machine or barrier of a place, during the walk, the board shall leave the walk and choose that run or step. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/scene/scene.test.ts` | Change | `SCENE-056`, with the real machines and no picture: each of the ten places is found from the front; the Gate through its arch; a crate at each place from the front and the sides; a crate in the Gate behind one of its posts; a crate behind another machine, where the machine is found; a place during its show, when the light and what the show brings are in the way; nothing beside the line |
| `e2e/floor.spec.ts` | Change | `SCENE-035`, `SCENE-057`, `BOARD-004`: a click on a machine opens the same panel and starts the same show as its name; so does a tap on the phone; a click on a crate in front of a machine chooses the ticket; the pointer over a machine and beside the line; a drag that begins on a machine, a second finger and the right button choose nothing |
| `e2e/walk.spec.ts` | Change | `BOARD-074`: a click on a machine leaves the walk for that step |

### Code

| File | Action | What changes |
|---|---|---|
| `src/scene/pick.ts` | Add | What a point of the picture is on: a crate, a place or nothing |
| `src/scene/machines.ts` | Change | A machine hands out its body, and not only its room |
| `src/scene/scene.ts` | Change | Clicks and the pointer go by `pick.ts`; only the main button counts |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

- `board` gets the same report for a machine as for a name. It does not learn which of the two was clicked, so the panel, the show and the guided walk follow the rules they have. Only the wording of its specs and its design changes.
- `playback` is not touched.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **A click beside a machine.** The box around a machine is larger than what is seen of it, above all at the two barriers, whose arm needs room to swing. A click in a gap of a machine or close to its edge therefore picks it. That is wanted on a phone, where a finger is wider than a post. What is seen always goes first: a part of another machine at that point wins over the box.
- **A crate inside a machine.** At the Gate, at Build and at Check and record a part of the machine can stand before the crate. The crate wins there, also where that part hides it, which from behind the Gate can be all of it. The ticket is what moves, and the machine has enough other room to be clicked.
- **A crate behind a machine** is not seen, so the click picks the machine the viewer sees. The identifier above the crate does not react to clicks, as today.
- **A right click on a crate** chooses its ticket today. Afterwards it does nothing, because the same press on a machine would open a panel together with the browser's menu.
- **Choosing again.** A second click on the same machine starts its show again, as a second click on its name does (BOARD-061). A double click starts it twice, the second time from its beginning.
- **A drag or a pinch that begins on a machine** picks nothing: the press has moved more than six pixels, or a second finger has come. A press that the browser takes over never ends as a click.
- **Keyboard and screen reader.** They reach each step through the list of steps, which stays as it is. The machines are one more way for a pointer, not the only one.
- **Smoothness.** What is under the pointer is looked up once for each movement of the mouse, for all ten machines. That took 0.2 milliseconds in a trial; a frame has 16.
- **Without 3D** there is no picture to click. The list of steps stands in, as before.
- **Going back.** Undoing the change takes nothing from anyone: nothing is saved.

## Verification

- Tried in a trial copy of the page: on a laptop's screen a click on Intake opens its panel, the pointer changes over it and not beside the line, and the right button and a drag open nothing; on a phone's screen a tap on the Gate opens its panel, and one on the crate there opens the ticket.
- Typecheck, unit tests, the spec check, the build and the browser tests pass.
- On the ticket's site, on a computer: move the mouse over the line. The pointer changes over each machine and both barriers, and not beside the line. Click three machines: each opens the same panel as its name and puts on its show. With the "Busy day" on, click a crate that stands at a machine: its ticket opens. Drag from a machine: the camera turns and no panel opens.
- On a phone, upright: tap a machine, then pinch and drag with the fingers on machines. Only the tap opens a panel.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | `scene` § The camera, 2 decisions; `board` § The page, § The guided walk, Decisions, Relies on | As predicted | |
| Specs | 2 added, 3 revised | 2 added, 3 revised | |
| Tests | 3 files | 3 files | |
| Code | 3 files | 3 files | |

### Surprises

- Three machines have light or smoke that the scene draws as a shape: the scanner's light at the Gate, the ring of Deploy to dev and the steam of the rocket. The scanner's light is there even when it is dark, and wider than the arch. None of it counts as a part of a machine; the design says so, and a test holds it for the Gate and Deploy to dev.
- A crate at Intake, Change order, Deploy to dev, Preview or Deploy to prod stands before its machine and not in it. Seen from behind, that machine hides it, and the click is on the machine, as SCENE-056 says.
- A browser test can put only one finger on the phone's screen. The second finger is made up in the page.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 338 → 364, browser 130 → 138, of which 26 are skipped because they are for the other device |
| Checks | typecheck, unit tests, spec check, build and browser tests pass on a laptop. The new tests for clicks on machines fail without the change |
| Lines changed | code +56 −9, tests +227, docs +14 −8 without this change order |
| Agent time | not measured |
| Deployed | on merge |
