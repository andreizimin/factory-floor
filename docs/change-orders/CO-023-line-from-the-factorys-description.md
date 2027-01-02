# CO-023: The floor draws the line from the factory's own description

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-136 |

## Request

"I want the factory floor to draw itself from the file that describes the factory (ZZF-135), so the visualization always matches the real factory."

- The floor reads the factory's description file
- Each step becomes a station, with its short description
- The order, the parallel steps and the gates are shown as they are in the file
- When a step is added, removed or changed in the factory, the floor changes with no extra work on the floor

## Intent

The factory already sends its description of itself with the runs. So far the page takes only the approvals from it and has the eight steps, their order, names and explanations built in. From now on the line on the floor is the one the description gives: a step that is added there gets a machine and a place on the line by itself, one that is removed is gone, and every name and explanation is the factory's own.

Today's eight steps keep their machines. A new step gets a plain general machine until someone designs one for it. With the description the factory sends today, the picture stays exactly as it is, and only the names and explanations change.

## Predicted Impact

### HLD

- § Approach: the line has a machine for each step and a barrier for each approval of the factory's description, which are eight and two today.
- § The picture is the record: the steps, their order, their names and where a person decides are all known from the description.
- § The same floor, laid flat; § A walk for a first-time visitor: "the ten places" becomes the places of the line.
- § Non-Goals: "A picture of any pipeline" goes. In its place: the floor draws whatever steps this factory's description lists, in one line, and is no tool for showing other pipelines.
- § Key Design Decisions: a new one, *The line comes from the factory's description*, with the page's own copy for when there is none that can be used. § Every page but production can show every situation: a longer and a shorter line can be tried there too.
- § System Design: `feed` owns reading the line, `playback` the places on it.
- § Relies on: the description's order, names, explanations, gate and ways back.

### LLDs

| Component | Section | Change |
|---|---|---|
| `feed` | What it accepts | When a description can be used and what is taken from it; the page's own line; a run may have been at a step that is no longer on the line, but may not be there now |
| `feed` | What it says; The made-up day; Decisions & Alternatives; Relies on | The line is passed on; the day sends a whole description and can have a longer or a shorter line; why a faulty description is replaced as a whole |
| `playback` | Places; The past of a run; Live; The guided walk; Decisions & Alternatives; Relies on | Places and barriers follow from the line; stays at a step that is no longer on it; what happens when the line changes while the page is open |
| `scene` | The line; Shows; The camera; Decisions & Alternatives; Relies on | The general machine and its show; how the two rows grow and shrink; where the return rail is; the line is built anew when it changes |
| `flat` | What a box shows; A chosen run; Two arrangements; Decisions & Alternatives; Relies on | Any number of boxes, in rows of at most five; the arrow back and the words where it has no room; steps that run alongside each other |
| `board` | The page; The list of tickets; Choosing a run; Choosing a step; The guided walk; Decisions & Alternatives; Relies on | Names and explanations from the description; a ticket that waits at an approval the page has no sentence for says "Waiting for Andrei at" and the approval's name; longer explanations scroll; the walk's words at a new step; how long the walk takes. The sentence for visitors says "nothing passes a barrier without his approval" instead of "the two barriers" |

### Specs

New IDs begin at 040, 060, 070 and 110, because ZZF-150 is under way and takes the next ones.

| ID | Action | Text (new or revised) |
|---|---|---|
| `FEED-011` | Revise | The feed shall accept a file only if every run in it has each part the public file's format defines for a run, apart from those of FEED-016, FEED-017 and FEED-018, with a value of the kind the format defines, with statuses, outcomes, sizes and step-in kinds from the names the factory defines, with a text that is not blank wherever it names a step, and, while the run has not ended, with a `step` that is on the line passed on with this file (FEED-015). |
| `FEED-015` | Revise | The feed shall pass on, with the runs, the line, which is the `steps` of the file's `factory` in their order, if `steps` is a list of at least one object, each of these has in `id`, `name` and `description` a text that is not blank, no two have the same `id`, and each `approval` that is an object, which a list is not, has such a text in its `name` and its `description`. Of each step it shall pass on these three; its approval with its name and description, if `approval` is an object; that it is a gate, if its `gate` is true; the step it goes back to, if its `backTo` is the `id` of a step before it in the list; and the steps it runs alongside, which are the others whose `after` is the same text as its own. If the description does not meet this or is missing, and while no file is in use, the feed shall pass on the page's own line (FEED-040), and shall not refuse the file for it. |
| `FEED-032` | Revise | The last part, from "and its files shall name" on, becomes "and its files shall have a description that can be used (FEED-015), with the steps and approvals of FEED-040 unless FEED-041 says otherwise". The rest stays as it is when this change is built. |
| `FEED-040` | Add | The page's own line shall have the steps `intake`, `change-order`, `build`, `gate`, `deploy-dev`, `preview`, `deploy-prod` and `check-and-record`, with an approval at `change-order` and at `preview`, `gate` as its gate that goes back to `build`, and the names and descriptions the factory sent on 2027-01-01; and the feed shall pass on with it that it is the page's own, so that nobody is said to approve there (PLAY-008). |
| `FEED-041` | Add | Where the page is built for a stage other than `production` and its address has `line=longer` or `line=shorter`, the files of the made-up day shall describe a line of twelve steps, those of FEED-040 and four more, with three approvals and two steps that run alongside each other, or one of seven steps, without `deploy-dev`; and its runs shall go through the steps of that line, except for one ended run in the shorter line that was at `deploy-dev`. Where the page is built for `production`, its address shall change nothing. |
| `PLAY-001` | Revise | The places on the line shall be the machine of each step of the line the feed passes on (FEED-015), in its order, and right after the machine of each step that has an approval the barrier of that approval. The barrier after `change-order` is called the intent barrier and the one after `preview` the behavior barrier. While the guided walk is on, the line shall be the one the page had when the walk began. |
| `PLAY-003` | Revise | While a run's status is `waiting-approval`, its state shall be `waiting` and its place the barrier after the machine of its step, if the line has one there. |
| `PLAY-007` | Revise | If a run's status is `waiting-approval` and the line has no barrier after the machine of its step, then its place shall be the machine of its step and its state `waiting`. |
| `PLAY-008` | Revise | Where the line comes from the file's description, a person shall always be at each barrier, and at no other place; where it is the page's own (FEED-040), a person shall always be at no place. |
| `PLAY-011` | Revise | When an attempt at a step whose machine has a barrier after it contains a step-in of kind `approval`, playback shall make of it a stay at the machine until the step-in's `shownAt` and a stay at the barrier from `shownAt` to `dealtAt`, in the state `waiting`, and no further stay at the machine for what is left of the attempt. |
| `PLAY-025` | Revise | "its crate shall enter at `intake`" becomes "its crate shall enter at the first place on the line". The rest stays as it is. |
| `PLAY-061` | Revise | The walk shall stop once at each place, in the order of PLAY-001: for eight seconds at every barrier, at `deploy-prod`, and at each place from which the run went back to an earlier one or where it has no stay, and for seven at any other. |
| `PLAY-070` | Add | If a run has a stay at a step that is not on the line, playback shall keep it among the run's stays, for the words, but give it no place: the crate shall go from the stay before it to the one after it, or off the line from the last stay that has a place, and no thumbs up shall be shown for an approval given there. A run that has ended and has no stay with a place shall not be on the line, and for PLAY-041, PLAY-048, PLAY-060, BOARD-007, BOARD-070 and BOARD-071 shall count as if the page did not have it. Where this differs from PLAY-010, PLAY-021, PLAY-034, PLAY-041 or PLAY-062, it goes before them. |
| `PLAY-071` | Add | When a file that is in use brings other places than those shown, or another order of them, playback shall put every crate in its place as PLAY-024 and PLAY-036 say, whether or not the page was hidden, and a replay shall begin at its start, with the runs PLAY-041 names by then, paused or not and as fast as it was. While the guided walk is on, this shall happen when the walk is left. When only names, descriptions, the gate or a way back differ, no crate shall change its place or its way for it. Where this differs from PLAY-021, PLAY-023, PLAY-052 or PLAY-064, it goes before them. |
| `SCENE-001` | Revise | The scene shall draw the places of PLAY-001 along one belt, the first of them in a row at the back from left to right and the others in a row at the front from right to left, joined by a bend, with the shelf where the belt ends. The row at the back shall have half of the places, and one more than the other where their number is odd; but where a gate would then stand in another row than the step it goes back to, it shall have one place more than that, or else one fewer, if this brings the two into one row. |
| `SCENE-002` | Revise | Each machine and barrier shall be drawn as the design's table of the line describes it, every barrier in the same way, and the machine of a step the table does not name as its general machine. |
| `SCENE-006` | Revise | When a crate goes back from the first gate on the line to the step that gate goes back to (FEED-015), and both stand in one row, it shall ride the return rail, and when it goes back between any other places, it shall be carried in an arc above the line. Where there are no two such places, there shall be no rail. |
| `SCENE-030` | Revise | "the machine and the name of `intake`" becomes "the machine and the name of the first place", and "also the name of `check-and-record`, where the line ends" becomes "also the name of the last place, where the line ends, where neither name is longer than 16 characters". The rest stays as it is. |
| `SCENE-060` | Add | When the places, their order, a name, the gate or its way back changes (PLAY-071), the next picture the scene draws shall be of the new line, with no machine, barrier, name, person or rail of the old one, and the memory of the graphics chip that these took shall be given back. A chosen step that is still on the line shall stay in view as SCENE-037 says, and a camera the viewer has moved shall stay as SCENE-034 says. |
| `FLAT-001` | Revise | The flat view shall show one box for each place of PLAY-001, in that order, with the place's name (as in the list of steps, BOARD-060), its number in that order and the drawing of its machine or barrier at rest (BOARD-068), and after them a box "Shipped"; an arrow shall lead from each box to the next. Where the place right before a gate is the machine of the step it goes back to (FEED-015), an arrow shall lead back from the gate's box to that one; where it goes back to a step further away, its box shall say "Goes back to" and that step's name. |
| `FLAT-002` | Revise | The box of every place where a person always decides (PLAY-008) shall say "A person decides here"; the barriers' boxes shall also have another outline than the others; the box of a gate shall say "Checks that must pass"; and the box of a step that runs alongside others (FEED-015) shall say "At the same time as" and their names. |
| `FLAT-007` | Revise | "each of the ten boxes" becomes "the box of each place". The rest stays as it is. |
| `FLAT-008` | Revise | While a run is chosen, each arrow over which it went forward shall be marked, whether it stopped at both ends or not, and an arrow back from a gate if the run went back from that gate; the run's ticket shall be marked in its box. |
| `FLAT-010` | Revise | Where the flat view is at least 40 rem wide, the boxes of the places shall stand in rows of at most five, each read from left to right, with an arrow from the end of each row to the beginning of the next, and "Shipped" shall stand under the last; otherwise all shall stand in one column from top to bottom. No row shall end between two boxes that an arrow back joins (FLAT-001). Of the arrangements that keep to this, it shall be one with the fewest rows; of these, one in which the longest and the shortest row differ least; and of these, the one whose first rows are the longest. |
| `FLAT-012` | Revise | "or for a run that has ended the box of its last stay or "Shipped"" becomes "or for a run that has ended "Shipped" or the box of its last stay that has a place (PLAY-070)". The rest stays as it is. |
| `BOARD-003` | Revise | The page shall offer "How it works", which gives the name and the description of each place on the line as the feed passes them on (FEED-015), those of the approval at a barrier, except for what BOARD-072 leaves out. |
| `BOARD-060` | Revise | "a list of the ten places of PLAY-001" becomes "a list of the places of PLAY-001". The rest stays as it is. |
| `BOARD-061` | Revise | The last sentence becomes "A chosen step shall stay chosen when the made-up day is switched on or off, as long as the line has it (BOARD-112)." The rest stays as it is. |
| `BOARD-062` | Revise | While a step is chosen, the board shall show a panel with the step's name and its words from "How it works" (BOARD-003), and for a step that runs alongside others (FEED-015) "At the same time as" and their names; when a step is chosen while "How it works" is open, "How it works" shall close. |
| `BOARD-067` | Revise | The last part becomes "and on a screen less than 30 rem high the step's panel shall show its name and at least the first three lines of its words without scrolling; what does not fit into the panel shall be reached by scrolling (BOARD-113)". The rest stays as it is, also how much of the height is left free. |
| `BOARD-073` | Revise | "which of the ten stops it is" becomes "which of how many stops it is", and "the design's line for the place" becomes "the design's line for the place or, where the design has none, its description (FEED-015) up to and with the first full stop that a space or the end follows, or all of it where there is none". The rest stays as it is. |
| `BOARD-078` | Revise | After "a title of up to 80 characters" comes ", a place's name of up to 30 and a line for it of up to 110". The rest stays as it is. |
| `BOARD-084` | Revise | "the step's name and its sentence" becomes "the step's name and its words (BOARD-062)". The rest stays as it is. |
| `BOARD-089` | Revise | "a step is followed by one that comes earlier in the factory's order of steps" becomes "a step is followed by one that comes earlier on the line, where steps that are not on the line are left out". The rest stays as it is. |
| `BOARD-110` | Add | Where the board names a step that is not on the line, it shall use the name that step has on the page's own line (FEED-040) or, if it is not on that either, its `id`. |
| `BOARD-111` | Add | The invitation of BOARD-070 shall say that the walk takes "about a minute" when its stops (PLAY-061) take less than 90 seconds together, and otherwise "about" and their time in whole minutes, rounded, such as "about two minutes", as a word up to ten. |
| `BOARD-112` | Add | When the line changes (PLAY-071), or a name or a description does, the list of steps, "How it works", the open panels, the list of tickets and the flat view shall show it with the next words the page writes, and the ends of BOARD-094 shall be those of the new line. A chosen step that is no longer on the line shall be let go, with the keyboard's focus as BOARD-066 says, or on the button "Steps" where the step is gone from the list; any other choice and the focus shall stay. |
| `BOARD-113` | Add | While the last line of the words in a step's panel is not whole in sight because the panel scrolls, a mark at the panel's lower edge shall show that more follows; otherwise there shall be none. The mark shall take no click or tap, and screen readers shall pass over it. While the focus is in the panel, the up and down arrow keys shall scroll it. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/feed/feed.test.ts` | Change | `FEED-011`, `FEED-015`, `FEED-032`, `FEED-040`, `FEED-041`: a description that is missing, no object, empty, with a step without a name, with a blank one, with two equal ids, with an approval without a name; `gate`, `backTo` and `after` that make no sense; an open and an ended run at a step that is not on the line. The page's own line is compared with the description in the file the factory sent, kept as a sample, so that it cannot be mistyped |
| `src/playback/playback.test.ts` | Change | `PLAY-001`, `PLAY-003`, `PLAY-007`, `PLAY-008`, `PLAY-011`, `PLAY-025`, `PLAY-061`, `PLAY-070`, `PLAY-071`: lines of one, two, seven, eight and twelve steps; old runs on a line without one of their steps, live, in a replay and in the walk; the line changes while a crate travels, in a replay and during the walk |
| `src/scene/scene.test.ts` | Change | `SCENE-001`, `SCENE-002`, `SCENE-006`, `SCENE-030`, `SCENE-060`, and `SCENE-038` for up to twenty places: the ten places of today stand to the hundredth where they stand now; no two places are closer together than they are today, for every number up to twenty; the general machine moves, rests and has its show by the rules of `SCENE-050` to `SCENE-054` |
| `src/flat/flat.test.ts` | Change | `FLAT-001`, `FLAT-002`, `FLAT-007`, `FLAT-008`, `FLAT-010`, `FLAT-012`: the rows for every number of places up to twenty and every place of the gate |
| `src/board/board.test.ts` | Change | `BOARD-003`, `BOARD-060`, `BOARD-061`, `BOARD-062`, `BOARD-073`, `BOARD-084`, `BOARD-089`, `BOARD-110`, `BOARD-111`, `BOARD-112`, `BOARD-001` for the sentence for visitors, `BOARD-012` for a new approval, `BOARD-068` and `BOARD-069` for the drawing of the general machine, and `BOARD-044` for a name that looks like HTML; the names that the tests have written out become those of the description |
| `e2e/floor.spec.ts` | Change | `BOARD-067`, `BOARD-113`, `SCENE-030`, `SCENE-060`, and `SCENE-038` with the longer line: the whole line with its shelf is in the free part at 1024 × 640, 1280 × 800 and 1920 × 1080. After the line has changed ten times the graphics chip holds no more than after the second time. The longest description of the factory is tried on the small phones of `BOARD-067` |
| `e2e/flat.spec.ts` | Change | `FLAT-001`, `FLAT-010`, `FLAT-011`, `FLAT-012` with the longer and the shorter line, and with a name of one long word |
| `e2e/walk.spec.ts` | Change | `BOARD-073`, `BOARD-078`, `PLAY-061` with the longer line |
| `src/testing/runs.ts` | Change | None of its own: a description with names, descriptions and both approvals, and longer and shorter ones |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/format.ts` | Change | Reads the line from the description; a step is any name |
| `src/feed/own-line.ts` | Add | The page's own line |
| `src/feed/feed.ts` | Change | Passes on the line in place of the approvals |
| `src/feed/made-up-day.ts` | Change | A whole description; the longer and the shorter line |
| `src/playback/places.ts` | Add | The places that follow from a line |
| `src/playback/stays.ts` | Change | Places from the line; stays without a place |
| `src/playback/travel.ts` | Change | The order of the places is the line's |
| `src/playback/walk.ts` | Change | Stops from the line |
| `src/playback/playback.ts` | Change | Says with every moment which line it is for; puts the crates in place when it changes |
| `src/scene/look.ts` | Change | Works out where the places stand, how long the belt is and where the shelf and the rail are |
| `src/scene/line.ts` | Change | Table, belt, rail and shelf in the size of the line |
| `src/scene/machines.ts` | Change | The general machine; a barrier for every approval |
| `src/scene/scene.ts` | Change | Builds the line anew when it changes and gives back what the old one took; the first view fits the line's length |
| `src/scene/view.ts` | Change | For the browser tests: how much the graphics chip holds |
| `src/flat/flat.ts` | Change | Boxes, rows and arrows from the line |
| `src/board/words.ts` | Change | Names and explanations from the line; the walk's own lines stay; words for a new approval |
| `src/board/drawings.ts` | Change | The general machine, flat |
| `src/board/board.ts` | Change | Lists, panels and the walk from the line; the mark in the panel; the invitation's words |
| `src/main.ts` | Change | Tells the parts of the page about the line; reads `line` from the address, not in production |
| `src/style.css` | Change | Rows of any length, the drawing of the general machine, the mark in a step's panel |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.
- Nothing to install, and nothing about hosting changes. The factory needs no change for this: it already sends the description.

## Cross-Segment Effects

- `feed` no longer passes on a list of approvals but the line; `playback`, `scene`, `flat` and `board` all read the line from what `playback` says for the moment, so that the picture, the boxes and the words cannot be of two different lines.
- `hosting` is unchanged.
- **ZZF-147** (Back and Forward, already in the code) goes by the order of the places, which now comes from the file. Its specs hold as they are.
- **ZZF-150** (demo mode) is to ship before this. It changes the made-up day, `FEED-032` and the button's name; this change adds to what it leaves. The demo in production shows the factory's own steps, never the longer or the shorter line.
- **The factory** (`andreizimin/software-factory-andrei`): a step gets onto the floor with the release that adds it there. Until then its own checks refuse any other steps than today's eight, and its file names only these.

## Decisions Needed

Answered on 2027-01-01:

1. The design says that the floor shows this factory's eight steps, not whatever steps it is given. Change that? — **It appears by itself.** The line grows and shrinks with the file. Today's steps keep their machines, and a new one gets a plain general machine until someone designs one for it.
2. Do the file's names and descriptions replace the page's wording? — **The file's words.** The guided walk keeps its own sentences for today's steps.

3. **Are the two approvals also called what the file calls them?** — **The file's names.** The page chose "Approve the plan" and "Approve the result" on purpose, because a visitor understands them without explanation. The file calls them "Intent approval" and "Behavior approval".
   - *The file's names (recommended)*: this follows answer 2, there is one place for every name, and the description under it explains the word. Should "Approve the plan" be the better name, it can be changed in the factory's file, and then it is right everywhere.
   - *The page's names for these two*: nothing changes for visitors, but the floor and the factory go on using different names for the same thing.
   - In both cases a ticket still says "Waiting for Andrei to approve the plan" or "the result".
4. **How are steps shown that run at the same time?** — **In words.** The ticket asks for it, but today no two steps do, the factory refuses a file that says so, and a ticket's record can only name one step at a time.
   - *In words (recommended)*: they stand one after the other on the belt, and the box and the panel say "At the same time as" and the other step's name.
   - *With a belt that forks*: a picture of something that does not exist yet and that no ticket could be shown in. It can follow when the factory has such steps.

## Must-Stop Areas

None

## Risks and Edge Cases

- **What changes on the page on the day of the release.** "Deploy to dev" becomes "Trial version" and "Deploy to prod" becomes "Release". The explanations are the factory's, which say "the owner" where the page says "Andrei". If that reads oddly, it is changed in the factory's file, not here.
- **Long explanations.** The factory's text for Preview has more than 400 characters, where the page's had under 90. On small phones it does not fit into the step's panel. The panel takes no more of the height than it may today, so that the machine stays in view, and scrolls, with a mark that more follows.
- **A faulty description** is never used in part: a line with one step left out would look complete and be wrong. The page then has its own copy of today's line, as it has today without a description, and says of nobody that they decide there.
- **A run that is at a step the line does not have.** Leaving the step out would show the run where it is not: in the trial, a ticket in Preview was shown as waiting for the approval of its plan. So such a file is refused, as today, and the page says that it does not understand what the factory sent.
- **Old runs and a step that is gone.** They stay on the shelf, in the list and in the replay. The crate does not stop at what is no longer there, and the ticket's panel still names the step and how long it took.
- **Old runs and a new step.** The boxes and the walk say that the ticket did not stop there, until the first ticket has gone through it.
- **The line changes while someone is looking.** Everything is put in place at once, without a show of movement that did not happen. A guided walk is finished on the line it began with.
- **Rebuilding the picture** took about 50 milliseconds on the Mac of the trial and left graphics memory behind when only the obvious parts were given back. So a test measures it over ten changes.
- **A very long line.** Up to twenty places the whole line fits the first view on a screen of 1024 × 640 and larger. A longer one is still drawn, but its ends can lie outside the first view. Names that have no room are left out, as today; the list and the flat view have them all.
- **The first moment.** Until the first answer the page shows its own line. Should the factory's differ by then, the line changes once, right after the page has opened.
- **Text from the file** is shown as text and never read as page code (`BOARD-044`).
- **Nothing is stored**, and the file already holds all that is shown, so nothing becomes public that is not public now.

## Verification

- `npm test`, the browser tests, type check, spec check and build.
- On the ticket's own address, with the real runs: the picture is as before, and the names and explanations are the factory's. On a small phone, upright and sideways: choose Preview in the list of steps and scroll its explanation.
- The same address with `?line=longer` and the made-up day on, on a phone and on a computer: twelve steps and three approvals stand on the line. Go along it with Forward, look at a new step from close by, switch to the flat view, choose a ticket, and take the guided walk.
- The same with `?line=shorter`: the trial version is gone, and a replay of the old ticket that was there goes past without a stop.
- With a keyboard and a screen reader: a new step is read out by its name and its words.
- A production deploy follows the behavior approval. After it, `line` in the address of production changes nothing.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 7 places | 7 places | |
| LLDs | `feed`, `playback`, `scene`, `flat`, `board` | The same five | |
| Specs | +9 ~29 −0 | +9 ~29 −0 | |
| Tests | 9 files | 9 files | |
| Code | 20 files, 2 of them new | 20 files, 2 of them new | |

### Surprises

- The code was brought over from the trial before most of the new tests were written, so those tests did not fail first. In their place, seven faults were put into the code one at a time, and the unit tests found each.
- Going back to an older version of the page: a version from before this change knows only its own eight steps. Should the factory have added a step by then, that version refuses a file with an open ticket at the new step and says that it does not understand what the factory sent. Later versions take the steps from the file.
- The first version looked through the record of every ticket for each picture, to see whether the line still has a place for it. That made one of the unit tests three times as slow. The page now looks once per ticket and line.
- In the flat view a name of one very long word ran out of its box. Such a word is now broken, and only such a word.
- Chrome left the last pixel or two at a panel's lower edge free of the mark, and words showed there. The mark now reaches past the edge.

### Commits

| Hash | Message |
|---|---|
| `fca910d` | CO-023: The floor draws the line from the factory's own description: the change |

### Measurements

| | |
|---|---|
| Tests before → after | unit 410 → 481, browser 178 → 196 |
| Lines changed | +896 −356 (code), +947 −174 (tests), +178 −108 (docs, without this change order) |
| Agent time | not measured |
| Deployed | not deployed |
