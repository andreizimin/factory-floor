---
parent: high-level-design
prefix: SCENE
---

# Scene

## Context and Design Philosophy

The scene draws the floor: a toy factory on a teal table, seen from above and in front, lit like a model in the evening. It draws what playback says and decides nothing about runs. It is made of simple shapes built in code, with bone-white and coral machines on a dark belt.

## The line

The belt runs from left to right along the back, turns at the right end and comes back along the front. The first half of the pipeline is at the back and the second half at the front, so the whole of it fits a wide screen. The shelf stands at the left, where the belt ends.

| Place | What stands there | When it works |
|---|---|---|
| Intake | A dock with a roller door | The door opens |
| Change order | A plotter with a large sheet | It writes lines on the sheet |
| Approve the plan, Approve the result | A barrier with a lamp | While a crate waits, the barrier is down and the lamp pulses |
| Build | Two robot arms | They weld, with sparks |
| Gate | A scanner arch over the belt | A sheet of light sweeps the crate, and red light when the gate fails |
| Deploy to dev | A glass dome with a mast | Rings leave the mast |
| Preview | A large screen with three small reviewers | The reviewers look about |
| Deploy to prod | A rocket on its pad | It steams, and leaves when the deploy has passed |
| Check and record | A stamp | It stamps |

A machine moves only while a crate at it is being worked on, and stands still when the page has lost the factory and cannot know. A crate that goes back from the gate to the build rides the coral rail that joins them. From anywhere else it is carried back in an arc above the line.

## Crates

A crate shows its ticket's identifier on its top and front. Its color stands for its project. A project keeps its color as long as it is on the floor, and two projects have different colors while there are no more than eight.

Two colors are signals and belong to no project: amber means that a person is needed, and red that something failed or stopped. A crate that waits or asks glows amber, one that stopped or failed glows red. A must-stop crate has red bands and a small flag. No state is shown by color alone: a barrier is down, a stopped crate shakes, a crate that asks has a question mark above it, a flag stands up.

Each place has its name under it, and each crate on the line has its identifier above it. Names never cover each other. When there is no room for all, the name of a chosen step comes first, then crates, then the places where something is happening. While a step is chosen, no other place's name stands on its machine or just above it, where it would seem to be that machine's name.

## The camera

The camera starts where the whole line is in view. On a screen taller than wide the line does not fit, so the camera shows the part around the crate that changed last.

The viewer can turn, move closer and move away, within limits that keep the floor in view. When a run is chosen, the camera goes to its crate and stays with it, from whatever angle and distance the viewer gives it. When none is chosen any more, it goes back to the start. Without a chosen run or step, a camera the viewer has moved is left alone.

When a step is chosen, the camera goes to its machine or barrier and shows it from the front, whole and with its name, as large as there is room for. A press on the picture does not stop it on the way. The viewer can then turn around the step and move closer or away. A turned camera keeps its angle and still fits the step into the room there is; once the viewer has chosen the distance too, that stays. Choosing the step again starts over.

The board covers parts of the screen: above, below, and at the sides with the list of steps and the panels. Everything the camera shows has its middle in the middle of what is left free, and the whole line, where it is shown, fits into it. On a screen where the list only lies over the picture for a moment, the picture does not move for it.

Clicking or tapping a crate chooses its run, and a place's name its step. A drag is not a click.

## Staying smooth

The scene watches how long frames take. If they take longer than 24 milliseconds on average over two seconds, it gives something up, in this order: sharpness beyond the screen's plain resolution, the glow around lights, shadows. It does not take it back while the page is open, so the picture does not flicker between levels.

Nothing is drawn while the page is hidden.

If the browser cannot draw in 3D, or loses the ability while the page is open, the scene says so once and draws nothing. The board then takes the whole page.

When the viewer's system asks for less motion, the camera goes to its places at once, and lamps glow without pulsing.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| The look | An evening-lit toy factory in teal, bone and coral | A dark control room with neon; a realistic factory | A toy is friendly to a visitor and reads at a glance. Neon control rooms are what everyone draws. Realism needs models and costs smoothness. |
| The shape of the line | Two rows joined by a bend | One straight line; a ring | Ten places in one row are too small to read on a laptop. A ring has no beginning and no end. |
| Phones | Show the part where something changed last | Shrink the whole line | On a narrow screen the whole line is a few millimeters high. |
| The view of a chosen step | From the front each time | From the angle the viewer had | From behind or from the side a machine hides behind itself or another one. From the front each step is found in the same way. |
| Losing quality | Step down once, never up | Adjust all the time | Going up again brings the slowness back and starts over. |

## Relies on

- Where every crate is, its state, which machines work, when the rocket leaves and what is on the shelf (`playback` § Places, § Live, § Replay). Pinned in `src/scene/scene.test.ts`.
- Which run is chosen, and that a crate's click chooses one (`board` § Choosing a run). Pinned in `e2e/floor.spec.ts`.
- Which step is chosen, how much of the screen the board covers, and on which screens the list of steps makes way (`board` § Choosing a step, § The page, BOARD-061, BOARD-064, BOARD-067). Pinned in `e2e/floor.spec.ts`.

## References

- HLD § The picture is the record; Key Design Decision *Drawn in the browser*; tenets *Understood at a glance over complete*, *Smooth over rich*.
