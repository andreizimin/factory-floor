# High-Level Design: Factory Floor

## Problem

Andrei's software factory carries requests for his projects from a Linear ticket to a checked production release. All of that happens in a conversation, in pull requests and in record files. Nobody can see it: not Andrei, who has no picture of what is moving and what is stuck, and not anyone he would like to show the factory to.

## Approach

The factory floor is a public web page, https://andrei-factory.andreizimin.com, that shows the pipeline as a toy factory in 3D. A conveyor line passes a machine for each step of a run and a barrier for each of Andrei's approvals, which today are eight and two. Each run is a crate that rides the line.

### The picture is the record

The factory sends the page a file with the public part of its run records, and the page draws what the file says. A crate stands where its run is. When the file says that a run has moved on, the crate travels there through every step it passed. The page asks for the file every few seconds, so a change in the factory shows on the floor within seconds.

What happens to a run has a place in the picture:

| In the factory | On the floor |
|---|---|
| A step is being worked on | The step's machine runs, with the crate in front of it |
| Reviewers look at a change | The same, and the list and the ticket's panel say how many of them are done |
| A person decides at the end of a step | A small figure of a person always stands there |
| An approval is asked for | The barrier is down and its lamp is lit, with the crate before it, and the person has a hand raised |
| An approval is given | A big thumbs up appears above the place. It shows whether Andrei reviewed the change or approved without looking, when the record says so. The list and the ticket's panel say the same in words |
| A question is put to Andrei | The crate glows amber under a question mark, and a person with a raised hand comes to the machine |
| The gate fails | The crate goes back to the build on a return rail |
| A run stops and needs Andrei | The crate and its machine glow red, and a person with a raised hand comes to it |
| A must-stop change | The crate carries a red band and a flag |
| A change reaches production | A rocket leaves the pad, and the crate goes on to the check |
| A run ships | The crate takes its place on a shelf |
| A run is rejected, abandoned or taken back | The crate leaves the line without reaching the shelf |

Only people look like people on the floor; everything else is plainly a machine.

Which steps there are, in what order, what each is called and does, and where a person decides, the page takes from the factory's description of itself, which the factory sends with the runs. A step that is added to the factory therefore stands on the floor by itself, as a plain general machine until someone designs one for it, and one that is removed is gone.

### Something to watch when nothing is running

Most of the time no run is open. The floor then replays recent runs from the same file, with long waits shortened, and says that it is a replay. When a run opens, the floor goes back to showing what is happening now.

### A show for a picked step

When a viewer picks a step, its machine shows for a moment what the step does: the arms weld, the rocket trembles in its steam, a stamp comes down for an approval. This is the one thing on the floor that did not happen in the factory, so it must not be taken for work on a ticket. A white spotlight marks it, it is over in under three seconds, and it plays only at a place that no crate is at or passes. It shows none of the signs that say something about a run: no lowered barrier, no lit lamp, no raised hand, no launch.

While the floor is shown flat, the step's panel has a small drawing of the machine instead, which moves once by the same rules.

### The same floor, laid flat

A viewer can switch the picture to a plain drawing: the places of the line as boxes joined by arrows, with each open ticket in the box where it is. It is for a question the 3D picture answers only by looking around, how the line goes and how one ticket fared on it. Choosing a ticket shows in every box how it stood there.

It is the same floor at the same moment, live, in a replay and in the guided walk, and it claims nothing that the 3D picture does not. Nothing moves in it. The page opens in 3D, and a browser that cannot draw in 3D has the flat floor in its place.

### A walk for a first-time visitor

A visitor can take a guided walk of a little over a minute. It follows the real ticket that shipped last from one end of the line to the other. At each place the camera stops, and a panel says in a line what happens there and why, where a person decides, and what happened to this ticket there.

The walk is a shortened telling. It passes each place once and says in words where the ticket was sent back. It claims nothing about the ticket that the record does not hold.

The page offers the walk each time it opens, because it remembers no one. The visitor can pause it, leave it at any point and start it again.

### The same in words

A list beside the picture names each ticket and says in a few words where it is. Choosing a ticket follows its crate and shows a few numbers that sum it up, such as how long it took and how often a person stepped in, and then its steps and how long each took. The list carries everything the picture says, so the page can also be used without seeing the picture. A device that cannot draw in 3D has the flat floor and the list.

A second list names the steps of the line in their order. Choosing one shows its machine from close by and says in a sentence what it does, so that nobody has to steer the camera to look around.

## Target Users

- **Andrei.** Glances at the floor to see what is moving and what waits for him, on a phone or a desktop.
- **A visitor.** Someone Andrei gave the address to, who has never heard of the factory. Should understand within a minute that requests come in on one side, pass checks and a person's approval, and go live on the other.

## Goals

- A change in the factory shows on the floor within ten seconds.
- A visitor can tell from the page alone what the steps are, where a ticket is and whether it waits for a person.
- The page moves smoothly on a current phone and a laptop.
- The page looks good enough to be shown to people.

## Non-Goals

- **Controlling the factory.** Nothing can be started, answered or approved here. There is no sign-in.
- **Deciding what is public.** The factory decides that before it sends anything. The page shows all it is given.
- **Reports.** Counts, averages and trends of runs belong to the factory's metrics.
- **Other pipelines.** The floor draws whatever steps this factory's description lists, in one line. It is no tool for showing another pipeline.

## Tenets

- **True over lively.** When the picture could be livelier by showing something that did not happen, it stays still. The one exception is a show that the viewer asked for by picking a step, if it is marked as a show, is over in under three seconds, plays only where no crate is and uses none of the signs that say something about a run.
- **Understood at a glance over complete.** When a detail makes the floor harder to read, it moves to the ticket's own panel or is left out.
- **Smooth over rich.** When an effect costs smoothness on a phone, the effect goes.

## System Design

```mermaid
flowchart LR
    F[software factory] -->|runs.json| H[hosting]
    H --> FE[feed]
    FE --> P[playback]
    P --> S[scene]
    P --> B[board]
    P --> FL[flat]
    B -->|chosen run or step| S
    S -->|chosen crate or step| B
    B -->|chosen run or step| FL
    FL -->|chosen ticket or step| B
```

Six components, each a leaf design under `docs/intent/`:

| Component | Prefix | Owns |
|---|---|---|
| `feed` | FEED | Fetching the public file, checking that it can be used, reading from it the line the factory describes, and what the page does when it is late, missing or in a format it does not know. |
| `playback` | PLAY | The places on the line, and what the floor shows at any moment: where each run is, how it gets from one step to the next, when and how past runs are replayed, and the guided walk. |
| `scene` | SCENE | The 3D picture: the line, the machines, the crates, the light and the camera. |
| `flat` | FLAT | The flat picture: the line as boxes and arrows, the tickets in them, and how a chosen ticket stood at each place. |
| `board` | BOARD | The page around the picture: the list of tickets, a ticket's panel, the list of steps, a step's panel, the replay's controls, the guided walk's invitation and panel, and all wording. |
| `hosting` | HOST | The AWS setup of the page, where the factory puts the file, and what the factory's access may do. |

`playback` knows nothing of 3D. It turns runs and a moment into positions and states, which `scene` and `flat` draw and `board` puts into words, so that they cannot disagree.

The page is written in TypeScript with Three.js for the picture, built with Vite, tested with Vitest and Playwright and deployed with SST, as the fleet's other web apps are. It is a project of the fleet and follows the factory's contract for web apps.

## Key Design Decisions

### The page works out the movement

The factory sends where each run is and what it has been through, never how to show it. The page derives all movement. The factory stays free of anything about pictures, and the page can change its look without a change to the factory.

### The line comes from the factory's description

The factory describes its own steps in one file, and runs by it. The floor draws its line from that same description, so that the two cannot drift apart and a change in the factory needs no work here. What the page adds is how a step looks: it has a machine for each step it knows and a general one for any other.

Where there is no description, or one that cannot be used, the page has a copy of its own of the line as it was when the page was made. It then says of nobody that they decide there.

Alternatives considered:

- **Steps built into the page.** Each can be drawn and explained with care, but the floor is wrong from the day the factory changes until someone changes the floor.
- **Names and order from the file, the set of steps from the page.** A new step would be missing from the picture, and a run that reaches it could not be shown.

### The page asks for the file

The page fetches one small static file every few seconds while it is being looked at.

Alternatives considered:

- **A connection over which the factory's changes are pushed.** It would save a few seconds, but needs a service that has to run and be paid for all the time. A run changes a few times an hour.

### Drawn in the browser

The floor is drawn live with Three.js from simple shapes made in code.

Alternatives considered:

- **Models made in a 3D program.** They could be richer, but each machine is a file to download and to keep, and a change to one needs a tool that the factory's agents do not have.
- **A flat drawing as the only picture.** It is lighter and simpler, but the floor is meant to be looked at with pleasure, from any side. It stands beside the 3D picture for those who want the plain overview.

### Every page but production can show every situation

A preview is worth little if the factory happens to be idle. Every address other than production, such as the temporary site a ticket is tried on, shows the factory's real public file and can be switched to a made-up busy day that contains every situation in the table above. There the line of that day can also be made longer or shorter, to see a step that the factory does not have yet. The production page has no such switch, because it shows no run and no event that did not happen.

## Relies on

- The page draws the public file the factory sends, in the format and with the title rule the factory defines (`andreizimin/software-factory-andrei`, `floor` § The public file, § When a title is public, FLOOR-001, FLOOR-003, FLOOR-010, FLOOR-011). To be pinned by `feed`.
- The factory's description of itself, sent with the runs, gives the steps in their order, with the name, explanation and approval of each, the gate and the way back from it (`andreizimin/software-factory-andrei`, `shape` § Steps, SHAPE-002, and `floor` § The public file, FLOOR-014). To be pinned by `feed`.
- Whether Andrei reviewed a change he approved is to be part of an approval in the runs. The factory does not record it yet. To be pinned by `feed`.
- The machines and barriers are the factory's steps and approvals (`andreizimin/software-factory-andrei`, `conductor` § Steps, § Run status and outcome, RUN-001, RUN-004, RUN-005). To be pinned by `playback`.
- The repository, its commands, its CI and its two environments follow the factory's contract (`andreizimin/software-factory-andrei`, `contract` § Layout, § Commands, § CI and environments). Checked by the factory's conformance check.

## Success Metrics

- Andrei opens the floor to see where things are, instead of asking.
- Someone who has never seen it can explain, after a minute, what the factory does.

The floor is judged broken if it shows a run in a place where the factory's record says it is not, without saying that its information is old.

## References

- The software factory's high-level design § A floor to watch, in `andreizimin/software-factory-andrei`.
