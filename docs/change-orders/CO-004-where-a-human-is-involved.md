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

## Intent

A small figure of a person stands wherever the factory needs Andrei, and nothing else on the floor looks like a person. Where he always decides, the figure is always there; at any other step it comes only while a ticket waits for him. When he approves, a big thumbs up appears above the place, in one form if he reviewed the change and in another if he approved without looking.

## Predicted Impact

### HLD

- **Approach, The picture is the record:** the table gains two rows: a step at which a person decides (a figure of a person stands there) and an approval that was given (a thumbs up above the place). The rows for an approval that is asked for and for a run that needs Andrei say that the person is there with a raised hand. A question to Andrei, which the table leaves out today, gets a row too.
- **Approach, The picture is the record:** a sentence that where a person decides comes from the factory's description of itself, which it sends with the runs.
- **Relies on:** the factory's description names the approval of each step; the runs will say whether an approval was given after a review.

### LLDs

| Component | Section | Change |
|---|---|---|
| `feed` | What it accepts | The two optional parts, the factory's description and whether an approval was reviewed; a file without them, or with something else in their place, is still used, and the page then says nothing about them |
| `feed` | What it says | It also passes on the steps at which Andrei approves |
| `feed` | The made-up day | It has a description, and approvals of every kind |
| `feed` | Decisions & Alternatives; Relies on | Why an unusable description does not refuse the file; where the two parts are defined |
| `playback` | Places | Where a person always stands, and where one is needed for now |
| `playback` | The past of a run; Live; Replay | Which attempts hold an approval, and when the thumbs up is shown |
| `playback` | Relies on | The steps with an approval come from `feed` |
| `scene` | The line | The reviewers at Preview are robots |
| `scene` | People (new) | The figure, its raised hand, the mark at a place's name, and the thumbs up in its three forms |
| `scene` | The camera | What the thumbs up does when less motion is asked for |
| `scene` | Decisions & Alternatives; Relies on | A figure instead of a color or a symbol alone; what comes from `playback` |
| `board` | The page | "How it works" says at which places a person decides |
| `board` | Choosing a run | The words for an approval with and without a review |
| `board` | Relies on | Both come from `playback` and `feed` |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `FEED-015` | Add | The feed shall pass on, with the runs, the steps whose entry in the `steps` of the file's `factory` has an `approval` that is an object, leaving out steps the page does not know; if the file has no `factory`, or its `steps` is not a list of objects, then the feed shall pass on no such step and shall not refuse the file for it. |
| `FEED-016` | Add | The feed shall pass on for each step-in of kind `approval` that Andrei reviewed the change if its `reviewed` is true and that he did not if it is false; if it is missing or anything else, then the feed shall pass on that this is unknown and shall not refuse the file for it. |
| `FEED-032` | Revise | The made-up day shall contain, at least once each, a run at every place on the line, a gate that fails and then passes, a stopped run, a question to Andrei, a must-stop run, a title held back, two runs at the same place, a passed production deploy, an approval given after a review, one given without a review, one of which this is unknown, and a run ended with each outcome; and its files shall name `change-order` and `preview` as the steps with an approval (FEED-015). |
| `PLAY-008` | Add | For each step the feed names as having an approval (FEED-015), a person shall always be at one place: the intent barrier for `change-order`, the behavior barrier for `preview`, and the machine of the step for any other. |
| `PLAY-009` | Add | While a crate is at a place in the state `waiting`, `asking` or `stopped`, a person shall be needed at that place, whether or not PLAY-008 names it. |
| `PLAY-018` | Add | Playback shall count an attempt as approved when it passed and a step-in of kind `approval` of its step was shown during it, also one that PLAY-012 makes no stay for; the last such step-in shall say whether Andrei reviewed the change (FEED-016). |
| `PLAY-034` | Add | When a crate travels on from an approved attempt (PLAY-018), playback shall show a thumbs up for four seconds at the place PLAY-003 gives an approval in that step, marked as reviewed, not reviewed or unknown, also while the viewer's system asks for reduced motion. |
| `PLAY-035` | Add | While the floor is live, playback shall show no thumbs up for an attempt that had passed in the first file after the page opened or in the file a crate was put in place by (PLAY-024). |
| `PLAY-041` | Revise | The replay shall show the five runs that ended last, or all ended runs when there are fewer, one at a time from the one that ended first to the one that ended last, each through all its stays to the shelf or off the line, with a rocket for each attempt at `deploy-prod` that passed and a thumbs up for each approved attempt (PLAY-034); it shall then start again. |
| `SCENE-009` | Add | The scene shall show a figure of a person at each place where a person always is (PLAY-008) and at each place where one is needed (PLAY-009), and nothing else in the scene shall have the form of a person. |
| `SCENE-018` | Add | While a person is needed at a place (PLAY-009), the figure there shall have a hand raised, and otherwise its hands shall be down. |
| `SCENE-019` | Add | While playback shows a thumbs up (PLAY-034), the scene shall show a hand with its thumb up above that place, larger than a crate and turned to the viewer: with an open eye on it when Andrei reviewed the change, with a closed eye when he did not, and with neither when this is unknown. |
| `SCENE-023` | Add | The name of each place where a person always is (PLAY-008) shall carry a small sign of a person and have a background of its own. |
| `SCENE-036` | Revise | While the viewer's system asks for reduced motion, the camera shall change place without moving there, lamps shall glow without pulsing, a raised hand shall not wave, and a thumbs up shall appear and go without moving. |
| `BOARD-008` | Add | "How it works" shall say "A person decides here" at each place where a person always is (PLAY-008), and at no other. |
| `BOARD-027` | Add | In the panel, an approval shall have ended as "Reviewed and approved" when Andrei reviewed the change, as "Approved without looking" when he did not, and as "Approved" when this is unknown. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/feed/feed.test.ts` | Change | `FEED-015`, `FEED-016`: with, without and with unusable parts; `FEED-032` |
| `src/playback/playback.test.ts` | Change | `PLAY-008`, `PLAY-009`, `PLAY-018`, `PLAY-034`, `PLAY-035`, `PLAY-041`; also that an approval sent back or turned down gives no thumbs up |
| `src/scene/scene.test.ts` | Change | `SCENE-009`, `SCENE-018`, `SCENE-019`, `SCENE-036`: which places have a figure, when a hand is up, and which form the thumbs up has |
| `src/board/board.test.ts` | Change | `BOARD-008`, `BOARD-027` |
| `e2e/floor.spec.ts` | Change | `SCENE-009`, `SCENE-019`, `SCENE-023`, `BOARD-008` in the real page, on the laptop and the phone: the figures are at the two approvals with no run open, a figure comes to a step that asks, and the thumbs up is within the part of the picture the board leaves free. With them, that names still do not overlap and keep their contrast |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/format.ts` | Change | Reads the two optional parts |
| `src/feed/feed.ts` | Change | Passes on the steps with an approval |
| `src/feed/made-up-day.ts` | Change | A description, and approvals with, without and with unknown review |
| `src/playback/stays.ts` | Change | Marks approved attempts; the place of an approval |
| `src/playback/travel.ts` | Change | A thumbs up begins when the crate goes on, as the rocket does |
| `src/playback/playback.ts` | Change | The floor says where a person always is and which thumbs up are shown |
| `src/scene/look.ts` | Change | Where a figure stands, whether its hand is up, and how a thumbs up looks at a moment |
| `src/scene/people.ts` | Add | The figure and the thumbs up, from simple shapes |
| `src/scene/machines.ts` | Change | The three reviewers at Preview become robots |
| `src/scene/scene.ts` | Change | Draws both, and marks the names |
| `src/scene/view.ts` | Change | Lets the browser tests see the figures and thumbs up |
| `src/board/words.ts` | Change | The new words |
| `src/board/board.ts` | Change | The mark in "How it works" |
| `src/main.ts` | Change | The page's first, empty state has no step with an approval |
| `src/style.css` | Change | The look of the marked names and of the mark in "How it works" |
| `src/testing/runs.ts` | Change | Test runs can have reviewed approvals and a description |

### Other

- `docs/change-orders/README.md`: this change order's row.
- After this change order is approved, a comment on ZZF-122 with Andrei's answer (question 3 below) and the name this page reads, `reviewed`, on each approval in the runs it is sent.

## Cross-Segment Effects

- `feed` passes on two more things. Nothing that is accepted today is refused, and nothing refused is accepted.
- `playback` turns them into places and a thumbs up, so that `scene` and `board` cannot disagree.
- `scene` draws them. The barriers, the lamps, the question mark and the red glow stay.
- `board` puts them into words.
- The factory (`software-factory-andrei`) is another project and is not changed. Its CO-015 (ZZF-135) will send `factory`, and ZZF-122 is to record whether Andrei looked.

## Decisions Needed

1. **The factory's description file is not there yet. Build now, pause, or keep a temporary list on the floor?** Recommended: build now against the format drafted in the factory's CO-015. **Andrei, 2026-12-29: build now.**
2. **What counts as a human being involved?** Recommended: the two approvals always, and any other step while it waits for his answer or has stopped and needs him. **Andrei, 2026-12-29: the two approvals, plus any step while it is stuck.**
3. **The difference between "reviewed and approved" and "approved without looking".** Recommended: leave it out until ZZF-122 is built. **Andrei, 2026-12-29: "There are two types of thumbs up - when I say I reviewed it and I approve it and when I acknowledge I didn't review it, but still approve - both should be answer options".** So the floor gets both forms now. Offering both as answers when the factory asks for an approval is a change to the factory and is made with ZZF-122.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **What the live page shows right after the release.** A person with a raised hand wherever a ticket waits for Andrei, and a thumbs up when he approves. The two approvals have no lasting figure until the factory sends its description (ZZF-135), and every thumbs up is the plain one until the factory records whether he looked (ZZF-122). Both then appear without a further change here. "Busy day" on the ticket's site shows everything at once.
- **The drafted formats can still change.** Neither is approved in the factory. If ZZF-135 changes the part this page reads before this ticket is released, this change order is amended; if it changes later, the page shows no lasting figure until it is corrected, and nothing else breaks. For `reviewed` there is no draft; this change order proposes the name.
- **Nothing is claimed that the record does not say.** An approval of which it is unknown whether Andrei looked never appears as reviewed or as not reviewed.
- **Everyone can see "Approved without looking".** The page is public. The words appear in the panel of each such ticket once ZZF-122 records it.
- **An approval after which the step still did not pass** gives no thumbs up, because the public file cannot tell it from one that was sent back. This can happen when `main` moved after the approval.
- **A thumbs up nobody sees.** It lasts four seconds. If the page is opened later, the replay and the ticket's panel still show the approval.
- **A thumbs up behind the header.** The back row is near the top of the picture. A browser test checks that it stays in the free part on both screens when the camera is where it starts.
- **Smoothness on a phone.** There are at most ten figures, made of a few simple shapes. They add no lights.
- **Other open tickets.** ZZF-142 and ZZF-146 also change the floor and may touch the same files. Whichever is released second merges the first.

## Verification

- The new tests fail before the code and pass after it. Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- On the ticket's own site, on a laptop and a phone:
  - With "Busy day" on: a person stands at "Approve the plan" and "Approve the result" from the start, the hand goes up when a crate waits, a person comes to a step that asks or has stopped and goes again, and each approval brings a thumbs up. All three forms can be seen.
  - The reviewers at Preview look like robots.
  - "How it works" says "A person decides here" at two places, and a ticket's panel has the new words.
  - With "Busy day" off: the factory's real runs, without lasting figures as long as ZZF-135 is not released.
- The release to production follows the approval of the result. After ZZF-135 is released, a look at the live page: the two figures are there.

---

## Outcome

Written before the first deploy.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 3 edits | 3 edits | The record table, where the human steps come from, and what is relied on |
| LLDs | 4 designs | 4 designs | In the sections named above |
| Specs | +13 ~3 −0 | +13 ~3 −0 | Worded as in the table above |
| Tests | 5 files | 5 files | And the test helper listed under Code |
| Code | 16 files | 16 files | One of them new |

### Checks

- The new unit tests failed before the code was written. The new browser tests were first run with the code in place.
- Typecheck, all unit tests, the spec check, the build and all browser tests pass on this machine. One browser test, of the keyboard, is skipped on the phone, as before.
- Seen in screenshots of "Busy day" on a laptop and a phone: the figures, the robots, the marked names, and the thumbs up with an open eye, with a closed eye and without one.

### Surprises

- **How large the thumbs up is depends on the screen.** At one fixed size it was small on a laptop, with its eye behind a crate's name, and on the phone it reached under the header. It is now about a quarter as high as the picture and stops below the header.
- **While a thumbs up is there, it covers the figure below it** in part, and the names of places it would run into are hidden. The identifier of a crate can still cover its lower edge.
- **The sign made "Approve the plan" wider**, so that it lost its room to "Change order" on a laptop. "Change order" now stands a little further left, and where two places' names have an equal claim to the room, the one of a place with a person stays.
- **An approval can be given before its question was recorded as shown.** This has happened in two real runs. The attempt still gets its thumbs up, but the ticket's panel has no line for such an approval.
- **A thumbs up is easily missed by the one who gave it.** If the page was in a hidden tab for more than a minute while Andrei approved, he does not see it live. The replay and the panel show it.

### Commits

| Hash | Message |
|---|---|
| `9ec4eb0` | CO-004: Show where a human is involved |

This Outcome is in a commit of its own after it.

### Measurements

| | |
|---|---|
| Tests before → after | unit 163 → 196, browser 44 → 52 |
| Lines changed | +351 −46 (code), +308 −14 (tests), +71 −14 (docs, without this file and its row) |
| Size of the page's main script | 160 → 163 kB compressed |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
