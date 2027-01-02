# CO-022: A demo that anyone can switch on

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-150 |

## Request

"Most of the time there will not be much action on the floor. For someone curious who wants to see it in action, taken up to the max, I want a demo mode."

- A demo mode the visitor can switch on and off
- In demo mode, demo jobs go and float around the factory, through every step
- It shows off all the visualizations: the step shows (ZZF-146), the judges (ZZF-144), the human approvals with the thumbs up (ZZF-148), the headline numbers on a job (ZZF-149)
- Demo jobs can be clicked and inspected like real ones
- It is always clearly marked as a demo, so nobody takes demo jobs for real work
- Switching it off goes back to what is really going on

## Intent

A button "Demo" on the page, the live one included, fills the floor with invented tickets that go through every step, wait for approvals, fail, stop and ship. They can be clicked, replayed and followed on the guided walk like real ones. Pressed again, it brings back what is really going on. Three to seven tickets are on their way at any time. The demo does not start over: new tickets with new numbers keep coming for as long as it is on.

The test sites have had this all along, as the button "Busy day". This change brings it to the live page and marks it so that nobody can take it for real work, in three ways at once:

- "Demo" stands in yellow beside the page's title for as long as it is on.
- The line that says how things stand says "Demo. Every ticket shown is made up." It no longer speaks of a last word from the factory meanwhile.
- Every ticket is called DEMO and a number, on its crate, in the list and in its panel, and belongs to an invented project.

**This changes a rule of the page.** Until now the live page never shows anything that did not happen. From now on it does so when a viewer switches the demo on, and only then. The page always opens with what is real.

**One part of the request is met only partly.** The demo does not play the step shows (ZZF-146) by itself. As on the real floor, a show plays when someone picks a step, and only if that step is free at that moment. In the demo many steps are busy, so a picked step will often show a real machine at work on a demo ticket instead.

## Predicted Impact

### HLD

- **§ Every page but production can show every situation** becomes **§ A demo shows every situation**: on every address a viewer can switch to a made-up busy day, which is marked as a demo in three places. Alternatives considered: real finished tickets replayed at speed, which the replay does already, and which hold neither every situation nor many tickets at once.
- **Tenet "True over lively"**: the demo is the second exception, if the viewer switched it on and the page says so the whole time.
- **§ Something to watch when nothing is running**: names the demo beside the replay.
- **§ Success Metrics**: the sentence "The floor is judged broken if it shows a run in a place where the factory's record says it is not" holds while the demo is off. The floor is also judged broken if it shows the demo without saying so.
- **§ A show for a picked step** and **§ A walk for a first-time visitor**: what they say about showing only what happened holds outside the demo.

### LLDs

| Component | Section | Change |
|---|---|---|
| `feed` | The made-up day | It is there on every address, and is what the page calls the demo. Its tickets are called DEMO and its projects are invented. It goes on without end instead of starting again. For the real runs the time of the demo is as if the page had been hidden. The sentence about production goes |
| `feed` | Decisions & Alternatives | Invented tickets instead of real ones replayed at speed; part of the page instead of loaded when asked for, which could fail; new tickets without end instead of a day that starts again, which would empty the floor and close the panel that a visitor is reading |
| `feed` | Relies on; References | The factory sends `tokens` by now (FLOOR-028 there), so this is no longer a proposal. New: no team's tickets in Linear are called DEMO, and no project of the factory has the name of an invented one; unpinned, because this public repository cannot name all of them. The renamed section of the high-level design |
| `board` | The page | The button and the marker; the stage's name stays on every address but production |
| `board` | The guided walk | What stays during a walk in the demo; the walk's lines about Andrei's projects and approvals say how the factory works and stay as they are |
| `board` | How things stand | What the line says in the demo |
| `board` | Decisions & Alternatives | The line says that all is made up, instead of a line of its own below it: a phone has no room for one more, and "Last word from the factory" would be false |
| `scene` | Crates | The demo's projects are counted apart when colors are given, so that they use up none of the real projects' colors |
| `playback` | Decisions & Alternatives | Why the walk follows a real ticket outside the demo: a visitor should see what really happened unless they asked for something else |
| `hosting` | The live-site check; Decisions & Alternatives; Relies on; References | The demo is checked on every stage |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `FEED-030` | Revise | On every stage, the feed shall take its files from the made-up day while the demo is on (BOARD-005), and from the address of the run data at any other time. |
| `FEED-033` | Delete | The build for `production` shall contain neither the made-up day's data nor any way to choose it. |
| `FEED-034` | Revise | The made-up day shall go on for as long as the demo is on, with new runs that have identifiers of their own; every run that has been in one of its files shall be in every later one until at least ten minutes after it has ended. |
| `FEED-035` | Revise | When the demo is switched on, the page shall show the made-up day from its beginning, live, as if the page had just been opened with it. While the demo is on, the page shall count as hidden for the run data and its runs, and when the demo is switched off, as becoming visible again after that time, for FEED-003, FEED-004, PLAY-024, PLAY-028 and PLAY-036. When it is switched off, the page shall drop the made-up day's runs and show the real ones with the feed's state, the times and the choice of live or replay (PLAY-046) they had when the demo was switched on, or that an answer to a request then under way has brought since; a choice made in the demo shall not hold for them. |
| `FEED-036` | Add | Every ticket of the made-up day shall have an identifier that begins with "DEMO-", and each of its projects shall be one of these invented ones: `paper-boats`, `frog-race`, `night-sky`, `pancake-timer` and `word-garden`. |
| `FEED-037` | Add | Every file of the made-up day shall have at least three and at most seven runs that have not ended. |
| `BOARD-005` | Revise | On every stage, the page shall offer a button "Demo" that switches the made-up day on and off and tells screen readers which of the two it is, except for what BOARD-072 leaves out. The page shall open with the demo off. While the demo is on, the page shall show the marker "Demo" beside its title, live, in a replay, during the guided walk and while the flat view is shown (BOARD-087, BOARD-034). |
| `BOARD-006` | Revise | Where the page is built for a stage other than `production`, the page shall show the stage's name (HOST-004) in capitals as a marker beside its title; where it is built for `production`, it shall show no stage's name. |
| `BOARD-030` | Revise | The page shall always show one line that says how things stand, in the words of the design's table for the demo, the feed's state, live, replay or the guided walk, and, except during the walk and while the demo is on, whether a run is open. |
| `BOARD-032` | Revise | While the floor is live, the demo is off and the feed's state is `current`, the line of BOARD-030 shall give the time of the file in use. |
| `BOARD-033` | Revise | While the viewer has chosen the replay, the demo is off, a run is open and no guided walk is on, the line of BOARD-030 shall say that a run is in progress and offer to go to live. |
| `BOARD-036` | Revise | While the demo is off and the feed's state is `waiting`, the line of BOARD-030 shall say that the page is asking the factory. |
| `BOARD-072` | Revise | While the walk is on, the page shall leave out the sentence for visitors, the invitation, the tickets, the controls of a replay, the choice between Live and Replay, the way to go to live and the buttons "How it works", "Demo", "Steps" and "Guided walk" and those of BOARD-093. |
| `BOARD-097` | Add | While the demo is on, the line of BOARD-030 shall say "Demo. Every ticket shown is made up." while the floor is live, "Replay of the demo. Every ticket shown is made up." in a replay, and during the guided walk "Guided walk of a made-up ticket," followed by the ticket's identifier and a full stop. It shall not offer to go to live then; the button "Live" does that. |
| `BOARD-098` | Add | While no guided walk is on, on every upright screen at least 360 CSS pixels wide and 550 high and every sideways screen at least 640 wide and 340 high, with text at up to twice its usual size, each button in the header shall be in sight or be brought there by scrolling the header, with nothing over it. The markers of BOARD-005 and BOARD-006 shall be whole in sight while the header is at its top. When the button "Demo" has been pressed and the page has the runs it then shows, the button shall be whole in sight, and it shall look switched on while the demo is on. |
| `SCENE-012` | Revise | While the page has runs of eight projects or fewer, no two projects shall have the same color, also after the demo (BOARD-005) was on. |
| `HOST-043` | Revise | `test:live` shall fail if, on any stage, the demo cannot be switched on and off again or is not marked while it is on (BOARD-005); if, on a stage other than `production`, the marker of BOARD-006 does not show the name of the deployed stage; or if, on the `production` stage, a stage's name is shown. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/feed/feed.test.ts` | Change | `FEED-034`, `FEED-036`, `FEED-037`: the demo is asked every five seconds, as the page does (`FEED-001`), for 25 minutes, begun at five different seconds; no ticket is missing before its time, and no number comes twice |
| `src/playback/playback.test.ts` | Change | `PLAY-037`: the case of a day that starts again goes, because it does not any more; the spec's other tests stay |
| `src/board/board.test.ts` | Change | `BOARD-005`, `BOARD-006`, `BOARD-030`, `BOARD-032`, `BOARD-033`, `BOARD-036`, `BOARD-072`, `BOARD-097`: the button, the marker and the line with the demo off, on and off again; live, before the first answer, in a replay with and without an open run, and during the walk |
| `src/scene/scene.test.ts` | Change | `SCENE-012`: after the demo was on, eight real projects still have eight colors, and those given before are the same |
| `deploy/hosting.test.ts` | Change | `FEED-030`: the build of every stage has the demo's tickets, where until now production must not |
| `e2e/floor.spec.ts` | Change | `BOARD-098` for every button of the header on each size of screen, at usual and double text, with a long stage's name; `FEED-030`, `FEED-035`, `FEED-036`, `BOARD-005`: on, off, and off again after the page is loaded anew; a replay chosen before the demo is there again after it; the page asks for no run data meanwhile; switched off without a connection, the tickets from before are there, the line says after a while that the factory cannot be reached, and with the connection back the real tickets go on; `PLAY-024` after more than a minute of the demo, the real crates do not travel; the button's new name in the other tests, those of `BOARD-096` included |
| `e2e/walk.spec.ts` | Change | `BOARD-078`: without the room for the separate line, which is gone |
| `e2e/saved-data.spec.ts` | Change | The button's new name |
| `e2e/live.spec.ts` | Change | `HOST-043`, `BOARD-006`, `FEED-030`: on the deployed page, switch the demo on, see the marker and a DEMO ticket, switch it off and see neither |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/made-up-day.ts` | Change | The identifiers, invented projects with titles to match, and the same stories again and again under new numbers, each round beginning while the last one is under way; fewer tokens for the tickets that go through in the demo |
| `src/main.ts` | Change | The made-up day is part of every build; the real runs keep their feed and their playback while the demo is on, which are told that the page is hidden; the demo's first tickets are shown at once, so that the header does not change its height for a moment and move the button |
| `src/board/board.ts` | Change | The button on every stage and the marker |
| `src/board/words.ts` | Change | What the line says in the demo |
| `src/scene/look.ts` | Change | The demo's projects are counted apart when colors are given |
| `src/style.css` | Change | The marker; room for two markers; the header scrolls on a phone held sideways with large text; a little room under a replay's controls, above Back and Forward |
| `sst.config.ts` | Change | One comment, which says that the stage decides about the made-up day |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

- `playback`: its specs stay as they are. It shows the demo as live, as it does today on the test sites (PLAY-049), and applies its rules for a hidden page to the real tickets while the demo is on. In its design only a reason is reworded.
- `scene`: `SCENE-012` now holds also after the demo. Without the separate count, a project that first appears after the demo was on could get the color of another real one.
- `flat`: unchanged.
- The factory: nothing changes there, and the demo never reaches it.

## Decisions Needed

Answered on 2027-01-01:

1. Are demo jobs invented, or real finished tickets replayed at speed? — **Invented.**
2. **May the button "Live" stay lit while the demo is on?** — **Yes, it stays as it is.** It stands beside "Replay" and then means "the demo as it runs", although nothing in the demo is live.
   - *Yes, it stays as it is (recommended)*: the yellow marker and the line say that all is made up, and nothing at the top of the page moves when the demo is switched on.
   - *It says "Now" while the demo is on*: no word on the page then claims too much, but a button changes its name. `BOARD-001` and its test would be added to this change order.

## Must-Stop Areas

- deploy-settings
- aws-cost

## Risks and Edge Cases

- **The must-stop areas** are named only because of where two files lie: a test in `deploy/` and a comment in `sst.config.ts`. No setting of the deploy and nothing that costs money changes.
- **Someone takes the demo for real work.** The three marks of the Intent do not depend on each other. On a screenshot of a crate alone, its DEMO number is still there.
- **Someone shares the page while the demo is on.** The address is the same, and whoever opens it sees what is real. Loading the page again ends the demo too, because the page remembers nothing.
- **Something real happens during the demo.** The page does not show it until the demo is switched off. Then the real tickets stand where they stood before, and the page asks the factory at once. After more than a minute of the demo, the next answer puts the crates in place without travel and without a rocket, and shows the thumbs up for what was approved meanwhile, as after any time the page was hidden (`PLAY-024`, `PLAY-036`). After a shorter demo they travel on as usual.
- **The factory cannot be reached.** The demo needs no connection once the page is open, so it works then too. Switched off without a connection, the page shows the last tickets it knew and the time they are from, and after three failed requests in a row says that it cannot reach the factory. If it said so already before the demo, it says so at once.
- **Someone is looking at a demo ticket for a long time.** Its panel stays open while the ticket goes on and for at least ten minutes after it has ended. Then the ticket leaves the demo and the panel closes, as with any ticket the page no longer has (`BOARD-022`).
- **Numbers of demo tickets.** A ticket that goes through during the demo takes a minute or two, and its panel says so, because the page shows the time that really passed. Its tokens are few to match. The tickets that were over before the demo began have lengths and tokens like real ones.
- **A step's show while the demo is on** depends on a step that is free at that moment, as the Intent says. With at most seven tickets for ten places (`FEED-037`) some have no ticket at them, though one may be passing.
- **The judges (ZZF-144)** are not built yet. The demo has a change under review with the number of reviewers who are done, which is all the floor can show of them today. ZZF-144 will add its own part to the demo.
- **An invented project could have the name of a real one.** This repository is public and not every project of the factory is, so neither this change nor its tests, commits or branch name a project that is not already public on the floor or in this repository. The invented names are listed in `FEED-036`, so the test needs no list of real ones. A comparison with all of the factory's projects could be made only in its private repository. That is not part of this change.
- **Back and Forward and a replay's controls.** CO-021 is merged with a small fault: when the line that says how things stand takes one row, as in an ordinary replay, the speed buttons reach 3 pixels under Back and Forward, which `BOARD-096` forbids. Its test tries only a longer line. The demo's line always takes one row on a wide screen, so the fault would show there each time. This change gives the controls a little room below them, and the test now tries the short line too. The picture keeps its size while the floor is live.
- **Large text on a phone held sideways.** Today the buttons at the top then lie under the tickets, out of reach. The header scrolls there from now on, as it does on a phone held upright (`BOARD-098`). With such text the marker beside the title can be scrolled out of sight while the button "Demo" is in sight. The button itself is then yellow, and the tickets have their DEMO numbers.
- **The walk in the demo** explains each step in the same words as always, which speak of Andrei's projects and approvals. They say how the factory works. That this ticket is made up is said by the marker, by the line and by its DEMO number.
- **Visits** are counted as before. Switching the demo on is not counted.
- **CO-021** (Back and Forward) is merged into `main`, which this branch has to take in first. `BOARD-072`, `BOARD-093` and `BOARD-096` are read here as it leaves them.
- **CO-023** (the line follows the factory's description) comes after this change. Until then the demo has the eight steps the page knows, like the floor itself. From then on the demo's line is the page's own copy of the factory's (`FEED-040` there). A step that is added to the factory later is on the real floor at once, but in the demo only when a change to this page adds it to that copy. Both change the high-level design's section about showing every situation, which has its new name by then. They revise no spec in common and use no ID twice.

## Verification

- `npm test`, the browser tests, type check, spec check and build.
- On the ticket's own address, on a phone held upright and sideways and on a computer: switch the demo on, watch it for three minutes, choose a ticket, a step and the replay, take the guided walk, and look at it flat. The marker beside the title is there all the time. Switch it off: the real tickets are back.
- After the release, the live-site check does the same on the live page: on, marked, off.
- A production deploy follows the behavior approval.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 6 changes | 6 changes | |
| LLDs | 14 sections of 5 components | 15 sections of 5 components | One more in `playback`, see below |
| Specs | +4 ~12 −1 | +4 ~12 −1 | |
| Tests | 9 files | 9 files | |
| Code | 7 files | 7 files | |

### Surprises

- `playback`'s design named the made-up day that starts over as an example in § Live, which was not declared as a section. Half a sentence there is gone, because the day does not start over any more.
- When the demo was switched on, the page was without tickets for up to an eighth of a second. The invitation to the walk went away and came back, the header changed its height, and with large text the button that had just been pressed moved. The demo's first tickets are now shown at once.
- The colors needed no list of the demo's projects. The page keeps one list of given colors for the real tickets and one for the demo, and says which is in use.
- On the guided walk in the demo the panel says "Andrei approved this one." and "This ticket went live." of an invented ticket, in the words it has for real ones. The line below says that the ticket is made up.
- The browser test "in the flat view each stop has its box in sight, clear of the panel" (`e2e/walk.spec.ts`) sometimes fails on a phone, as before this change: once in the full run, and once in five when repeated. ZZF-248 repairs it.
- The live-site check was tried on a local copy of the page, and its test of the demo passed there. Its test of what another site may read needs the real address, and failed there as it has to.

### Commits

| Hash | Message |
|---|---|
| `c99360d` | CO-022: A demo that anyone can switch on: the change |

### Measurements

| | |
|---|---|
| Tests before → after | unit 409 → 415, browser 178 → 186 |
| Lines changed | +124 −76 (code), +225 −82 (tests), +61 −35 (docs) |
| Agent time | not measured |
| Deployed | not deployed |
