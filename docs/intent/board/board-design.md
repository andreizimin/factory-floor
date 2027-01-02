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

A visitor who wants more opens "How it works", which has one sentence for each place on the line. Clicking a place's name, its machine or its barrier in the scene chooses that step, which shows its sentence alone. Where a person always decides, "A person decides here" stands with the sentence. The reviewers at Preview are called AI reviewers, so that nobody takes them for people. The sentences for the two approvals say that the plan or the change waits for Andrei, not that he has read or tried it, because he can approve without looking.

The header and the footer cover the upper and the lower edge of the picture. A panel, of a chosen run, a chosen step or "How it works", stands at the right on a wide screen. On a screen at least as high as it is wide it stands on the footer, so that the picture is free above it.

Under the sentence for visitors stands an invitation to the guided walk, and beside "Steps" the button "Guided walk". Both are there only when a run has shipped.

Beside "Steps" stands also "Flat view", which puts the flat floor in the place of the scene and, pressed again, the scene back. What is chosen, the replay and its moment stay as they are. The page opens with the scene every time. In a browser without 3D the flat floor is there from the beginning, and the button is not.

While the flat floor is shown, the page is one that scrolls: the line that says how things stand, the flat floor, and the tickets under it. The title, the buttons and an open panel stay where they are on the screen. On a wide screen the page leaves the panel's width free beside it. On an upright one the panel stands at the lower edge and takes at most half of the height, so that the box it is about can be seen above it. On a phone held sideways it lies over the page.

At the lower right of the screen stand two buttons, Back and Forward, which go along the line step by step (§ Choosing a step). They are always there, live and in a replay, and never move in one view, so that one can press the same spot again and again and go along the whole line. So the line that says how things stand is the lowest thing on the page, below the tickets and a replay's controls: it leaves the room beside it to the buttons and breaks into more lines where it has to. On a screen less than 44 rem wide they show only the signs ‹ and ›; a screen reader hears their names everywhere. With text at twice its usual size the buttons keep their height and only what stands on them grows, because on a small phone held sideways they would otherwise cover the button that closes a panel.

Beside the flat floor nothing stands still at the lower edge except an open panel. There the line of how things stand keeps its place at the top, and the two buttons lie over the page and over the foot of an open panel, on a ground of their own. Both keep free room at their end, so that their last words can be scrolled clear of the buttons.

A screen that is at least as high as it is wide shows only a part of the line, and nothing in the picture says that it can be moved. So "Drag to look around" stands there just above the footer until the visitor has moved the picture, by turning it or by coming closer or going away. Then it goes, and comes back only when the page is loaded again, because the page remembers no one. It makes way while a panel, "How it works", the list of steps or the guided walk is open, and it is not there while the flat floor is shown. It lies over the picture on a dark ground of its own, and a tap goes through it to what is beneath.

A phone, held upright or sideways, has little room between what stands above the scene and what stands below it. The page takes a screen for one when it is less than 30 rem high or less than 44 rem wide; a tablet, where the list of steps also makes way for a panel, has room for both the step and the tickets. While the list of steps is open or a step is chosen there, the sentence for visitors, the tickets and a replay's controls make way, and they come back afterwards. While the flat floor is shown they stay, because the page scrolls.

On every address other than production, a marker beside the title names the stage, such as "ZZF-110", so that several tickets open side by side can be told apart. Production has none.

On every address, the button "Demo" switches the made-up day on and off (`feed` § The made-up day). The page opens with it off. While it is on, the button is yellow, a marker "Demo" stands beside the title, before the stage's name, and the line that says how things stand says that every ticket shown is made up. The title stays on the screen in a replay, in the flat floor and on the guided walk, and the marker with it. "Live" stays lit and then means the demo as it runs.

With text at twice its usual size the header is higher than a phone has room for. It scrolls then, held upright or sideways, so that each of its buttons can be reached. The marker can be scrolled out of sight there, while the yellow button and the tickets' names still say that this is the demo.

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

While reviewers look at a run, its entry also says how many of them are done: "Preview, 3 of 4 reviewers done". It does so once the crate has arrived where the reviewers are. Until then the entry says where the crate is, and nothing else.

Tags in square brackets at the start of a title, such as "[folding-app] [Bug]", are left off, because the project has its own place in the entry. A title that is held back is replaced by "Title not public yet".

## Choosing a run

Choosing an entry, or its crate in the scene, opens the run's panel. A ticket with several runs has an entry for each, and each has a panel of its own. Choosing it again, closing the panel or pressing Escape lets it go. At most one run is chosen, and choosing one lets a chosen step go. If it leaves the page's data, it is let go. A chosen run that is not part of the replay keeps its panel while the replay goes on.

The panel has the title, the identifier, the project, the size, whether it is a must-stop change, the run's headline numbers, and its stays in order.

The numbers sum the run up, so that nobody has to add up its stays. Each is large, with its words under it:

| Words | The number |
|---|---|
| "Took", or "So far" while the run is open | The time from the run's start to its end, or to now |
| "Iterations" | One, and one more for each time the run went back to an earlier step, as from Gate to Build |
| "Times a person stepped in" | The approvals, questions and stops that Andrei has dealt with |
| "For approvals" | From when he was shown each approval to his answer, added up; left out when the run has none |
| "Tokens" | What the public file gives, shortened as in "640K" and "21.3M"; left out when it gives none |

Of an open run a line above them says where it is, such as "Now: Approve the result, waiting for Andrei". A wait that is going on is in none of the numbers, because the public file does not say since when Andrei is waited for. In a replay the numbers are those of the whole record, like the lengths of the stays.

Each stay says how it ended and how long it took, and the present one how long it has lasted so far. Where the record does not hold a time, none is given. An approval that was given before it was shown has no stay. It has a line of its own after the last stay of its attempt, without a length.

| The stay | How it ended |
|---|---|
| Work that passed | "Passed" |
| Work that did not pass | "Did not pass" |
| Work that Andrei had to step into | "Interrupted" |
| An approval | "Reviewed and approved" when Andrei looked at the change, "Approved without looking" when he did not, "Approved" when the record does not say; "Did not go on" when the step did not pass, "Turned down" when that ended the run as turned down |
| A question | "Answered" |
| A stop | "Dealt with" |
| The present one | "Now" |

While reviewers look at the run, a line "Reviewers" right under the present stay says how many of them are done, "3 of 4 done", and for how long the review has been under way.

A must-stop change is explained in a sentence: "This change touches something sensitive, so Andrei is asked to review it in full."

## Choosing a step

The list of steps has the ten places on the line in their order, Andrei's two approvals included, by the names they have in the scene. It is hidden when the page opens, and the button "Steps" shows and hides it.

Choosing a step in the list, or its name in the scene, takes the camera to it, marks it in the list and opens the step's panel, which has its name and its sentence from "How it works". A step and a run are never chosen together, because there is one camera. A step does not depend on the runs, so it stays chosen when the made-up day is switched on or off.

Closing the panel or pressing Escape lets the step go. Choosing it again does not: it brings the camera back to it, for a viewer who has turned away.

Back and Forward choose the previous and the next step in the order of the list, exactly as if it had been chosen there, and the left and right arrow keys do the same. So the camera, the panel and the list always show the same step, whichever way it was picked. While no step is chosen, Forward goes to the first one. The line has two ends: the button that leads no further is dimmed and does nothing, but the keyboard still reaches it and the focus stays on it. Going to a step lets go of a chosen run, like any choice of a step.

The arrow keys belong to something else while the keyboard's focus is on the slider of a replay or in the list of tickets, which scrolls sideways, and while a key such as Shift or Command is held with them. There the browser does what it always does.

A wide screen has room for the list, the picture and a panel side by side, so the list stays open until the viewer hides it. On a screen that is taller than wide or narrower than 64 rem there is no such room. There the list lies over whatever is on the screen and makes way as soon as anything is chosen or "How it works" opens. The page has one rule for when the list makes way, and the board, the styles and the camera all go by it. A step's panel stands where a ticket's does.

The list can be longer than the room it has. While its last step is not whole in sight, a small arrow over a fading lower edge shows that more follows. The mark lies over the last row in sight without taking its clicks, and the list keeps the step with the keyboard's focus clear of it.

On a phone held upright the list would reach down to Back and Forward, and its last steps would lie under them. There it ends above the two buttons, unless large text leaves too little room for that; then it scrolls behind them.

With text at twice its usual size the header and the footer would fill an upright phone. There the header takes at most 45% of the height, the footer leaves room for the button "Steps" between them, and both scroll when they hold more. At the usual size neither does. While the flat floor is shown the page scrolls as a whole. On a sideways or a wide screen nothing keeps the button in reach with text that large.

Escape closes one thing at a time, from the top: "How it works", a list that lies over a panel, the chosen step or run, the list.

The keyboard's focus never stays on something that is hidden. When the list makes way for a step, the focus goes to the step's panel; from a panel that closes, it goes back to the step in the list, or to the button "Steps" while the list is hidden.

While the flat floor is shown there is no machine to look at, so the step's panel has a small flat drawing of it beside the sentence. When the step is chosen, the drawing goes once through the same action as the machine in the scene's table of shows, for between two and three seconds, and then stands as it did before. It keeps to the rules of the scene's shows: it moves only when the place is free, goes back to rest at once when the place no longer is, and does not move again until the step is chosen again. It shows no sign that says something about a run: no lowered barrier, no lit lamp, no raised hand, no crate, no launch or flame, no amber and no red, and it does not flash. While the viewer's system asks for less motion it stands still. When the flat floor appears while a step is chosen, the drawing appears at rest. Screen readers pass over it, because the sentence says the same.

Otherwise the lists and the panels work beside the flat floor as they do beside the scene, and only the camera is missing. The page moves aside for the buttons and, on a wide screen, for the open list and the open panel. Every panel, a ticket's, a step's, the walk's and "How it works", stands at the lower edge of the screen.

## The guided walk

The walk (`playback` § The guided walk) is offered to every visitor when the page opens, and can be started at any time from its button. The invitation goes away for good, until the page is loaded again, once a walk was started or the viewer said "Not now". On a narrow screen it takes the place of the sentence for visitors, so that the header hardly grows. A phone held sideways has no room for it and keeps only the button.

At each stop the panel says one line, what happens there and why:

| Stop | The line |
|---|---|
| Intake | A request for one of Andrei's projects comes in. It gets a copy to work on, so that nothing live can break. |
| Change order | The factory writes down what will change, so that there is a plan to agree on before any work is done. |
| Approve the plan | Andrei is asked to approve the plan. Without his yes, nothing is built. |
| Build | AI makes the change and writes its tests first, so that the work can be checked. |
| Gate | Every check must pass, so that faults stop here. A change that fails goes back to the build. |
| Deploy to dev | The change is put where it can be tried, so that the live version stays untouched. |
| Preview | AI reviewers who did not build the change look for faults, because fresh eyes see more. |
| Approve the result | Andrei is asked to approve the result. Without his yes, nothing is released. |
| Deploy to prod | Only now does the change go live, so that nobody gets anything untested. |
| Check and record | The live version is checked, because a release can still go wrong. |

Under it stands what happened to this ticket there. Every row that applies is shown, in this order, and where none applies nothing is added:

| When | The words |
|---|---|
| The ticket went from here to an earlier place | "This ticket was sent back from here once.", "twice.", "3 times." and so on |
| An approval is recorded here, and the ticket stood here at any time | "Andrei reviewed and approved this one.", "Andrei approved this one without looking." or, when the record does not say whether he looked, "Andrei approved this one." |
| An approval is recorded here, and the ticket never stood here | "Andrei had already approved this one, so it did not wait here." |
| The ticket never stood here, and no approval is recorded here | "This ticket did not stop here." |

No approval is ever claimed that the record does not hold.

The words about a recorded approval appear with its thumbs up, in the middle of the stop, so that they do not give away the answer while the visitor still sees a person being asked. Until then their room is kept free, and nothing in the panel moves when they appear. Everything else stands there from the beginning of the stop.

The invitation says "New here? Follow one request for Andrei's projects through the factory, in about a minute." with the buttons "Start the walk" and "Not now". The panel's buttons are "Pause" or "Go on", and "Leave the walk"; at the end "Start again" and "Leave the walk". The line that says how things stand reads "Guided walk. This is how", the walk's ticket and "went through the factory", unless the factory cannot be reached or understood, which it then says instead.

These lines are not the sentences of "How it works": they also say why, and they hold for a tool as well as for an app, because the run that shipped last can be either. Both are kept side by side in the code, since a change to what a step does concerns both.

While the walk is on, the panel is the only thing to read and to press. The sentence for visitors, the tickets, a replay's controls and all other buttons make way, Back and Forward among them, since the walk goes along the line by itself, and only the title, the line that says how things stand and, in the demo, its marker stay. The words above are the same in the demo: they speak of Andrei's projects and approvals, because they say how the factory works. That the ticket is made up is said by the line, the marker and its DEMO number. The panel stands where a step's does and has the ticket's identifier, project and title, the number of the stop, the place's name, the words above and its buttons. All of it is in sight without scrolling on a common phone. To that end a long title is cut to two lines for the eye, and a phone held sideways shows the title only at the first stop. Where there is still too little room, as with enlarged text, the panel scrolls, its buttons stay in sight, and each stop begins at the top.

At the end the panel says "That is the whole line. This ticket went live." and how long the run took. It does not say that the ticket is live, because a release can be taken back later.

Clicking a crate, or a place's name, machine or barrier, in the scene leaves the walk and chooses it. Escape leaves the walk.

One button pauses, goes on and starts again, so the keyboard's focus stays where it is through the whole walk. A screen reader is told each stop's words once: what stands there at first when the stop begins, and the words about an approval when they appear.

## How things stand

One line always says how current the page is:

| When | It says |
|---|---|
| Live, with open runs | "Live. Last word from the factory at" and the time |
| Live, just after the last run ended | The same |
| The demo, live | "Demo. Every ticket shown is made up." |
| The demo, in a replay | "Replay of the demo. Every ticket shown is made up." |
| The demo, on the guided walk | "Guided walk of a made-up ticket," and the ticket |
| Replay | "Nothing is running. Replaying recent runs." |
| The guided walk | "Guided walk. This is how", the ticket and "went through the factory." |
| A replay the viewer chose while a run is open | "Replay. A run is in progress now", with a way to go to it |
| The factory cannot be reached | "Cannot reach the factory. This is how things stood at" and the time |
| A file could not be understood | "The factory sent something this page does not understand. This is how things stood at" and the time |
| The first answer has not come | "Asking the factory" |
| No file has ever been sent, or it has no runs | "No runs yet." |
| 3D is not available | "This browser cannot draw the floor. Here it is flat, with the same information." |

While the demo is on, the line says nothing else, and offers no way to go to live; the button "Live" does that. Times are in the viewer's own time zone. A time that is not today comes with its date.

## For everyone

Everything can be done with a keyboard. A screen reader is told about a run's change of place or state once, in the words of the table above for where a run is, and never during a replay. When a thumbs up appears on the live floor, a screen reader is told the ticket, the place and how the approval ended, before anything else that is told at that moment. Screen readers pass over the hint about dragging, as they do over the picture it is about. When a step is chosen and the focus stays where it was, a screen reader is told the step's name and sentence, in a replay too; where the focus moves to the step's panel, it reads that by itself. It is not told of each reviewer who is done; the count is there to be read in the entry and the panel. Text stands out clearly from what is behind it, stays readable at twice its size, and nothing makes a phone scroll sideways.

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
| A click on a step's name, machine or barrier in the scene | The same as choosing it in the list | Open "How it works" there | Two ways to pick a step that do different things have to be learned. |
| When Back and Forward are there | Always | Only once a step is chosen | They invite a visitor to go along the line, which someone who has not found the list of steps would otherwise not learn. |
| Forward at the last step, Back at the first | Do nothing | Go round to the other end | The line has an end, and a camera that flies back over the whole floor looks like a fault. |
| Where Back and Forward stand | At one spot of the screen | In the step's panel | The panel is as high as its words, so the buttons would move from step to step. |
| Forward while a run is chosen | Goes to the first step | Goes on from where the run is | The run can move between two presses, and the viewer could not tell where the next press leads. |
| Choosing the chosen step again | Show it anew | Let it go, as with a run | On a phone the list closes after a choice, and someone who has turned the camera away picks the step to get back to it. |
| That the list of steps goes on | A mark over its lower edge | A list cut in the middle of a row; a scroll bar that always shows | Where a row is cut depends on the height of the screen, and many systems hide scroll bars until something moves. |
| A header that is too high with very large text | It scrolls | Leave parts of it out | What is left out is missing for the people who need large text, while what scrolls can still be reached. |
| The drawing in a step's panel | Only beside the flat floor | Always | In the scene the machine itself is in view beside the panel, and a second one would draw the eye from it and from the sentence. |
| Where the switch to the flat floor stands | Beside "Steps" and "Guided walk" | In the header, beside Live and Replay | The header is already as high as a phone can bear, and Live and Replay choose what is shown, not how. |
| Which picture the page opens with | The scene, each time | The one the viewer chose last | To know that, the page would have to store something in the browser. |
| A held back title | Say that it is not public yet | Leave it empty | An empty place looks like a fault. |
| Nothing to replay | An unavailable button with its reason always in sight | Hide the button; a message after it is pressed; a hint under the mouse | A hidden button leaves a visitor not knowing that there are replays. A message comes only after a press that seemed to fail, and a phone has no mouse to show a hint. |
| An approval after which the step did not pass | "Did not go on" | "Sent back" | Andrei may have approved it and something else failed. The public file does not say which it was. |
| A run that was just approved and already waits again | Its entry says that it waits | Say how the approval ended | That Andrei is needed must never be hidden. The panel and the screen reader still tell of the approval. |
| The headline numbers | Above the stays | In place of them | The stays say where the time went, which visitors can see today. The numbers come first, because they answer what most ask. |
| What counts as an iteration | Each time through the line from a step the run went back to | Each attempt at Build; each attempt at any step | A run also goes back to the change order, and a step that is only tried again after a stop is not another round. |
| A number that is not known | Left out | A dash in its place | A dash makes a visitor look for a reason that the page does not have. |
| For how long a review has been under way | In the panel only | In the list too | In the list it would change every second beside tickets where nothing else does, and make every such entry longer. |
| A reviewer who is done | Not told to a screen reader | Told each time | With several tickets under review it would interrupt again and again, for something nobody has to act on. |
| Offering the walk | Each time the page opens | Only on the first visit | To know a first visit, the page would have to store something in the browser. |
| The walk's words | Lines of their own | The sentences of "How it works" | Those say what happens but seldom why, and speak of an app where the ticket can be about a tool. |
| When a screen reader hears of an approval in the walk | When the thumbs up appears | With the rest of the stop's words, when the stop begins | It would give away the answer that the picture still holds back. |
| The rest of the page during the walk | Left out | Kept | The list and the choice between Live and Replay speak of something other than what the picture then shows, and a phone has no room for them beside the panel. |
| Where the page says that the demo is made up | In the line that says how things stand, in place of its other words | In a line of its own below that | A phone has no room for one more line, and "Last word from the factory" would be false. |
| How old the information is | Always shown | A warning after some time without news | A run can wait a day for an approval without news. A warning would mostly be wrong. |

## Relies on

- That there is something to replay once a run has ended, and not before (`playback` § Replay, PLAY-048). Pinned in `src/board/board.test.ts`.
- What is shown at each moment, whether it is live or a replay, and a run's stays (`playback` § Places, § The past of a run, § Live, § Replay). Pinned in `src/board/board.test.ts`.
- When a thumbs up is shown, for which run and of which kind (`playback` § Live, § Replay, PLAY-034, PLAY-036). Pinned in `src/board/board.test.ts`.
- The walk's stops, and what happened to the run at each (`playback` § The guided walk, PLAY-060, PLAY-061, PLAY-065). Pinned in `src/board/board.test.ts`.
- Where a person always decides (`playback` § Places, PLAY-008). Pinned in `src/board/board.test.ts`.
- Whether Andrei reviewed a change he approved (`feed` § What it accepts, FEED-016). Pinned in `src/board/board.test.ts`.
- The review under way, and that there is none where the file does not say (`feed` § What it accepts, FEED-017). Pinned in `src/board/board.test.ts`.
- A run's tokens, and that they are unknown where the file does not say (`feed` § What it accepts, FEED-018). Pinned in `src/board/board.test.ts`.
- The order of the factory's steps (`feed` § What it accepts, FEED-011). Pinned in `src/board/board.test.ts`.
- How current the runs are (`feed` § What it says). Pinned in `src/board/board.test.ts`.
- The name of the stage, and that production has none (`hosting` § Addresses, HOST-004). Pinned in `e2e/live.spec.ts`.
- When a title is missing from the file (`andreizimin/software-factory-andrei`, `floor` § When a title is public, FLOOR-010, FLOOR-011). Pinned in `src/board/board.test.ts`.
- The places of the line and their order (`playback` § Places, PLAY-001). Pinned in `src/board/board.test.ts`.
- That a click on a place's name, its machine or its barrier chooses the step, and that the camera goes to a chosen step (`scene` § The camera, SCENE-035, SCENE-037, SCENE-056). Pinned in `e2e/floor.spec.ts`.
- When the viewer has moved the camera (`scene` § The camera, SCENE-058). Pinned in `e2e/floor.spec.ts`.
- What the show of each step is and which signs it leaves out (`scene` § Shows, SCENE-050, SCENE-053), and the colors that are signals (`scene` § Crates, SCENE-013). The signal colors are pinned in `src/board/board.test.ts`; what the drawings show is unpinned.
- That the flat floor gives the ticket or step that is chosen in it, and brings what is chosen into sight (`flat` § Choosing, FLAT-009, FLAT-012). Pinned in `e2e/flat.spec.ts`.
- When a place is free for a show (`playback` § Places, PLAY-053). Pinned in `src/board/board.test.ts`.
- Each project's color, that a crate can be clicked, and that the scene says when it cannot draw (`scene` § Crates, § The camera, § Staying smooth). Pinned in `e2e/floor.spec.ts`.

## References

- HLD § The same in words; § Target Users; tenet *Understood at a glance over complete*.
