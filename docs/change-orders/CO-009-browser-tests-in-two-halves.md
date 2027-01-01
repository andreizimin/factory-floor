# CO-009: The browser tests run in two halves, in Playwright's own image

| | |
|---|---|
| Type | Minor fix |
| Status | Proposed |
| Requested | 2026-12-31 |
| Approved | |
| Completed | |
| Ticket | ZZF-230 |

## Request

"The software factory's contract has changed, and factory-floor no longer follows it, so no other ticket can start. What the conformance check found: .github/workflows/ci.yml differs from the contract's workflow." The ticket also quotes two of the contract's requirements that a script cannot judge: CON-047, the test of saved data, and CON-048, an address and a name for every stage.

## Intent

This project follows the factory's contract again, so that other tickets can start. On GitHub the browser tests now run in two halves at the same time, each in an image that already holds the browsers. A change waits less for them, and no longer depends on a package server that once took 21 minutes here. The app itself does not change.

## Predicted Impact

### HLD

None.

### LLDs

None. The design points to the factory's contract for the workflow and does not repeat what is in it.

### Specs

None. The halves, the image and what its jobs may do are the contract's (CON-041, CON-049, CON-051 and CON-052 in the factory's repository).

### Tests

None. No test of this project reads the workflow; the factory's own tests cover its content.

### Code

| File | Action | What changes |
|---|---|---|
| `.github/workflows/ci.yml` | Change | The contract's workflow, unchanged, with this app's two addresses |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None.

## Decisions Needed

None.

## Must-Stop Areas

- deploy-settings
- aws-cost

## Risks and Edge Cases

- **A test fails in the image that passes on GitHub's plain machine.** The factory tried the image with two other apps, not with this one, whose picture is drawn without a graphics chip there. If a test fails for this reason, it shows on this ticket's branch, before anything is live. This change order declares no test, so a test that has to change brings it back for a new approval.
- **The halves are uneven in time.** Playwright divides this app's 128 browser tests into 64 and 64, but counts tests and not how long they take. The limit of 7 minutes holds for the longer half, and a run over it shows a warning and nothing else.
- **No image for the version of Playwright.** There is one for 1.66.1, which this project uses. A later version without one fails the run before its browser tests begin, and nothing is deployed.
- **A half fails.** The other runs to its end, and the job `test`, which the deploy waits for, fails too.
- **The browser tests run in somebody else's image.** It is Microsoft's, as Playwright itself is. The jobs that use it can only read the repository, which is public, and cannot sign in to AWS.
- **CON-047 and CON-048** were met by an earlier change order and nothing here touches them: what the app saves, its addresses and its names stay as they are. The rule that names a ticket's site is word for word the same.
- **AWS cost.** Nothing is added. This ticket gets a temporary site, as every ticket does.
- **Going back.** Undoing this change brings the old workflow back, and then no other ticket can start here until this change is made again or the factory's contract goes back too.

## Verification

- The factory's conformance check, run on this branch's files, finds nothing.
- Typecheck, unit tests, the spec check, the build and both halves of the browser tests pass in the pipeline, and so does the live-site check on the ticket's site.
- The reports of the two halves together hold as many tests as `npx playwright test --list` counts.
- The log of the job `test` holds the line that begins with `factory-browser-tests`, with a number of tests and a time. The Outcome sets the time of the whole run beside that of the last change, 12:49 on its branch.
- On the ticket's site the app looks and works as on the live site, apart from the ticket's name and the "Busy day" button, which every site but the live one has.
- After the merge the live site works as before, and the ticket's site no longer opens once its branch is deleted.

---

## Outcome

Filled in after the change is complete. This section is the record of how intent turned into code.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | n changes | n changes | |
| LLDs | n sections | n sections | |
| Specs | +a ~r −d | +a ~r −d | |
| Tests | n files | n files | |
| Code | n files | n files | |

### Surprises

Anything the prediction missed or got wrong, and why: a hidden dependency, a spec that turned out ambiguous, a test that exposed a wrong assumption.

### Commits

| Hash | Message |
|---|---|
| `abc1234` | ... |

### Measurements

| | |
|---|---|
| Tests before → after | unit n → n, browser n → n |
| Lines changed | +n −n (code), +n −n (tests), +n −n (docs) |
| Agent time | approximate active time |
| Deployed | YYYY-MM-DD, or not deployed |
