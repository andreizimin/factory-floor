# CO-006: A little show at the step that is picked

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-29 |
| Completed | 2026-12-29 |
| Ticket | ZZF-146 |

## Request

"I want the floor to feel interactive. Every time I pick a step, that station should do a little show."

- "Picking a step plays a short animation at that station, a couple of seconds long"
- "The animation fits what the step really does, for example welding for the build, a scanner sweeping for the security scan, a stamp coming down for approval, things handed over between stations or moving up and down"
- "It plays whether I pick the step on the floor or from the side panel (ZZF-142)"
- "On a phone without 3D there is a plain, simple version"
- "It never gets in the way of reading the step's panel"

## Intent

Picking a step brings its machine to life for under three seconds, so that a viewer sees what the step does as well as reading it. A white spotlight marks the show as a show, and it plays only where no ticket is, so that nobody takes it for work on a ticket. Where the browser cannot draw in 3D, a small flat drawing in the step's panel moves instead, by the same rules.

The shows, one for each place on the line:

| Place | The show |
|---|---|
| Intake | The roller door goes up, a sheet of paper slides out and back in, and the door comes down |
| Change order | The pen writes the sheet from the first line to the last |
| Approve the plan, Approve the result | A stamp comes down on a blank sheet in front of the barrier's post, leaves a round mark and goes up again |
| Build | The two arms weld, with sparks |
| Gate | A sheet of light sweeps the empty arch |
| Deploy to dev | The model under the dome rises and turns, and white rings leave the mast |
| Preview | The three robots look about and hop, and the parts of the screen come forward |
| Deploy to prod | The rocket trembles in its steam, without a flame, and stays on the pad |
| Check and record | The stamp comes down twice |

## Predicted Impact

### HLD

- **Tenets, "True over lively":** one exception is added. A show that the viewer asked for by picking a step may move a machine at which nothing happens, if it is marked as a show, is over in under three seconds, plays only where no crate is and uses none of the signs that say something about a run.
- **A show for a picked step (new, under Approach):** what a show is, how it is told apart from work, and that a small flat drawing stands in for it without 3D.
- **Every page but production can show every situation:** its last sentence says that production shows no run and no event that did not happen, instead of "nothing that did not happen".

### LLDs

| Component | Section | Change |
|---|---|---|
| `playback` | Places | When a place is free for a show: nothing that is on the floor is at it, passes it or has just happened there |
| `scene` | The line | A machine moves only while a crate at it is being worked on, or in a show |
| `scene` | Shows (new) | The table of shows above, the spotlight, that a show plays only where playback says that a place is free, when it ends early, and what it never does |
| `scene` | Staying smooth | With less motion there is no show |
| `scene` | Relies on | When a place is free comes from `playback` |
| `scene` | Decisions & Alternatives | Rows: what marks a show (a spotlight; instead of a word on the picture, or no mark); what happens at a place with a crate (no show; instead of a show beside the crate) |
| `board` | Choosing a step | Without 3D, the step's panel has a small flat drawing that moves once when the step is chosen. It shows the same machine and the same action as `scene`'s table of shows, and keeps to the same rules |
| `board` | Decisions & Alternatives | A row: the drawing is there only without 3D, because otherwise the machine itself is in view beside the panel |
| `board` | Relies on | What each show is comes from `scene`; when a place is free from `playback` |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `SCENE-003` | Revise | While a crate in the state `working` is at a machine and the floor is known to be current (PLAY-032), that machine shall move, and no other machine shall, except in a show (SCENE-050). |
| `SCENE-036` | Revise | While the viewer's system asks for reduced motion, the camera shall change place without moving there, lamps shall glow without pulsing, a raised hand shall not wave, a thumbs up shall appear and go without moving, and there shall be no show (SCENE-050). |
| `PLAY-053` | Add | Playback shall say of each place whether it is free. It is free unless a crate is at it, first or later in its queue; a crate is third or later in the queue of the next place on the line; a crate is on a way that begins or ends there or leads past it, on the belt, on the return rail or through the air; a crate leaves the line from it; a thumbs up stands above it (PLAY-034); or it is `deploy-prod` and the rocket was launched less than ten seconds ago (PLAY-027), in a replay by the replay's own time. |
| `SCENE-050` | Add | When a step is chosen, also when it was chosen already, and its place is free (PLAY-053), the scene shall put on the show that the design's table of shows describes for that place, from its beginning. The show shall be over at least two and less than three seconds after the choice, and its movement shall begin between 0.4 and 0.8 seconds after the choice. When it is over, the machine or barrier shall stand as it did before. |
| `SCENE-051` | Add | When the step is let go, another step or a run is chosen, or the place is no longer free, a show shall be over at once. A place that becomes free after its step was chosen shall get no show until the step is chosen again. |
| `SCENE-052` | Add | While a show is on, a cone of white light shall stand over its place, and as soon as it is over the cone and everything the show added shall be gone; the machine's own parts may take up to half a second more to come to rest. |
| `SCENE-053` | Add | In a show the scene shall leave the lamp of the machine or barrier as it is without a show, the barrier up, the rocket on its pad without a flame and the figure's hands down, and shall add no crate; nothing the show lights up shall have the amber or the red of the signals (SCENE-013), except that the welding at `build` has its sparks and its light, which shall not flash more than three times in a second. |
| `SCENE-054` | Add | A show shall take the same time by the viewer's clock whether the floor is live, has lost the factory, or replays at any speed or is paused, and also when frames are slow or the page is hidden meanwhile. It shall not move the camera, change the room for which SCENE-037 places it, or change which names are shown or what a click or tap does; and everything that moves in it shall stay within half a crate's width of that room. |
| `BOARD-068` | Add | While the scene cannot draw (SCENE-043) and a step is chosen, the step's panel shall show a flat drawing of that step's machine, which screen readers pass over. When the step is chosen, also when it was chosen already, and its place is free (PLAY-053), the drawing shall go once through the action that `scene`'s table of shows describes for that place, for at least two and less than three seconds, and then stand still; when the place is no longer free, it shall stand still at once; and while the viewer's system asks for reduced motion, it shall stand still throughout. While the scene can draw, the panel shall have no drawing. |
| `BOARD-069` | Add | The drawing of BOARD-068 shall take the same room whether it moves or stands still, shall stay within it, and shall cover none of the panel's text or its close button. It shall show no lowered barrier, no lit lamp, no crate and no rocket off its pad, and shall have neither the amber nor the red that the scene uses as signals. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/playback/playback.test.ts` | Change | `PLAY-053`: which places are free, for each way a crate can stand or move, a long queue, a thumbs up and the rocket, live and in a replay |
| `src/scene/scene.test.ts` | Change | `SCENE-003`, `SCENE-050` to `SCENE-054`: the course of a show and what ends it; for each of the ten places, that something moves in its show, how far it reaches, that no lamp, barrier or rocket changes, how often the welding light flashes, that the camera's room is the same, and that everything is as it was afterwards |
| `src/board/board.test.ts` | Change | `BOARD-068`, `BOARD-069`: a drawing for each step without 3D, begun anew when the step is chosen again, still while a crate is at the step, none with 3D, and none of the signals' colors |
| `e2e/floor.spec.ts` | Change | `SCENE-050` and `SCENE-051` for a pick in the list, a click on a name, the same step again, and a step with a crate; `SCENE-036`; `SCENE-054` in a paused replay and for the camera; `BOARD-068` and `BOARD-069` without 3D, on the laptop and the phone, also with reduced motion |

### Code

| File | Action | What changes |
|---|---|---|
| `src/playback/playback.ts` | Change | Says whether a place is free |
| `src/scene/look.ts` | Change | How far a show has come, worked out without 3D |
| `src/scene/machines.ts` | Change | Each machine and barrier can put on its show; the paper at Intake, the stamp and sheet at the barriers, and the cone of light |
| `src/scene/scene.ts` | Change | Starts a show with each choice of a step, runs it by its own time and ends it |
| `src/scene/view.ts` | Change | The browser tests can ask at which place a show is on |
| `src/board/drawings.ts` | Add | The ten flat drawings |
| `src/board/board.ts` | Change | Puts the drawing into the step's panel while there is no 3D, starts it anew with each choice of a step that is free, and stops it when a crate comes |
| `src/style.css` | Change | The place and the movement of the drawings, and none with reduced motion |

### Other

- `docs/change-orders/README.md`: this change order's row.
- No dependency, asset or deploy change. The drawings are written in code.

## Cross-Segment Effects

The change is mainly in `scene`.

- `board` gets the flat drawing for browsers without 3D. It already tells the scene of each choice of a step, also of the same one again.
- `playback` says whether a place is free. Both the picture and the drawing go by it, so that they cannot disagree. Nothing changes in where crates are or how they move.
- `feed` and `hosting` are not touched.

## Decisions Needed

1. The request goes against the tenet "True over lively. When the picture could be livelier by showing something that did not happen, it stays still", and against SCENE-003, by which only a machine with a crate being worked on moves. Reject it, or allow a show that is marked as one? Recommended: allow a marked show.
   **Answer (Andrei, 2026-12-29):** allow it, for a couple of seconds, under a spotlight, only at a station with no crate, and never with a signal that means something real: no lowered barrier, no lit lamp, no red, no rocket launch.
2. The side panel of ZZF-142 is not built yet. Wait for it, or build the show for picks on the floor only? Recommended: wait.
   **Answer (Andrei, 2026-12-29):** wait. It was released as CO-005 on 2026-12-29.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **Taken for real work.** The spotlight stands only over a show, a place with a crate gets none, and the signs of a run are left out. A crate that comes to the place ends the show, so that work is never mixed with it.
- **Pressing the machine itself** still does nothing. As today, a step is picked by its name on the floor or in the list. This change does not add a third way.
- **Flashing light.** The welding light at the Build flickers about ten times a second when a ticket is worked on. In a show, which brings the viewer close to it, it changes at most three times a second. How it flickers during real work stays as it is.
- **A pick that shows nothing.** At a step with a crate there is no show. If the crate is being worked on, the machine moves anyway; at a barrier where a crate waits, the lamp pulses and the person waves. A crate that has stopped or asks keeps its machine still.
- **"A scanner sweeping for the security scan."** The line has no security scan. The scanner is the Gate, which runs the checks.
- **"Things handed over between stations."** Nothing passes from one place to the next in a show, because only a crate does that and a crate is a ticket. Paper comes out at Intake and goes back.
- **Stamps at three places.** The two approvals and Check and record all have one, as asked for the approvals and as the machine has it today. The approvals' stamp comes down on a sheet and leaves a mark.
- **A camera still on its way.** It arrives in about half a second. The light is there at once, and the movement begins when the camera has nearly arrived (SCENE-050).
- **Movements that reach far.** Some of the machines' movements reach beyond the room the camera frames: the rings at Deploy to dev, the sparks at Build and the pen at Change order. In a show they are kept smaller where needed. The camera's framing of a step does not change.
- **Picking quickly from step to step.** Only one show is on at a time; the last pick counts.
- **Smoothness on a phone.** A show adds a few simple shapes and no light that has to be calculated for the whole scene, because adding one makes the picture stutter. The rule for slow frames (SCENE-040) applies as always.
- **Without 3D on a low screen** the panel has little height. The drawing stands beside the sentence, not above it, and the panel scrolls where it does not fit, as today (BOARD-065).
- **3D lost while a step is chosen.** The drawing appears in the open panel, stands still, and moves with the next choice.

## Verification

- The new and changed tests fail before the code is written.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site, on a computer and a phone: pick each of the ten steps from Steps and see its show under the spotlight, whole, beside a panel that stays still; pick the same step again and see it again; click a step's name on the floor; with "Busy day" on, pick a step with a crate and see no show; ask the system for less motion and see none.
- In a browser with 3D turned off: pick each step and see its drawing move once, and stand still at a step with a crate.
- The release to production follows the approval of the result.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 3 changes | 3 changes | |
| LLDs | 9 rows | 10 rows | `playback` § Relies on was added: see the first surprise |
| Specs | +8 ~2 −0 | +8 ~2 −0 | Worded as in the table above |
| Tests | 4 files | 4 files | |
| Code | 8 files | 8 files | |

### Surprises

- **When a place is free depends on how far apart things are drawn.** That the third crate of a queue takes the room of the place before follows from the scene's distances. The playback design now says so under Relies on, the scene design states it, and a test checks it against the drawn positions.
- **The Gate's own post hides its sweep.** Seen from the front, where the camera shows a picked step from, the sheet of light was behind the arch's front post. In a show it sweeps wider than in work and is turned a little, so that it comes out at both sides.
- **The model at Deploy to dev has no room to rise** under its dome. It becomes a little smaller while it is up.
- **The first spotlight washed out the colors** of the machine under it. It is now less than half as strong.
- **The approvals' sheet lies on a tray over the belt**, because between the post and the belt there is no room for it.

### Checks

- The new unit tests failed before the code was written (70 failures). The browser tests were first run with the code in place. One of them, for a crate that comes during a show, was wrong itself and was rewritten.
- All unit tests, the spec check, the typecheck and the build pass, and so does the whole browser suite with software drawing, as on the test server.
- All ten shows were looked at in a browser at four moments each at 1100×760, in 3D and as drawings; after the last adjustments all ten again in 3D, and two of the drawings. Some were also looked at at 390×664, 360×640 and 740×340.
- Not tried: a real phone, and how smooth a show is on one.

### Commits

| Hash | Message |
|---|---|
| `1170f05` | CO-006: A picked step puts on a little show |

This Outcome is in a commit of its own after it.

### Measurements

| | |
|---|---|
| Tests before → after | unit 225 → 295, browser 88 → 100 (12 skipped) |
| Lines changed | +462 −64 (code), +534 −4 (tests), +62 −7 (docs, without the change orders) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
