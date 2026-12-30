# CO-007: A guided walk that follows one ticket from start to finish

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-30 |
| Completed | 2026-12-30 |
| Ticket | ZZF-143 |

## Request

"The floor does not really tell the story yet. I want a first-time visitor to understand what the factory does in about a minute."

- "A guided walk that follows one ticket through the factory, from start to finish"
- "At each step the camera moves there and a short line says what is happening and why"
- "It shows where the gates are and where I am asked to approve"
- "The visitor can start it, pause it and leave it at any point"
- "It is offered on the first visit, and can be started again later"

## Intent

A visitor who has never heard of the factory presses one button and is taken along the line in a little over a minute, with the real ticket that shipped last. The camera stops at each of the ten places. The ticket's crate stands wherever the ticket itself stood, and a panel says in a line what happens at the place and why, and what happened to this ticket there.

What the panel says at each stop:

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

What it adds about the ticket. Every row that applies is shown, in this order, and where none applies nothing is added:

| When | The words |
|---|---|
| The ticket went from here to an earlier place | "This ticket was sent back from here once.", "twice.", "3 times." and so on |
| An approval is recorded here, and the ticket stood here at any time | "Andrei reviewed and approved this one.", "Andrei approved this one without looking." or, when the record does not say whether he looked, "Andrei approved this one." |
| An approval is recorded here, and the ticket never stood here | "Andrei had already approved this one, so it did not wait here." |
| The ticket never stood here, and no approval is recorded here | "This ticket did not stop here." |

No approval is ever claimed that the record does not hold.

The other words: the invitation says "New here? Follow one request for Andrei's projects through the factory, in about a minute." with the buttons "Start the walk" and "Not now". The panel's buttons are "Pause" or "Go on", and "Leave the walk"; at the end "Start again" and "Leave the walk". The line that says how things stand reads "Guided walk. This is how ZZF-142 went through the factory.", with the walk's own ticket. While the factory cannot be reached or understood, that line says so instead, in the words it has today.

## Predicted Impact

### HLD

- **A walk for a first-time visitor (new, under Approach):** what the walk is, that it follows a real ticket, that it is a shortened telling which passes each place once and says in words where the ticket was sent back, and that it is offered each time the page opens, because the page remembers no one.
- **System Design:** in the table of components, `playback` also owns the walk and `board` its panel and the invitation.

No tenet, goal or key decision changes.

### LLDs

| Component | Section | Change |
|---|---|---|
| `playback` | The guided walk (new) | Which run it follows, its ten stops and their times, what the crate does at each, pausing, the end, and what goes on behind it |
| `playback` | Decisions & Alternatives | Rows: a real ticket, not a made-up one; each place once with the returns told in words, not every return shown |
| `board` | The guided walk (new) | The invitation, the button, the panel, its two tables of words, what the page leaves out meanwhile, the end, the keyboard and screen readers |
| `board` | The page | The invitation under the sentence for visitors, and the button "Guided walk" beside "Steps" |
| `board` | How things stand | A row for the walk |
| `board` | Decisions & Alternatives | Rows: offered each time the page opens; the walk has lines of its own instead of the sentences of "How it works"; the page leaves out its other controls during the walk |
| `board` | Relies on | The walk's stops and what happened at each come from `playback` |
| `scene` | The camera | During the walk the camera goes to each stop as to a chosen step, and shows the whole line at the end |
| `scene` | Crates | No name of a place or a crate stands under the buttons at the left edge, now that there are two |
| `scene` | Relies on | The walk's present stop comes from `playback`, and the room its panel takes from `board` |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `PLAY-060` | Add | When the viewer starts the guided walk and a run has the outcome `shipped`, playback shall show the walk of the run with that outcome that ended last, and shall keep to that run as its record was at that moment, also when a later file changes it or no longer has it, but without its title once a file holds that back, until the walk is left or started anew. While the walk is on, the floor shall count as neither live nor in a replay and as known to be current, no other crate shall be on the line, and the shelf shall hold what PLAY-043 names for that run. |
| `PLAY-061` | Add | The walk shall stop once at each of the ten places, in the order of PLAY-001: for eight seconds at the two barriers, at `deploy-prod`, and at each place from which the run went back to an earlier one or where it has no stay, and for seven at any other. |
| `PLAY-062` | Add | In the walk the crate shall go once, in the order of PLAY-001, through the places where the run has a stay, leaving out every return and every failed, asking or stopped state: in the state `waiting` at a barrier and `working` at a machine. It shall come in on the way to the first of them when the stop there begins, and not be shown before. It shall leave each of them for the next when the stop after it begins; but where it stands at a barrier or `deploy-prod`, or such a stop lies between the two places, four seconds after the first of these stops began. Each way shall take two seconds, and a crate that arrives before the stop at its new place begins shall wait there. Four seconds after a stop at a barrier began, the thumbs up of PLAY-034 shall appear there if the run has an approved attempt (PLAY-018) with that place, and otherwise none; when the crate leaves `deploy-prod`, the rocket of PLAY-027 shall be launched. Both shall run on the walk's own time. |
| `PLAY-063` | Add | The walk shall stand still while the viewer has paused it and while the page is hidden. After its last stop the crate shall go to the shelf, and the walk shall stay at its end until the viewer leaves it or starts it again. |
| `PLAY-064` | Add | When the viewer leaves the walk, the floor shall be live or replay as it would be without the walk, with every crate of a live floor where it would have been, and a replay shall go on from the moment it had when the walk began. |
| `PLAY-065` | Add | For each stop playback shall say whether the run has a stay there, in any attempt, how often the run went from there to an earlier place, and which approval is recorded there: that of the run's last approved attempt with that place (PLAY-018), with whether Andrei reviewed the change, or none. |
| `PLAY-066` | Add | While the viewer's system asks for reduced motion, the crate shall be at the next place of the walk from the moment at which it would otherwise have left the one before, no rocket shall be launched, and the stops shall last as long as otherwise. |
| `BOARD-070` | Add | When the page has a run with the outcome `shipped`, it shall show under the sentence for visitors the design's invitation, with a button that starts the walk and one that puts the invitation away; once a walk was started or the invitation put away, it shall not come back until the page is loaded again, also when the made-up day is switched on or off. On a screen less than 44 rem wide the invitation shall take the place of the sentence, shall be left out while a run or a step is chosen or the list of steps is shown, and shall make the header at most two rem higher than the sentence does, on a screen at least 360 CSS pixels wide with text at its usual size. On a screen less than 30 rem high it shall not be shown. |
| `BOARD-071` | Add | While the page has a run with the outcome `shipped` and no walk is on, it shall offer beside the button "Steps" a button "Guided walk" that starts the walk (PLAY-060). When a walk starts, any chosen run or step shall be let go, and "How it works" and the list of steps shall close. |
| `BOARD-072` | Add | While the walk is on, the page shall leave out the sentence for visitors, the invitation, the tickets, the controls of a replay, the choice between Live and Replay, the way to go to live and the buttons "How it works", "Busy day", "Steps" and "Guided walk", and shall go on saying that everything shown is made up where it is. |
| `BOARD-073` | Add | While the walk is at a stop, the page shall show a panel with the ticket's identifier, its project and its title (BOARD-013, BOARD-014), which of the ten stops it is, the place's name, "A person decides here" where BOARD-008 says so, the design's line for the place, and the design's words for what happened to the ticket there (PLAY-065). |
| `BOARD-074` | Add | The walk's panel shall have a button that pauses the walk and goes on with it, and one that leaves it; Escape shall leave it too. When the scene reports a clicked crate or place's name during the walk, the board shall leave the walk and choose that run or step. |
| `BOARD-075` | Add | When the walk is at its end, the panel shall say "That is the whole line. This ticket went live." and how long the run took from its start to its end, in the form the panel of a run gives lengths (BOARD-023), and offer to start the walk again and to leave it. |
| `BOARD-076` | Add | When a walk starts, the keyboard's focus shall go to the button that pauses it, and when it is left without a run or a step being chosen, to the button "Guided walk"; when the invitation is put away, the focus shall go to that button, or where there is none to "How it works". |
| `BOARD-077` | Add | When the walk comes to a stop or its end, the page shall announce the panel's text once to screen readers. |
| `BOARD-078` | Add | The walk's panel shall lie within the screen where the panel of a step stands, also while the scene cannot draw (SCENE-043). With text at its usual size and a title of up to 80 characters, everything in it shall be in sight without scrolling at every stop and at the end, on every upright screen at least 360 CSS pixels wide and 640 high, where the header, the footer and the panel together shall leave at least three tenths of the height free, and on every sideways screen at least 640 wide and 340 high, where the header and the footer shall leave at least two fifths; for this a title may be cut to two lines for the eye but not for screen readers, and on a screen less than 30 rem high be left out after the first stop. Where the panel does not fit, it shall be scrollable, its buttons shall stay in sight, and each stop shall begin at its top. |
| `BOARD-030` | Revise | The page shall always show one line that says how things stand, in the words of the design's table for the feed's state, live, replay or the guided walk, and, except during the walk, whether a run is open. |
| `BOARD-031` | Revise | While the feed's state is `unreachable` or `not-understood`, the line of BOARD-030 shall say so and give the time of the file in use, whether the floor is live, replays or shows the guided walk, and in the walk in place of the walk's own words. |
| `SCENE-025` | Revise | While the belt before the place of a thumbs up (SCENE-019) is inside the part of the picture that the board leaves free, the thumbs up shall be wholly inside that part, wherever the camera is: between the board's header and its footer, between the sides of the screen, and, on a screen at least as high as it is wide, above the panel of a chosen run, above that of the guided walk and above "How it works" while they are open. And, from half a second after it appears until half a second before its four seconds are over (PLAY-034), it shall be at least twice as high as a crate, or as large as fits in that part where that is less. |
| `SCENE-038` | Revise | The middle of the picture shall be the middle of the part of the screen that the page's header and footer, the open list of steps and an open panel of a step, a run or the guided walk, and on a screen at least as high as it is wide also "How it works", leave free, except that on a screen where BOARD-064 hides the list, the list shall not count; and the whole line of SCENE-030, the shelf included, shall lie within that part as far as the limits of SCENE-031 allow. |
| `PLAY-040` | Revise | While no run is open and, by the viewer's clock, no run has ended less than 60 seconds ago, no crate still travels to its end (PLAY-021, PLAY-025) and no thumbs up of the live floor stands (PLAY-034, PLAY-036, PLAY-037), the floor shall, unless the guided walk is on (PLAY-060), replay, from the start of the loop when it was live before, unless the viewer has chosen live. |
| `PLAY-045` | Revise | When a run is open and the viewer has not chosen the replay, the floor shall be live, unless the guided walk is on (PLAY-060). |
| `PLAY-050` | Revise | Playback shall give a crate no place, state or movement that does not follow from the run's record in a file, other than its way between two places and, in the guided walk, what PLAY-062 leaves out. |
| `BOARD-001` | Revise | The page shall show the title "Factory floor", the design's sentence for visitors, a choice between Live and Replay, the list of tickets, and the line that says how things stand (BOARD-030), except for what BOARD-067, BOARD-070 and BOARD-072 leave out. |
| `BOARD-002` | Revise | While the floor replays, the page shall show controls for everything PLAY-044 lets the viewer do, except while BOARD-067 or BOARD-072 leaves them out. |
| `BOARD-033` | Revise | While the viewer has chosen the replay, a run is open and no guided walk is on, the line of BOARD-030 shall say that a run is in progress and offer to go to live. |
| `BOARD-034` | Revise | When the scene reports that it cannot draw (SCENE-043), the page shall say so in the design's words, and the list and the panel shall take the scene's place, except for the list during the guided walk (BOARD-072). |
| `SCENE-003` | Revise | While a crate in the state `working` is at a machine and the floor is known to be current (PLAY-032), that machine shall move unless the guided walk is paused (SCENE-039), and no other machine shall, except in a show (SCENE-050). |
| `BOARD-003` | Revise | The page shall offer "How it works", which explains each of the ten places on the line in one sentence, except for what BOARD-072 leaves out. |
| `BOARD-005` | Revise | Where the page is built for a stage other than `production`, the page shall offer a switch to the made-up day and shall say, while it is on, that everything shown is made up, except for what BOARD-072 leaves out. |
| `BOARD-007` | Revise | While none of the page's runs has ended, the page shall show Replay as unavailable, to screen readers too, and keep it reachable with the keyboard; and unless the feed's state is `waiting`, it shall show "Nothing to replay yet" under the choice between Live and Replay and give these words to screen readers as the button's description, except for what BOARD-072 leaves out. |
| `BOARD-060` | Revise | The page shall offer at its left edge a button "Steps" that shows and hides a list of the ten places of PLAY-001, in that order and by the names they have in the scene; the list shall be hidden when the page opens. BOARD-072 leaves both out during the guided walk. |
| `SCENE-039` | Add | While the guided walk is at a stop (PLAY-061), the scene shall give its place the camera and the room for its name that a step chosen when the stop began would have (SCENE-022, SCENE-037), and no step shall count as chosen; at the walk's end and when it is left with nothing chosen, the camera shall go to what SCENE-030 describes, on a screen taller than wide around the walk's crate at its end. While the walk is paused, no machine shall move. |
| `SCENE-022` | Revise | If there is no room for every name, then the scene shall show that of the chosen step first, then those of crates, then those of places where a crate is, then the others; and while a step is chosen, the scene shall not show another place's name where it would stand on that step's machine or barrier or within 48 pixels above it. Of the names that one of the board's buttons lying over the picture would cover, even in part, the scene shall show only that of a chosen step. |
| `SCENE-030` | Revise | While no run and no step is chosen, the viewer has not moved the camera and the guided walk is not at a stop (SCENE-039), the camera shall show the whole line on a screen at least as wide as it is high, and on any other screen the part of the line around the crate whose run changed last by the times in its record, or in a replay the run being replayed. |
| `SCENE-034` | Revise | When the viewer has moved the camera while no run and no step is chosen, the camera shall stay as the viewer left it until a run or a step is chosen or let go, or the guided walk comes to a stop or its end or is left (SCENE-039). |
| `PLAY-034` | Revise | When a crate travels on from an approved attempt (PLAY-018), or in the guided walk when PLAY-062 says, playback shall show a thumbs up for four seconds, in a replay by the replay's own time, at the place a crate has while it waits for an approval in that step (PLAY-003, PLAY-007), marked as reviewed, not reviewed or unknown, also while the viewer's system asks for reduced motion; a later thumbs up at the same place shall take the place of an earlier one. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/playback/playback.test.ts` | Change | `PLAY-060` to `PLAY-066`: a plain run, one sent back several times, one approved before it was shown, also after an earlier wait at the same barrier, one with no approval recorded, one without a step, a run that a later file changes or drops, new files and a new run during the walk, pausing, a hidden page, the end, leaving to live and to a replay |
| `src/board/board.test.ts` | Change | `BOARD-030`, `BOARD-031`, `BOARD-033`, `BOARD-070` to `BOARD-077`: also that no line is longer than 22 words |
| `src/scene/scene.test.ts` | Change | `SCENE-039`: the picture's time stands still while the walk is paused, as in a paused replay |
| `e2e/walk.spec.ts` | Add | `BOARD-070` (also the header's height), `BOARD-074`, `BOARD-076`, `BOARD-078`, `SCENE-025`, `SCENE-038`, `SCENE-039`, on the laptop and the phone and without 3D; and `BOARD-040`, `BOARD-043`, `BOARD-045` with the invitation and the walk's panel shown; `SCENE-022`: no name is covered by the buttons at the left edge; `SCENE-034`: the next stop takes back a camera the viewer turned |
| `e2e/saved-data.spec.ts` | Change | `BOARD-051`: putting the invitation away and taking the walk save nothing |
| `e2e/floor.spec.ts` | Change | `BOARD-001`, `BOARD-070`: the test of a step on an upright phone puts the invitation away on the made-up day before it looks for the sentence, whose place the invitation takes there |

### Code

| File | Action | What changes |
|---|---|---|
| `src/playback/walk.ts` | Add | The walk of a run: its stops, the crate's way through them and what happened at each |
| `src/playback/playback.ts` | Change | Starts, pauses, ends and shows the walk, and keeps the live floor and the replay behind it |
| `src/board/board.ts` | Change | The invitation, the button, the walk's panel, and what is left out meanwhile |
| `src/board/words.ts` | Change | The walk's words and its line in how things stand. Its ten lines stand beside the sentences of "How it works", so that who changes one sees the other |
| `src/style.css` | Change | The look and place of the invitation, the button and the panel |
| `src/scene/scene.ts` | Change | The camera goes to the walk's stops; machines stand still while it is paused; names make way for the board's buttons |
| `src/scene/look.ts` | Change | How fast the picture's time runs, live, in a replay and in the walk: one rule, moved here from `scene.ts` so that a test can check it |
| `src/main.ts` | Change | Connects the walk's buttons to playback and its stop to the scene, and tells the scene where the board's buttons are |

### Other

- `docs/change-orders/README.md`: this change order's row.
- No dependency, asset or deploy change.
- **Amended during the build, after the first approval:** `e2e/floor.spec.ts`; the revised `SCENE-022`, `SCENE-030`, `SCENE-034` and `PLAY-034`; in `SCENE-003` also the exception of ZZF-146; the row on the section "Crates" of `scene`. The first build showed that an older test looks for the sentence for visitors where the invitation now stands, and that "Guided walk" beside "Steps" can cover a place's name on a phone, which could then be neither read nor tapped. The other three specs described the camera and the thumbs up without the walk, which contradicted `SCENE-039` and `PLAY-062`; what the walk does is unchanged.

## Cross-Segment Effects

The change is mainly in `board` and `playback`. `scene` absorbs a camera that is led by the walk, and a third panel it makes room for. `feed` and `hosting` are not touched.

## Decisions Needed

1. "It is offered on the first visit" conflicts with BOARD-051, "The page shall store nothing in the viewer's browser": the page cannot tell a first visit from a later one. Offer it each time the page opens, remember in the browser that it was offered, or reject the ticket? Recommended: each time the page opens.
   **Answer (Andrei, 2026-12-29):** every time it opens. The rule stays as it is.
2. Which ticket does the walk follow, the real one that shipped last or a made-up example? Recommended: the real one, because the high-level design says that the production page shows nothing that did not happen.
   **Answer (Andrei, 2026-12-29):** the last one that shipped.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **A messy real ticket.** The ticket that shipped last may have been sent back many times; ZZF-142 was, five times. Showing every return would take minutes and bury the story. The walk passes each place once and says in words how often the ticket was sent back from there. Questions to Andrei and stops that needed him are not told in the walk either; 16 of the 27 shipped runs had one. The full history stays in the ticket's own panel, and PLAY-050 names the walk as the one place that leaves something out.
- **An approval given before it was asked for on the floor** left no wait in the record. The crate then does not stand at the barrier, and the panel says that Andrei had already approved. The person and the barrier are still shown, and the thumbs up appears. Where no approval is recorded at all, the walk claims none.
- **The last ticket is often one about the factory itself,** with a title only Andrei understands: 13 of the 27 shipped runs in the live file on 2026-12-29 were. The lines are worded so that they hold for those too, but the title will mean little to a visitor.
- **A ticket taken back later.** The walk says that the ticket went live, not that it still is.
- **The factory works on while someone takes the walk.** The page keeps up behind it, and shows how things are as soon as the walk is left. The line below says that this is a guided walk. A walk left at its end stays there, so a page forgotten in that state no longer shows what is live.
- **Andrei sees the invitation on each of his own visits.** It stands in the header, not over the picture, and goes away with one press. On a phone it takes the place of the sentence for visitors, so the header grows by two rem at most.
- **A phone held sideways** has no room for the invitation. The button "Guided walk" is there.
- **Reading speed.** A stop has at most about 30 words, and eight seconds where words about the ticket are added. The walk takes 73 to 80 seconds. Who needs longer can pause.
- **Nothing has shipped yet,** or the page has no runs: there is no invitation and no button.
- **A title that is not public** is replaced by the usual words. A shipped ticket's title is public, unless the factory later holds it back; the walk then drops it too.
- **"Approved without looking"** would be told to every visitor who takes the walk, once the factory records whether Andrei looked (ZZF-122) and it is true of the last shipped ticket. The words are those CO-004 introduced for a ticket's own panel. Nothing in the live file holds this yet.
- **Going back and forward by hand** between stops is not part of this change; ZZF-147 asks for such buttons for the steps.
- **ZZF-146** (a show when a step is picked, CO-006) was released to `main` while this was being built, with `SCENE-050` to `SCENE-054`, `PLAY-053`, `BOARD-068` and `BOARD-069`. This change is merged with it before it goes on. A stop of the walk is not a pick by the viewer, so it starts no show (SCENE-039). `SCENE-003` keeps both exceptions.
- **ZZF-199:** sites other than the live one cannot reach the factory's real runs at present. On the ticket's own site the walk is therefore tried with "Busy day" on, where it follows a made-up ticket.

## Verification

- The new and changed tests fail before the code is written.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site with "Busy day" on, on a computer and on a phone held upright and sideways: take the walk from the invitation to its end and time it; on the phone, see everything in the panel without scrolling; see the camera stop at all ten places with the crate, the hand raised at both approvals and the thumbs up after it, and the rocket leave; pause and go on; leave halfway, with the button and with Escape; start it again from "Guided walk"; load the page again and see the invitation again.
- With a system that asks for less motion, and in a browser without 3D: take the walk once.
- After the release, on the live site: take the walk with the real ticket that shipped last.
- The release to production follows the approval of the result.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 2 changes | 2 changes | |
| LLDs | 10 rows | 10 rows | Two half-sentences in `playback` §§ Live and Replay also point to the walk, so that the prose agrees with the revised specs |
| Specs | +17 ~20 −0 | +17 ~20 −0 | Worded as in the table above |
| Tests | 6 files | 6 files | |
| Code | 8 files | 8 files | |

### Surprises

- **The change order had to be amended.** What the first build showed is under Other in the Predicted Impact.
- **ZZF-146 was released meanwhile.** Seven files conflicted. A stop of the walk starts no show, because the scene's shows follow what the board says is chosen, and the walk chooses nothing.
- **A sideways phone was a few pixels short** for the whole panel once "Everything shown is made up." took a line. The panel stands closer to the header and the footer there.
- **"Not now" wrapped to a line of its own** on screens about 700 pixels wide and made the header too high. The two buttons now stay together and the text wraps instead.
- **The first test for covered names proved nothing:** it passed without the fix as well. It now uses steps and screen sizes at which a name does come under the buttons, and fails without the fix.
- **The merge first dropped ZZF-146's exception from `SCENE-003`.** The review on dev found it; the app was not affected. The approved wording is back, and all 37 spec lines were then compared with the table by a script.

### Checks

- The new unit tests failed before the code was written (30 failures). The browser tests were first run with the code in place.
- All unit tests, the spec check, the typecheck, the build and the whole browser suite pass after the merge with ZZF-146.
- The walk was taken once in real time with "Busy day" on, at 1280×800 and at 390×664: 73 seconds to its end. The hand, the thumbs up, the rocket and the end were looked at in pictures.
- On the shelf the walk's crate can stand behind an earlier one, as in a replay.
- Not tried: a real phone, a real screen reader, and the walk of a real ticket, which only the live site has.

### Commits

| Hash | Message |
|---|---|
| `0815089` | A guided walk that follows one ticket from start to finish |
| `4ca7e09` | CO-007 is approved as amended |

The merge with `main`, with the amended specs and this Outcome, is a commit of its own after them.

### Measurements

| | |
|---|---|
| Tests before → after | unit 295 → 325, browser 100 → 128 (22 skipped) |
| Lines changed | +352 −27 (code), +844 −7 (tests) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
