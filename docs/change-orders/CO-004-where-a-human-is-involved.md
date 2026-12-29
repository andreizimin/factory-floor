# CO-004: Make it obvious where a human is involved

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-29 |
| Completed | 2026-12-29 |
| Ticket | ZZF-148 |

## Request

"Every time there is human judgment involved, it should be much more obvious on the floor that a human is involved. Those steps should be clearly different from every other step, which is clearly robotic."

- "Steps that need a human look different from the robotic ones at a glance, even when nothing is running"
- "When I approve something, a big thumbs up appears in the sky above that step, or something like it"
- "While a ticket is waiting on me, that is visible on the floor too"
- "Which steps involve a human comes from the factory's own description file (ZZF-135), not from a list kept on the floor"

"Idea for when this is worked on: show the difference between "I reviewed it and approved" and "I approved without looking" (ZZF-122)."

Andrei, 2026-12-29, when the first build of this change was done: "fix the minor findings too". These are the findings of the review team on this change order. After the second build: "fix that wording contradiction too". After the third: "fix the lost connection gap too".

## Intent

A small figure of a person stands wherever the factory needs Andrei, and nothing else on the floor looks like a person. Where he always decides, the figure is always there; at any other step it comes only while a ticket waits for him. When he approves, a big thumbs up appears above the place, in one form if he reviewed the change and in another if he approved without looking. The list, the ticket's panel and a screen reader say the same in words. He also sees the thumbs up for what he approved while the page was out of sight or had lost the factory.

## Predicted Impact

### HLD

- **Approach, The picture is the record:** the table gains two rows: a step at which a person decides (a figure of a person stands there) and an approval that was given (a thumbs up above the place). The rows for an approval that is asked for and for a run that needs Andrei say that the person is there with a raised hand. A question to Andrei, which the table leaves out today, gets a row too.
- **Approach, The picture is the record:** a sentence that where a person decides comes from the factory's description of itself, which it sends with the runs.
- **Approach, The picture is the record:** the row of an approval that was given says that the list and the panel say it too.
- **Relies on:** the factory's description names the approval of each step; the runs will say whether an approval was given after a review.

### LLDs

| Component | Section | Change |
|---|---|---|
| `feed` | What it accepts | The two optional parts, the factory's description and whether an approval was reviewed; a file without them, or with something else in their place, is still used, and the page then says nothing about them |
| `feed` | What it says | It also passes on the steps at which Andrei approves |
| `feed` | The made-up day | It has a description, and approvals of every kind |
| `feed` | Decisions & Alternatives; Relies on | Why an unusable description does not refuse the file; where the two parts are defined |
| `playback` | Places | Where a person always stands, and where one is needed for now |
| `playback` | The past of a run; Live; Replay | Which attempts hold an approval, and when the thumbs up is shown, also after the page was out of sight; on which clock it runs in a replay |
| `playback` | Live; Replay | The floor stays live until every crate has reached its end and the thumbs up are gone, also when the page had lost the factory; the thumbs up for a run the page never saw open |
| `playback` | Decisions & Alternatives | Why a missed thumbs up is shown when the page comes back and a missed rocket is not |
| `playback` | Relies on | The steps with an approval come from `feed` |
| `scene` | The line | The reviewers at Preview are robots |
| `scene` | People (new) | The figure, its raised and waving hand, the mark at a place's name, and the thumbs up in its three forms: how large it is, also where there is little room, what gives way to it, and that an open panel on a wide screen or a camera elsewhere can hide it |
| `scene` | The camera | What the thumbs up does when less motion is asked for |
| `scene` | Decisions & Alternatives; Relies on | A figure instead of a color or a symbol alone; what comes from `playback`; that the free part of the picture ends at the header, the footer and, on a tall screen, an open panel of `board` |
| `board` | The page | How much of the picture its header, its footer and, on a tall screen, an open panel cover |
| `board` | The page | "How it works" says at which places a person decides; its sentences for the two barriers no longer say that Andrei has read the plan or tried the change, only that it waits for him |
| `board` | The list of tickets; For everyone | An approval in the entry of its run, and to screen readers |
| `board` | Choosing a run | The words for an approval with and without a review, and the line of one that was never waited for; "Did not go on" in place of "Sent back", which was also said of an approval Andrei gave; the sentence for a must-stop change says that Andrei is asked to review it in full, no longer that he does |
| `board` | Relies on | Both come from `playback` and `feed` |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `FEED-015` | Add | The feed shall pass on, with the runs, the step that each entry in the `steps` of the file's `factory` names with its `id`, if the entry's `approval` is an object and not a list, leaving out steps the page does not know; if the file has no `factory`, or its `steps` is not a list or holds anything that is not an object, then the feed shall pass on no such step and shall not refuse the file for it. |
| `FEED-016` | Add | The feed shall pass on for each step-in of kind `approval` that Andrei reviewed the change if its `reviewed` is true and that he did not if it is false; if it is missing or anything else, then the feed shall pass on that this is unknown and shall not refuse the file for it. |
| `FEED-032` | Revise | The made-up day shall contain, at least once each, a run at every place on the line, a gate that fails and then passes, a stopped run, a question to Andrei, a must-stop run, a title held back, two runs at the same place, a passed production deploy, an approval given after a review, one given without a review, one of which this is unknown, and a run ended with each outcome; and its files shall name `change-order` and `preview` as the steps with an approval (FEED-015). |
| `PLAY-008` | Add | For each step the feed names as having an approval (FEED-015), a person shall always be at one place: the intent barrier for `change-order`, the behavior barrier for `preview`, and the machine of the step for any other. |
| `PLAY-009` | Add | While a crate is at a place in the state `waiting`, `asking` or `stopped`, a person shall be needed at that place, whether or not PLAY-008 names it. |
| `PLAY-018` | Add | Playback shall count an attempt as approved when it passed and a step-in of kind `approval` of its step was shown during it, also one that PLAY-012 makes no stay for; the last such step-in shall say whether Andrei reviewed the change (FEED-016). |
| `PLAY-034` | Add | When a crate travels on from an approved attempt (PLAY-018), playback shall show a thumbs up for four seconds, in a replay by the replay's own time, at the place a crate has while it waits for an approval in that step (PLAY-003, PLAY-007), marked as reviewed, not reviewed or unknown, also while the viewer's system asks for reduced motion; a later thumbs up at the same place shall take the place of an earlier one. |
| `PLAY-035` | Add | While the floor is live, playback shall show no thumbs up for an attempt that had passed in the first file after the page opened. |
| `PLAY-036` | Add | When a file puts the crates in place (PLAY-024) and the viewer has not chosen the replay, playback shall at that moment show the thumbs up of PLAY-034 for each attempt that is approved in that file and had not passed in the file before, also of a run that has ended, also of a run that was not in the file before if the attempt ended after that file was sent, and also when the floor replayed before the page was hidden; where several such attempts, of one run or of several, were approved at one place, it shall show only that of the attempt that ended last. |
| `PLAY-037` | Add | When a file, other than the first after the page opened and one that puts the crates in place (PLAY-024), has a run that was not in the file before and ended 60 seconds ago or longer, and the viewer has not chosen the replay, playback shall at that moment show the thumbs up of PLAY-034 for each approved attempt of that run that ended after the file before was sent, though its crate does not travel (PLAY-025); where several such attempts, of one run or of several, were approved at one place, it shall show only that of the attempt that ended last. |
| `PLAY-040` | Revise | While no run is open and, by the viewer's clock, no run has ended less than 60 seconds ago, no crate still travels to its end (PLAY-021, PLAY-025) and no thumbs up of the live floor stands (PLAY-034, PLAY-036, PLAY-037), the floor shall replay, from the start of the loop when it was live before, unless the viewer has chosen live. |
| `PLAY-041` | Revise | The replay shall show the five runs that ended last, or all ended runs when there are fewer, one at a time from the one that ended first to the one that ended last, each through all its stays to the shelf or off the line, with a rocket for each attempt at `deploy-prod` that passed and a thumbs up for each approved attempt (PLAY-034); it shall then start again. |
| `SCENE-009` | Add | The scene shall show the same figure of a person at each place where a person always is (PLAY-008) and at each place where one is needed (PLAY-009), and at no other place; each reviewer at `preview` shall be a box on wheels with an antenna and a lit visor. |
| `SCENE-018` | Add | While a person is needed at a place (PLAY-009), the figure there shall have a hand raised and, unless SCENE-036 applies, wave it, also while the floor is not known to be current (PLAY-032); otherwise its hands shall be down. |
| `SCENE-019` | Add | While playback shows a thumbs up (PLAY-034), the scene shall, except where SCENE-026 applies, show a hand with its thumb up above that place, turned to the viewer: with an open eye on it when Andrei reviewed the change, with a closed eye when he did not, and with neither when this is unknown. |
| `SCENE-025` | Add | While the belt before the place of a thumbs up (SCENE-019) is inside the part of the picture that the board leaves free, the thumbs up shall be wholly inside that part, wherever the camera is: between the board's header and its footer, between the sides of the screen, and, on a screen at least as high as it is wide, above the panel of a chosen run and above "How it works" while they are open. And, from half a second after it appears until half a second before its four seconds are over (PLAY-034), it shall be at least twice as high as a crate, or as large as fits in that part where that is less. |
| `SCENE-026` | Add | Where the part of the picture that the board leaves free (SCENE-025) is less than 60 CSS pixels high, the scene shall show no thumbs up, wherever the camera is. |
| `SCENE-023` | Add | The name of each place where a person always is (PLAY-008) shall carry a small sign of a person and have the blue of the figure's jacket as its background, which no other name has. |
| `SCENE-024` | Add | While a thumbs up is shown (SCENE-019), the scene shall leave out, whatever SCENE-022 says, the name of each place that would stand in front of it and the identifier of each crate that would stand in front of the middle of the hand, where the eye is. |
| `SCENE-036` | Revise | While the viewer's system asks for reduced motion, the camera shall change place without moving there, lamps shall glow without pulsing, a raised hand shall not wave, and a thumbs up shall appear and go without moving. |
| `BOARD-008` | Add | "How it works" shall say "A person decides here" at each place where a person always is (PLAY-008), and at no other. |
| `BOARD-012` | Revise | Each entry of the list shall show the project's color, the ticket's identifier, the title, and, unless BOARD-016 applies, where the run is in the words of the design's table for the place and state the scene shows at that moment. |
| `BOARD-016` | Add | While playback shows a thumbs up for an approval of a run (PLAY-034) and the run's crate is not in the state `waiting`, `asking` or `stopped`, the run's entry in the list shall say how the approval ended (BOARD-027) in place of where the run is; of two approvals of the run, it shall say that of the one given last. |
| `BOARD-027` | Add | Where the board says how an approval ended, it shall say "Reviewed and approved" when Andrei reviewed the change, "Approved without looking" when he did not, and "Approved" when this is unknown; but of an approval with which an attempt ended that did not pass, it shall say "Turned down" when the run ended there with the outcome `rejected`, and otherwise "Did not go on". |
| `BOARD-028` | Add | When the last approval in an approved attempt (PLAY-018) was never waited for (PLAY-012), the panel shall have a line for it after the attempt's last stay, with its place, how it ended (BOARD-027) and no length. |
| `BOARD-041` | Revise | While the floor is live, when a crate arrives at its run's present place or state, the page shall announce it once to screen readers in the words of the design's table for that place and state, also while BOARD-016 applies, and shall announce nothing for stays it only travels through. |
| `BOARD-046` | Add | While the floor is live, when playback begins to show a thumbs up (PLAY-034), the page shall announce once to screen readers the ticket's identifier, the name of the place and how the approval ended (BOARD-027), before any arrival (BOARD-041) announced at the same moment. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/feed/feed.test.ts` | Change | `FEED-015`, `FEED-016`: with, without and with unusable parts; `FEED-032` |
| `src/playback/playback.test.ts` | Change | `PLAY-008`, `PLAY-009`, `PLAY-018`, `PLAY-034`, `PLAY-035`, `PLAY-036`, `PLAY-037`, `PLAY-040`, `PLAY-041`; also that an approval sent back or turned down gives no thumbs up, and which thumbs up are shown when the page comes back into sight, with the run still open, ended long before, and after a replay, and when a page that stayed in sight finds the factory again after the run has shipped, whether or not it had seen the run before; that the replay waits for a crate that entered 55 seconds after its run ended; and that a run that is new to the file and ended 60 seconds ago or longer brings no thumbs up for what was approved before the file before was sent, as when the made-up day starts over |
| `src/scene/scene.test.ts` | Change | `SCENE-009`, `SCENE-018`, `SCENE-019`, `SCENE-025`, `SCENE-026`, `SCENE-036`: which places have a figure, when a hand is up, which form the thumbs up has, and that each reviewer at Preview is made of the parts of a robot |
| `src/board/board.test.ts` | Change | `BOARD-008`, `BOARD-012`, `BOARD-016`, `BOARD-027`, `BOARD-028`, `BOARD-041`, `BOARD-046`; also "Did not go on" and "Turned down" for reviewed and unreviewed approvals |
| `e2e/floor.spec.ts` | Change | `SCENE-009`, `SCENE-019`, `SCENE-023`, `SCENE-024`, `SCENE-025`, `SCENE-026`, `BOARD-008` in the real page, on the laptop and the phone: the figures are at the two approvals with no run open, a figure comes to a step that asks, and the thumbs up is within the part of the picture the board leaves free. With them, the phone with a ticket's panel open and with "How it works" open, where it is above the panel, a phone held sideways, where the thumbs up is inside the free part or left out, and that names still do not overlap and keep their contrast |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/format.ts` | Change | Reads the two optional parts |
| `src/feed/feed.ts` | Change | Passes on the steps with an approval |
| `src/feed/made-up-day.ts` | Change | A description, and approvals with, without and with unknown review |
| `src/playback/stays.ts` | Change | Marks approved attempts, and approvals that were never waited for; the place of an approval |
| `src/playback/travel.ts` | Change | A thumbs up begins when the crate goes on, as the rocket does |
| `src/playback/playback.ts` | Change | The floor says where a person always is, and which thumbs up are shown and for which run; the thumbs up after the page was out of sight or had lost the factory; when the replay may begin |
| `src/scene/look.ts` | Change | Where a figure stands, whether its hand is up, and how a thumbs up looks at a moment |
| `src/scene/people.ts` | Add | The figure and the thumbs up, from simple shapes |
| `src/scene/machines.ts` | Change | The three reviewers at Preview become robots |
| `src/scene/scene.ts` | Change | Draws both, sizes the thumbs up for the screen, marks the names and leaves out those in front of a thumbs up |
| `src/scene/view.ts` | Change | Lets the browser tests see the figures and thumbs up |
| `src/board/words.ts` | Change | The new words, in the list and the panel; the sentences for the two barriers |
| `src/board/board.ts` | Change | The mark in "How it works", the words in the list, what screen readers are told, and the sentence for a must-stop change |
| `src/main.ts` | Change | The page's first, empty state has no step with an approval; tells the scene how much an open panel covers, "How it works" included |
| `src/style.css` | Change | The look of the marked names and of the mark in "How it works" |
| `src/testing/runs.ts` | Change | Test runs can have reviewed approvals and a description |

### Other

- `docs/change-orders/README.md`: this change order's row.
- After this change order is approved, a comment on ZZF-122 with Andrei's answer (question 3 below) and the name this page reads, `reviewed`, on each approval in the runs it is sent. Also that, once it is sent, "Approved without looking" is public.
- A comment on ZZF-142, whose new panel for a step would not show "A person decides here": whichever of the two is released second adds it there. Another there, that both change orders say which part of the picture the board leaves free (SCENE-025 here, its SCENE-038 and SCENE-030): whichever is released second makes one definition of it that both use.

## Cross-Segment Effects

- `feed` passes on two more things. Nothing that is accepted today is refused, and nothing refused is accepted.
- `playback` turns them into places and a thumbs up, so that `scene` and `board` cannot disagree.
- `scene` draws them. The barriers, the lamps, the question mark and the red glow stay. It relies on `board` for the part of the picture that is left free, now also above an open panel, so a change to the panels can move a thumbs up.
- `board` puts them into words, for which `playback` says of which run a thumbs up is.
- The factory (`software-factory-andrei`) is another project and is not changed. Its CO-015 (ZZF-135) will send `factory`, and ZZF-122 is to record whether Andrei looked.

## Decisions Needed

1. **The factory's description file is not there yet. Build now, pause, or keep a temporary list on the floor?** Recommended: build now against the format drafted in the factory's CO-015. **Andrei, 2026-12-29: build now.**
2. **What counts as a human being involved?** Recommended: the two approvals always, and any other step while it waits for his answer or has stopped and needs him. **Andrei, 2026-12-29: the two approvals, plus any step while it is stuck.**
3. **The difference between "reviewed and approved" and "approved without looking".** Recommended: leave it out until ZZF-122 is built. **Andrei, 2026-12-29: "There are two types of thumbs up - when I say I reviewed it and I approve it and when I acknowledge I didn't review it, but still approve - both should be answer options".** So the floor gets both forms now. Offering both as answers when the factory asks for an approval is a change to the factory and is made with ZZF-122.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **What the live page shows right after the release.** A person with a raised hand wherever a ticket waits for Andrei, and a thumbs up when he approves. The two approvals have no lasting figure until the factory sends its description (ZZF-135), and every thumbs up is the plain one until the factory records whether he looked (ZZF-122). Both then appear without a further change here. "Busy day" on the ticket's site shows everything at once.
- **The formats can still change.** The factory's CO-015 (ZZF-135) is approved and being built, and its `steps` have the `id` and `approval` this page reads. If that changes before this ticket is released, this change order is amended; if it changes later, the page shows no lasting figure until it is corrected, and nothing else breaks. For `reviewed` there is no draft; this change order proposes the name.
- **Nothing is claimed that the record does not say.** An approval of which it is unknown whether Andrei looked never appears as reviewed or as not reviewed.
- **Everyone can see "Approved without looking".** The page is public. Once ZZF-122 records it, the words appear in the panel of each such ticket, must-stop changes included, for a moment in its entry in the list, and screen readers say them. What visitors have seen cannot be taken back. Until then nothing of it is shown.
- **An approval after which the step still did not pass** gives no thumbs up, because the public file cannot tell it from one that was sent back. This can happen when `main` moved after the approval. The panel says "Did not go on" of both, which is true of each.
- **A thumbs up nobody sees.** It lasts four seconds. Andrei approves outside this page, so he often comes back to it later: if it was open in a hidden tab, the thumbs up is shown when he comes back, also when the run has shipped meanwhile: the replay then begins after it. The same holds for a page that stayed in sight but had lost the factory, for example while the computer slept: the crate first travels to its end, with the thumbs up on the way. Of a run that began and ended in that time, only the thumbs up appear, both at once, and no crate moves. If he had chosen the replay before, that goes on and shows no missed one. If the page is only opened afterwards, there is none, but the replay and the ticket's panel show the approval.
- **The replay begins a little later.** After news of a run that ended while the page had lost the factory, the replay waits until the crate is on the shelf, ten seconds or so.
- **Several approvals while the page was out of sight.** Each of the two barriers shows only its last one. The panels have them all. A ticket that already waits for Andrei again says so in the list, not how the earlier approval ended.
- **No room for a thumbs up.** On a phone held sideways the ticket's site leaves only 10 to 20 pixels of picture with "Busy day" on, so no thumbs up is shown there, only the words. The live page has no such notice and leaves about 120.
- **A thumbs up elsewhere.** On a phone the camera shows only a part of the line, and on a wide screen an open panel can lie over the right of the picture. Then the list and a screen reader still say it.
- **A thumbs up behind the header.** The back row is near the top of the picture. A browser test checks that it stays in the free part on both screens when the camera is where it starts.
- **Smoothness on a phone.** There are at most ten figures, made of a few simple shapes. They add no lights.
- **Other open tickets.** ZZF-142 (CO-005) and ZZF-146 also change the floor and may touch the same files. Whichever is released second merges the first.

## Verification

- The new tests fail before the code and pass after it. Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site, on a laptop and a phone:
  - With "Busy day" on: a person stands at "Approve the plan" and "Approve the result" from the start, the hand goes up when a crate waits, a person comes to a step that asks or has stopped and goes again, and each approval brings a thumbs up. All three forms can be seen.
  - The reviewers at Preview look like robots.
  - While a thumbs up stands, the ticket's entry in the list says how it was approved.
  - "How it works" says "A person decides here" at two places, and a ticket's panel has the new words.
  - With "Busy day" off: the factory's real runs, without lasting figures as long as ZZF-135 is not released.
- The release to production follows the approval of the result. After ZZF-135 is released, a look at the live page: the two figures are there.

---

## Outcome

Written before the ticket's site had this version.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 4 edits | 4 edits | The record table, where the human steps come from, and what is relied on |
| LLDs | 4 designs | 4 designs | In the sections named above |
| Specs | +21 ~6 −0 | +21 ~6 −0 | Worded as in the table above |
| Tests | 5 files | 5 files | And the test helper listed under Code |
| Code | 16 files | 16 files | One of them new |

### Checks

- The new unit tests failed before the code was written, in all four rounds. The browser tests for an open panel were first run on the page without the new code: with "How it works" open they failed, and with a ticket's panel open they passed already. The other new browser tests were first run with the code in place.
- Typecheck, all unit tests, the spec check, the build and all browser tests pass on this machine. One browser test, of the keyboard, is skipped on the phone, as before. The six for an open panel set their own screen sizes and run once, not also for the laptop.
- Seen in screenshots of "Busy day" on a laptop and a phone: the figures, the robots, the marked names, the words in the list, and the thumbs up with an open eye, with a closed eye and without one.

### What the last review of the plan left open

- Settled in the build: a replay that follows a missed thumbs up begins at its start; in a replay, a run whose turn is over says how it ended, not how it was approved; the scene's design names the header and the footer it depends on; an approval in a run that was given up before its step passed says "Did not go on"; a thumbs up where there is little room is exactly as high as the room.
- Left as it is: a thumbs up is lost if the page is hidden for more than a minute within the few seconds in which a crate is still catching up with an approval. While a crate travels back, the list says "Sent back to" and the step, also after an approval, because that is what the crate does.
- On a tall screen the picture now moves up when "How it works" opens, as it does for a ticket's panel, because both count as covered.
- That "Approved without looking" becomes public with ZZF-122 is noted on that ticket, with the request to ask Andrei first.

### Surprises

- **The change was built in four rounds.** Andrei asked for the minor findings of the reviews to be fixed, then for a contradiction in the wording, and then for what a page misses while it has lost the factory. Each needed this change order to be amended and approved again.
- **How large the thumbs up is depends on the screen.** At one fixed size it was small on a laptop, with its eye behind a crate's name, and on the phone it reached under the header.
- **"How it works" leaves little room on a phone.** With the browser's bars in view 46 pixels are free on an iPhone 14, so no thumbs up is shown there, only the words (SCENE-026). Without the bars there is room.
- **On an upright tablet "How it works" stood at the top.** It now stands on the footer, like a ticket's panel.
- **A browser test passed here and failed in the pipeline.** GitHub's machine has no graphics chip and needs three to five seconds for one picture on the laptop's screen, so a thumbs up could fall between two pictures. The tests of the thumbs up now stop the page's clock and move it on by a second at a time. The figures are not the cause: without a graphics chip a picture took 118 milliseconds here, and 109 before this change.
- **While a thumbs up is there, it covers the figure below it** in part.
- **The sign made "Approve the plan" wider**, so that it lost its room to "Change order" on a laptop. "Change order" now stands a little further left, and where two places' names have an equal claim to the room, the one of a place with a person stays.

### Commits

| Hash | Message |
|---|---|
| `9ec4eb0` | CO-004: Show where a human is involved |
| `b0236b3` | CO-004: Say approvals in words and show the ones that were missed |
| `aee6007` | CO-004: Say "Did not go on" of an approval after which the step did not pass |
| `db6366d` | CO-004: Show the approvals a page missed while it had lost the factory |
| `70954f0` | CO-004: Check a thumbs up in one look, for machines that draw slowly |
| `84c0e7e` | CO-004: Test a thumbs up by the page's own clock |

This Outcome is in a commit of its own after them.

### Measurements

| | |
|---|---|
| Tests before → after | unit 163 → 213, browser 44 → 68 |
| Lines changed | +458 −63 (code), +633 −16 (tests), +103 −23 (docs, without this file and its row) |
| Size of the page's main script | 160 → 163 kB compressed |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
