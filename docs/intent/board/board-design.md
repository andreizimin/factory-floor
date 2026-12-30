---
parent: high-level-design
prefix: BOARD
---

# Board

## Context and Design Philosophy

The board is everything on the page that is text or a control. It says in words what the scene shows, so that nobody depends on the picture. It speaks to two readers: Andrei, who knows every step, and a visitor, who knows none.

## The page

The scene fills the page. Above it stand the title, "Factory floor", one sentence that says what this is, and the choice between Live and Replay. Below it are the tickets, and in a replay its controls. At the left, under the title, is the button "Steps", which opens the list of steps.

While no run has ended there is nothing to replay. Replay then looks unavailable, in a softer color and without the pointer of a button, and "Nothing to replay yet" stands under it. The button can still be reached with a keyboard, so that a screen reader comes to it and gives these words as its description. Both end as soon as a run has ended. Before the feed's first answer the button is unavailable without the words, which would otherwise flash each time the page opens. When that answer never comes or cannot be understood, the words are there: the page has nothing to replay, and the line that says how things stand gives the cause.

The sentence for visitors: "Requests for Andrei's apps ride this line from an idea to a live release. Machines do the work, and nothing passes the two barriers without his approval."

A visitor who wants more opens "How it works", which has one sentence for each place on the line. Clicking a place's name in the scene chooses that step, which shows its sentence alone. Where a person always decides, "A person decides here" stands with the sentence. The reviewers at Preview are called AI reviewers, so that nobody takes them for people. The sentences for the two approvals say that the plan or the change waits for Andrei, not that he has read or tried it, because he can approve without looking.

The header and the footer cover the upper and the lower edge of the picture. A panel, of a chosen run, a chosen step or "How it works", stands at the right on a wide screen. On a screen at least as high as it is wide it stands on the footer, so that the picture is free above it.

A phone, held upright or sideways, has little room between what stands above the scene and what stands below it. The page takes a screen for one when it is less than 30 rem high or less than 44 rem wide; a tablet, where the list of steps also makes way for a panel, has room for both the step and the tickets. While the list of steps is open or a step is chosen there, the sentence for visitors, the tickets and a replay's controls make way, and they come back afterwards. Without 3D they stay, because no picture needs the room.

On every address other than production, a marker beside the title names the stage, such as "ZZF-110", so that several tickets open side by side can be told apart. There is also a switch to the made-up day there. While it is on, the page says that everything shown is made up.

## The list of tickets

The list has every open run and then the five that ended last. Open runs that need Andrei come first, then the other open ones, each group with the run that changed last on top. In a replay it has the five replayed runs, in the order they are played. A run whose turn has not come says "Not yet", and one whose turn is over says how it ended. Choosing a run whose turn it is not takes the replay to its start.

The words follow the crate: while it catches up with its run, they name the place it has reached, so that the list and the picture never disagree.

Each entry has the project's color, the ticket's identifier, its title and where it is:

| On the floor | In words |
|---|---|
| Being worked on | The name of the step, such as "Build" |
| Travelling | "Moving to" and the place |
| Before a barrier | "Waiting for Andrei to approve the plan", "Waiting for Andrei to approve the result" |
| Asking | "Waiting for an answer from Andrei" |
| Stopped | "Stopped at" and the step, "needs Andrei" |
| Failed | The step and "did not pass" |
| Going back | "Sent back to" and the step |
| Ended | "Shipped", "Turned down", "Given up", "Taken back out" |

While the scene shows a thumbs up for a run, its entry says how the approval ended instead, in the words of the panel. If the run waits for Andrei again, asks or has stopped, the entry says that, because it is what he has to know. In a replay a run whose turn is over says how the run ended.

Tags in square brackets at the start of a title, such as "[folding-app] [Bug]", are left off, because the project has its own place in the entry. A title that is held back is replaced by "Title not public yet".

## Choosing a run

Choosing an entry, or its crate in the scene, opens the run's panel. A ticket with several runs has an entry for each, and each has a panel of its own. Choosing it again, closing the panel or pressing Escape lets it go. At most one run is chosen, and choosing one lets a chosen step go. If it leaves the page's data, it is let go. A chosen run that is not part of the replay keeps its panel while the replay goes on.

The panel has the title, the identifier, the project, the size, whether it is a must-stop change, and the run's stays in order. Each stay says how it ended and how long it took, and the present one how long it has lasted so far. Where the record does not hold a time, none is given. An approval that was given before it was shown has no stay. It has a line of its own after the last stay of its attempt, without a length.

| The stay | How it ended |
|---|---|
| Work that passed | "Passed" |
| Work that did not pass | "Did not pass" |
| Work that Andrei had to step into | "Interrupted" |
| An approval | "Reviewed and approved" when Andrei looked at the change, "Approved without looking" when he did not, "Approved" when the record does not say; "Did not go on" when the step did not pass, "Turned down" when that ended the run as turned down |
| A question | "Answered" |
| A stop | "Dealt with" |
| The present one | "Now" |

A must-stop change is explained in a sentence: "This change touches something sensitive, so Andrei is asked to review it in full."

## Choosing a step

The list of steps has the ten places on the line in their order, Andrei's two approvals included, by the names they have in the scene. It is hidden when the page opens, and the button "Steps" shows and hides it.

Choosing a step in the list, or its name in the scene, takes the camera to it, marks it in the list and opens the step's panel, which has its name and its sentence from "How it works". A step and a run are never chosen together, because there is one camera. A step does not depend on the runs, so it stays chosen when the made-up day is switched on or off.

Closing the panel or pressing Escape lets the step go. Choosing it again does not: it brings the camera back to it, for a viewer who has turned away.

A wide screen has room for the list, the picture and a panel side by side, so the list stays open until the viewer hides it. On a screen that is taller than wide or narrower than 64 rem there is no such room. There the list lies over whatever is on the screen and makes way as soon as anything is chosen or "How it works" opens. The page has one rule for when the list makes way, and the board, the styles and the camera all go by it. A step's panel stands where a ticket's does.

Escape closes one thing at a time, from the top: "How it works", a list that lies over a panel, the chosen step or run, the list.

The keyboard's focus never stays on something that is hidden. When the list makes way for a step, the focus goes to the step's panel; from a panel that closes, it goes back to the step in the list, or to the button "Steps" while the list is hidden.

Without 3D there is no machine to look at, so the step's panel has a small flat drawing of it beside the sentence. When the step is chosen, the drawing goes once through the same action as the machine in the scene's table of shows, for between two and three seconds, and then stands as it did before. It keeps to the rules of the scene's shows: it moves only when the place is free, goes back to rest at once when the place no longer is, and does not move again until the step is chosen again. It shows no sign that says something about a run: no lowered barrier, no lit lamp, no raised hand, no crate, no launch or flame, no amber and no red, and it does not flash. While the viewer's system asks for less motion it stands still. When 3D is lost while a step is chosen, the drawing appears at rest. Screen readers pass over it, because the sentence says the same.

Otherwise the list and the panel work without 3D as they do with it, and only the camera is missing. The tickets then move aside for the button and, on a wide screen, for the open list.

## How things stand

One line always says how current the page is:

| When | It says |
|---|---|
| Live, with open runs | "Live. Last word from the factory at" and the time |
| Live, just after the last run ended | The same |
| Replay | "Nothing is running. Replaying recent runs." |
| A replay the viewer chose while a run is open | "Replay. A run is in progress now", with a way to go to it |
| The factory cannot be reached | "Cannot reach the factory. This is how things stood at" and the time |
| A file could not be understood | "The factory sent something this page does not understand. This is how things stood at" and the time |
| The first answer has not come | "Asking the factory" |
| No file has ever been sent, or it has no runs | "No runs yet." |
| 3D is not available | "This browser cannot draw the floor. The list has the same information." |

Times are in the viewer's own time zone. A time that is not today comes with its date.

## For everyone

Everything can be done with a keyboard. A screen reader is told about a run's change of place or state once, in the words of the table above for where a run is, and never during a replay. When a thumbs up appears on the live floor, a screen reader is told the ticket, the place and how the approval ended, before anything else that is told at that moment. Text stands out clearly from what is behind it, stays readable at twice its size, and nothing makes a phone scroll sideways.

Text from the factory is shown as text and never read as page code.

## Visits

The page counts visits with Umami. It records nothing else about a viewer and stores nothing in the browser. The contract's standing test of saved data, `e2e/saved-data.spec.ts`, holds the page to that: it fails if using the page leaves anything behind, or if the page's code so much as names a means of storing.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| Names of the approvals | "The plan" and "the result" | The factory's "intent" and "behavior" | A visitor understands the first pair without explanation, and Andrei still knows which is which. |
| Explaining the steps | On request | Always on the page | The picture explains most of it, and Andrei does not need it. |
| The list of steps when the page opens | Hidden | Open | The first thing to see is the whole floor. An open list covers its left end, where the shelf stands. |
| What a chosen step opens | A small panel for that step | "How it works" at that step | The long explanation covers more of the floor than the one sentence that was asked for. |
| A click on a step's name in the scene | The same as choosing it in the list | Open "How it works" there | Two ways to pick a step that do different things have to be learned. |
| Choosing the chosen step again | Show it anew | Let it go, as with a run | On a phone the list closes after a choice, and someone who has turned the camera away picks the step to get back to it. |
| The drawing in a step's panel | Only without 3D | Always | With 3D the machine itself is in view beside the panel, and a second one would draw the eye from it and from the sentence. |
| A held back title | Say that it is not public yet | Leave it empty | An empty place looks like a fault. |
| Nothing to replay | An unavailable button with its reason always in sight | Hide the button; a message after it is pressed; a hint under the mouse | A hidden button leaves a visitor not knowing that there are replays. A message comes only after a press that seemed to fail, and a phone has no mouse to show a hint. |
| An approval after which the step did not pass | "Did not go on" | "Sent back" | Andrei may have approved it and something else failed. The public file does not say which it was. |
| A run that was just approved and already waits again | Its entry says that it waits | Say how the approval ended | That Andrei is needed must never be hidden. The panel and the screen reader still tell of the approval. |
| How old the information is | Always shown | A warning after some time without news | A run can wait a day for an approval without news. A warning would mostly be wrong. |

## Relies on

- That there is something to replay once a run has ended, and not before (`playback` § Replay, PLAY-048). Pinned in `src/board/board.test.ts`.
- What is shown at each moment, whether it is live or a replay, and a run's stays (`playback` § Places, § The past of a run, § Live, § Replay). Pinned in `src/board/board.test.ts`.
- When a thumbs up is shown, for which run and of which kind (`playback` § Live, § Replay, PLAY-034, PLAY-036). Pinned in `src/board/board.test.ts`.
- Where a person always decides (`playback` § Places, PLAY-008). Pinned in `src/board/board.test.ts`.
- Whether Andrei reviewed a change he approved (`feed` § What it accepts, FEED-016). Pinned in `src/board/board.test.ts`.
- How current the runs are (`feed` § What it says). Pinned in `src/board/board.test.ts`.
- The name of the stage, and that production has none (`hosting` § Addresses, HOST-004). Pinned in `e2e/live.spec.ts`.
- When a title is missing from the file (`andreizimin/software-factory-andrei`, `floor` § When a title is public, FLOOR-010, FLOOR-011). Pinned in `src/board/board.test.ts`.
- The places of the line and their order (`playback` § Places, PLAY-001). Pinned in `src/board/board.test.ts`.
- That a click on a place's name chooses the step, and that the camera goes to a chosen step (`scene` § The camera, SCENE-035, SCENE-037). Pinned in `e2e/floor.spec.ts`.
- What the show of each step is and which signs it leaves out (`scene` § Shows, SCENE-050, SCENE-053), and the colors that are signals (`scene` § Crates, SCENE-013). The signal colors are pinned in `src/board/board.test.ts`; what the drawings show is unpinned.
- When a place is free for a show (`playback` § Places, PLAY-053). Pinned in `src/board/board.test.ts`.
- Each project's color, that a crate can be clicked, and that the scene says when it cannot draw (`scene` § Crates, § The camera, § Staying smooth). Pinned in `e2e/floor.spec.ts`.

## References

- HLD § The same in words; § Target Users; tenet *Understood at a glance over complete*.
