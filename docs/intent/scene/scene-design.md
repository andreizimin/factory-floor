---
parent: high-level-design
prefix: SCENE
---

# Scene

## Context and Design Philosophy

The scene draws the floor: a toy factory on a teal table, seen from above and in front, lit like a model in the evening. It draws what playback says and decides nothing about runs. It is made of simple shapes built in code, with bone-white and coral machines on a dark belt.

## The line

The belt runs from left to right along the back, turns at the right end and comes back along the front. The first half of the places is at the back and the second half at the front, so the whole of it fits a wide screen. The shelf stands at the left, where the belt ends.

The belt is as long as the places need (`playback` § Places). It grows to the left: the bend stays where it is, and the two rows end below each other, the shorter one with more room between its machines. Where half would fall between the gate and the step it sends a change back to, the line is divided one place later or earlier, so that the return rail can join them.

| Place | What stands there | When it works |
|---|---|---|
| `intake` | A dock with a roller door | The door opens |
| `change-order` | A plotter with a large sheet | It writes lines on the sheet |
| The approval after any step | A barrier with a lamp | While a crate waits, the barrier is down and the lamp pulses |
| `build` | Two robot arms | They weld, with sparks |
| `gate` | A scanner arch over the belt, open towards the camera, so that what is scanned stays in sight | A sheet of light sweeps the crate, and red light when the gate fails |
| `deploy-dev` | A glass dome with a mast | Rings leave the mast |
| `preview` | A large screen with three small robots, the reviewers | The robots look about |
| `deploy-prod` | A rocket on its pad | It steams, and leaves when the deploy has passed |
| `check-and-record` | A stamp | It stamps |
| Any other step | The general machine: a plain cabinet with a round window and a wheel behind it | The wheel turns |

The name under each place is the one the line gives.

A machine moves only while a crate at it is being worked on, or in a show (§ Shows). It stands still when the page has lost the factory and cannot know whether work goes on. A crate that goes back from the gate to the step it sends changes back to rides the coral rail that joins them. From anywhere else it is carried back in an arc above the line.

The places stand far enough apart that the first two crates of a queue are clear of the machine or barrier before; the third may not be.

## Shows

When a step is chosen, its machine or barrier shows once what the step does. It is a show and not work, and looks like one: a cone of white light stands over the place for as long as it lasts.

| Place | The show |
|---|---|
| `intake` | The roller door goes up, a sheet of paper slides out and back in, and the door comes down |
| `change-order` | The pen writes the sheet from the first line to the last |
| Any approval | A stamp comes down on a blank sheet in front of the barrier's post, leaves a round mark and goes up again |
| `build` | The two arms weld, with sparks |
| `gate` | A sheet of light sweeps the empty arch |
| `deploy-dev` | The model under the dome rises and turns, and white rings leave the mast |
| `preview` | The three robots look about and hop, and the parts of the screen come forward |
| `deploy-prod` | The rocket trembles in its steam, without a flame, and stays on the pad |
| `check-and-record` | The stamp comes down twice |
| Any other step | The wheel turns once around |

The light is there at once. The movement begins half a second later, when the camera has nearly arrived, and the whole show is over in under three seconds. It runs by the viewer's clock, so it is the same while a replay is paused or the page has lost the factory.

A show plays only where playback says that the place is free. It ends early when the step is let go, when something else is chosen, or when the place is no longer free, so that work and show are never mixed. A place that becomes free later gets no show until its step is chosen again. Choosing the same step again starts the show anew.

When a show is over, its light, its sparks and everything it brought, such as the paper and the approvals' stamp, are gone at once. Parts of the machine that are still out of place come to rest within half a second, and then all is as it was before.

A show never uses a sign that says something about a run. The lamp stays as it is, the barrier stays up, the rocket keeps its place and has no flame, the figure keeps its hands down, and there is no crate. Nothing that a show lights up is amber or red, except the welding, which is what the build looks like. Its light changes slowly enough not to flash more than three times in a second, because the camera is close. A show does not move the camera and stays near enough to the room of its machine to be in view.

## People

A figure of a person stands wherever a person is involved, and nothing else has a human form. It has a head with hair, a blue jacket, two arms and two legs, and stands on a round light mat. The reviewers at Preview are boxes on wheels with an antenna and a lit visor, because they are programs.

Where a person always decides, the figure is always there, next to the barrier or the machine, with its hands down. The place's name then has the blue of the jacket behind it and a small sign of a person, so that it can be told apart from above and on a small screen. Of two places' names with an equal claim to the room, it is the one that stays. At any other place the figure comes only while a crate there waits, asks or has stopped, and goes when work goes on.

While a person is needed, the figure raises a hand and waves it. It goes on waving when the page has lost the factory: that a person was needed is the last thing known. In front of a red or amber crate it is the same figure, since the crate already says which of the two it is.

When Andrei has approved, a hand with its thumb up rises above the place. It is about a quarter as high as the picture and at least as high as two crates, stays in the part of the picture that the board leaves free as long as its place is in view there, wherever the camera is, always faces the viewer and has the blue of the figure's jacket at its wrist. An open eye on it says that he reviewed the change, a closed eye that he approved without looking. Without an eye, the record does not say. While it is there, the names of places give way to it, and the identifiers of crates to the eye. The free part lies between the header and the footer, and on a screen at least as high as it is wide it ends above an open panel. Where it is low, as on a phone held sideways, the thumbs up is smaller, and below 60 pixels it is left out, because its eye could not be made out.

It is part of the picture: a viewer whose camera is elsewhere does not see it, the camera does not go there, and on a wide screen an open panel can lie over it. The board says the same in words.

## Crates

A crate shows its ticket's identifier on its top and front. Its color stands for its project. A project keeps its color as long as it is on the floor, and two projects have different colors while there are no more than eight.

Two colors are signals and belong to no project: amber means that a person is needed, and red that something failed or stopped. A crate that waits or asks glows amber, one that stopped or failed glows red. A must-stop crate has red bands and a small flag. No state is shown by color alone: a barrier is down, a stopped crate shakes, a crate that asks has a question mark above it, a flag stands up.

Each place has its name under it, and each crate on the line has its identifier above it. Names never cover each other. When there is no room for all, the name of a chosen step comes first, then crates, then the places where something is happening. While a step is chosen, no other place's name stands on its machine or just above it, where it would seem to be that machine's name. The board's buttons at the left edge lie over the picture, and a name they would cover is left out, unless it is that of the chosen step.

## The camera

The camera starts where the whole line is in view. On a screen taller than wide the line does not fit, so the camera shows the part around the crate that changed last. With no crate on the floor it shows where the line begins: the open end of the belt, the first place above it and, below, the last, where the line ends. When the viewer moves the camera for the first time, the scene tells the board, whose hint has then done its work.

A longer line is seen from further away. Up to twenty places the whole of it fits a screen of 1024 by 640; the ends of an even longer one can lie outside the first view, and the list of steps and the flat floor have them.

When the line changes while the page is open, it is built anew with the next picture, and what the old one took of the graphics chip's memory is given back. A chosen step that is still there stays in view.

The viewer can turn, move closer and move away, within limits that keep the floor in view. When a run is chosen, the camera goes to its crate and stays with it, from whatever angle and distance the viewer gives it. When none is chosen any more, it goes back to the start. Without a chosen run or step, a camera the viewer has moved is left alone.

When a step is chosen, the camera goes to its machine or barrier and shows it from the front, whole and with its name, as large as there is room for. A press on the picture does not stop it on the way. The viewer can then turn around the step and move closer or away. A turned camera keeps its angle and still fits the step into the room there is; once the viewer has chosen the distance too, that stays. Choosing the step again starts over.

During the guided walk the camera goes from stop to stop, to each as to a chosen step. The viewer can turn it and move it closer meanwhile; the next stop starts over. No step counts as chosen then. At the walk's end the camera goes back to the start, on a tall screen to the walk's crate. While the walk is paused the machines stand still, as in a paused replay.

The board covers parts of the screen: above, below, and at the sides with the list of steps and the panels. On a tall screen an open panel stands under the picture, so the picture moves up for it, and for "How it works" too. Everything the camera shows has its middle in the middle of what is left free, and the whole line, where it is shown, fits into it. On a screen where the list only lies over the picture for a moment, the picture does not move for it.

Clicking or tapping a crate chooses its run, and a place's name, its machine or its barrier the place's step. A drag is not a click, nor is a press with two fingers or with another button of the mouse than the main one. Over what a click would choose, the pointer of a computer is the one for links.

What the viewer sees at a point is what a click there is on. Two things go beyond that. A crate that stands in a machine, or nearer to it than half its own width, is found also where a part of that machine is before it; a crate behind another machine is not. And the gaps of a machine, such as the arch of the Gate or the room in which a barrier's arm swings, belong to it, unless another machine is seen there. People, a thumbs up, light, smoke and what only a show brings are not in the way of a click.

## Staying smooth

The scene watches how long frames take. If they take longer than 24 milliseconds on average over two seconds, it gives something up, in this order: sharpness beyond the screen's plain resolution, the glow around lights, shadows. It does not take it back while the page is open, so the picture does not flicker between levels.

Nothing is drawn while the page is hidden or the board shows the flat floor in the scene's place. When the scene is shown again, its first picture is of that moment, and the camera stands where the viewer left it, or where a choice made meanwhile takes it.

If the browser cannot draw in 3D, or loses the ability while the page is open, the scene says so once and draws nothing. The board then shows the flat floor in its place.

When the viewer's system asks for less motion, the camera goes to its places at once, lamps glow without pulsing, a raised hand is held still, a thumbs up is there and gone without rising, and there are no shows.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| The look | An evening-lit toy factory in teal, bone and coral | A dark control room with neon; a realistic factory | A toy is friendly to a visitor and reads at a glance. Neon control rooms are what everyone draws. Realism needs models and costs smoothness. |
| A step nobody has designed a machine for | One plain general machine | The step's name in the place of a machine; no machine | It has to work, rest and have its show like the others. That it is plain shows that it is new. |
| The shape of the line | Two rows joined by a bend | One straight line; a ring | Ten places in one row are too small to read on a laptop. A ring has no beginning and no end. |
| What says that a person is involved | A figure of a person | A color; a symbol on a sign | A color has to be learned, and amber and red are taken. A sign is one more thing on a machine. A person among machines needs no explanation. |
| The two kinds of approval | One hand, with an open or a closed eye | Two different hands; two colors | Both are approvals, so the hand is the same. The eye says what differs, without color. |
| Phones | Show the part where something changed last, and without a crate the part where the line begins | Shrink the whole line | On a narrow screen the whole line is a few millimeters high. |
| The first view without a crate | Stand at Intake | Ride along the line once, then stop | A ride takes time, moves the picture under the viewer's finger and has to be left out for viewers who ask for less motion. |
| The view of a chosen step | From the front each time | From the angle the viewer had | From behind or from the side a machine hides behind itself or another one. From the front each step is found in the same way. |
| A crate that stands in a machine | The click is on the crate, also where the machine covers it | On whichever is nearer to the viewer | A post or a welding arm before the crate would take the click from the ticket, which is what moves and what is small. The machine has enough other room to be clicked. |
| The gaps of a machine | A click there is on the machine | Only what is drawn counts | A finger is wider than a post, and the arch of the Gate is mostly gap. |
| What marks a show | A white spotlight over the place | A word on the picture; no mark | A word has to be read while the panel is being read too, and covers something. Without a mark a show looks like work on a ticket that is not there. |
| A chosen step with a crate | No show | A show beside the crate | The crate would seem to be what the machine moves for. A machine that works on a crate moves anyway. |
| Losing quality | Step down once, never up | Adjust all the time | Going up again brings the slowness back and starts over. |

## Relies on

- The places in their order, their names, which are barriers, and the gate with its way back (`playback` § Places, PLAY-001, PLAY-071). Pinned in `src/scene/scene.test.ts`.
- Where every crate is, its state, which machines work, when the rocket leaves and what is on the shelf (`playback` § Places, § Live, § Replay). Pinned in `src/scene/scene.test.ts`.
- Where a person always is, where one is needed, and when a thumbs up of which kind is shown (`playback` § Places, § Live, § Replay, PLAY-008, PLAY-009, PLAY-034, PLAY-036). Pinned in `src/scene/scene.test.ts`.
- When a place is free for a show (`playback` § Places, PLAY-053). Pinned in `src/scene/scene.test.ts`.
- Where the guided walk is and whether it is paused (`playback` § The guided walk, PLAY-061, PLAY-063). Pinned in `src/scene/scene.test.ts`.
- How much room the guided walk's panel takes (`board` § The guided walk, BOARD-078). Pinned in `e2e/walk.spec.ts`.
- Which run is chosen, and that a crate's click chooses one (`board` § Choosing a run). Pinned in `e2e/floor.spec.ts`.
- Where the board's hint lies over the picture (`board` § The page, BOARD-086). Pinned in `e2e/floor.spec.ts`.
- Which step is chosen, how much of the screen the board covers, and on which screens the list of steps makes way (`board` § Choosing a step, § The page, BOARD-001, BOARD-061, BOARD-064, BOARD-067). Pinned in `e2e/floor.spec.ts`.
- When the flat floor is shown in the scene's place (`board` § The page, BOARD-087). Pinned in `e2e/flat.spec.ts`.

## References

- HLD § The picture is the record; Key Design Decision *Drawn in the browser*; tenets *Understood at a glance over complete*, *Smooth over rich*.
