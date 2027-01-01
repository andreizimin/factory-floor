# CO-012: The browser tests stay under the 7-minute limit

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2026-12-31 |
| Completed | 2026-12-31 |
| Ticket | ZZF-221 |

## Request

"Bring the browser tests under the 7-minute limit. The browser tests stay clearly under 7 minutes on GitHub, also when GitHub is slow, over several runs. The page follows the rules under "Fast browser tests" in `AGENTS.md`. Start from the slowest tests, which each run on GitHub now names. No check is dropped and no time limit is raised to get there. Drawing itself stays tested on at least one device."

## Intent

Every change waits for the browser tests on GitHub, and the longer half of them comes close to the limit of 7 minutes: it took 301 to 381 seconds in the last runs, and the limit is 420. Nearly all of that time goes into painting the picture, which GitHub's machines do without a graphics chip. Rule 3 of "Fast browser tests" in `AGENTS.md` asks for painting only in tests about the picture. On the phone every test paints today, and the slowest test on the laptop paints although it only measures where things are. Afterwards a test paints only where its subject is the picture, and all tests check what they checked before.

One test also fails at random on GitHub, which costs a whole run each time. It is made reliable.

## Predicted Impact

### HLD

None.

### LLDs

None. How the browser tests save time is described in `AGENTS.md`, and the rules there stay as they are.

### Specs

None. The app does not change.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/floor.spec.ts` | Change | The same as before. A test paints only if it is tagged: `@painted` on both devices, `@painted-on-phone` on the phone alone. What is tagged is listed under Other. The test "a crate that comes ends the show of its place" (`SCENE-051`) waits until the page has taken in an answer, and no longer only until it has asked |
| `e2e/walk.spec.ts` | Change | The same as before, by the same tags |
| `e2e/saved-data.spec.ts` | Change | The same as before. It paints on neither device, because it looks only at what the browser has stored |

### Code

None.

### Other

- What is painted, and where:

| Test | Today | Afterwards |
|---|---|---|
| Every place and crate is in the picture, with its name | both | both |
| Losing 3D just before a frame is drawn raises no error | both | both |
| When 3D is lost the list stands in | both | phone |
| The thumbs up of an approval is in sight above the walk's panel | both | phone |
| A thumbs up is in sight above each of the two barriers | phone | phone |
| A person comes to a step that asks, and goes | phone | phone |
| A picked step puts on its show | phone | phone |
| The made-up day replaces the real runs | phone | phone |
| All others | phone | neither |

- `docs/change-orders/README.md`: this change order's row in the index, and the removal of the second, outdated row of CO-010, which says "Proposed" although that change is done.

## Cross-Segment Effects

None.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **An error that only painting brings out is no longer seen in most tests on the phone.** Without painting, the page still builds every object, moves the camera, lays out the names and counts frames; only the browser's own draw commands do nothing. Every kind of thing in the picture (places, crates, a person, a thumbs up, a show, the made-up day) is still painted in at least one test on the phone, and every test fails if the page raises an error. No test compares the picture itself, today or afterwards: that stays with the reviewers and with Andrei on the ticket's site.
- **Tests that wait for frames.** Frames come faster without painting, so a test could have relied on slow ones. All tests of the phone were run this way, see Verification.
- **The racy test.** It starts its clock when the page has asked for the runs, but the answer can arrive later, and then the page asks next at another moment than the test expects. It now gives a crate's ticket another name and waits until the list shows that name. With answers held back by 250 milliseconds the old form fails and the new one passes each time.
- **GitHub's machines are not always equally fast.** The same half took 301 seconds in one run and 348 in another. The aim is therefore not just under the limit but under 5 minutes for the longer half.
- **Going back.** The change touches only tests, so undoing it has no effect on the page.

## Verification

- In a trial copy, with the picture drawn without a graphics chip as on GitHub: all 49 tests of the phone pass in 1.2 minutes, and the slowest test of the laptop takes 4 seconds instead of 57.
- Typecheck, unit tests, the spec check, the build and both halves of the browser tests pass on GitHub. As many browser tests run as on `main`, none of them skipped that ran before.
- The line that begins with `factory-browser-tests` gives a time under 300 seconds in each run of this ticket: on its branch and after the merge. The Outcome holds the time on the branch, if it is known by then. If one is over 300 seconds, the slowest tests it names show what is left to do, and a new ticket takes that up.
- Nothing about the page can look different. On the ticket's site it opens and shows the floor as the live site does.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | None | None | |
| LLDs | None | None | |
| Specs | None | None | |
| Tests | 3 files | 3 files | |
| Code | None | None | |

### Surprises

- `main` had gained a browser test and a changed live test since this branch began, so it was merged before the build. The trial counts above are from before that; the ones below are from after.
- The first risk above says that every test fails if the page raises an error. The tests of saved data do not listen for errors, and did not before.

### Commits

One commit on this branch after the change order's and the merge of `main`.

### Measurements

| | |
|---|---|
| Tests before → after | unit 339 → 339, browser 130 → 130, of which 22 are skipped as before |
| Time | All browser tests in one run without a graphics chip, on a laptop with other work going on: 3.9 minutes. The time on GitHub is not known yet |
| Lines changed | tests +16 −16, docs: this change order and its row, one outdated row removed |
| Agent time | not measured |
| Deployed | on merge |
