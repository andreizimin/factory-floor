# CO-008: The time of the browser tests, and the rules that keep them fast

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-30 |
| Approved | 2026-12-30 |
| Completed | 2026-12-30 |
| Ticket | ZZF-217 |

## Request

"The software factory's contract has changed, and factory-floor no longer follows it, so no other ticket can start. What the conformance check found: AGENTS.md does not carry the contract's rules for fast browser tests; .github/workflows/ci.yml differs from the contract's workflow." The ticket also quotes two of the contract's requirements that a script cannot judge: CON-047, the test of saved data, and CON-048, an address and a name for every stage.

## Intent

This project follows the factory's contract again, so that other tickets can start. Each run on GitHub now says how long the browser tests took and warns, with the slowest tests, when they took more than 7 minutes. It also warns when there is no time to report, because GitHub ended the tests, no report was left or no test ran. Whoever builds a change here finds the rules for fast tests in `AGENTS.md`. The rule that names a ticket's site stands once in the workflow, for the deploy and the removal alike. The app itself does not change.

## Predicted Impact

### HLD

None.

### LLDs

None. The design points to the factory's contract for the workflow and does not repeat what is in it.

### Specs

None. The limit, the warning and the one rule for a site's name are the contract's (CON-049, CON-042 and CON-046 in the factory's repository).

### Tests

None. No test of this project reads the workflow; the factory's own tests cover its content.

### Code

| File | Action | What changes |
|---|---|---|
| `.github/workflows/ci.yml` | Change | The contract's workflow, unchanged, with this app's two addresses |

### Other

- `AGENTS.md`: the contract's section "Fast browser tests", unchanged, before "LID Tooling".
- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None.

## Decisions Needed

None.

## Must-Stop Areas

- deploy-settings
- aws-cost

## Risks and Edge Cases

- **The rules are written down before the app follows all of them.** `playwright.config.ts` already runs two tests at a time, but not the tests of one file side by side. Making them faster is left to a ticket of its own, so that this app is free for other tickets soon. That ticket does not exist yet; it is offered to the requester together with this change order. The rules hold for every change from now on.
- **A run can show a warning although nothing is broken.** GitHub's speed varies. This app's tests have been over the limit in some runs, so the warning can be expected from the first day. The warning never fails the job or stops a deploy.
- **A mistake in the rule for a site's name could leave a ticket's site up, or remove the wrong one.** The pattern is the same as before, only moved. A name it accepts always holds a number, so it can never be `production` or `dev`. The first removal by the new workflow is that of this ticket's own site.
- **CON-047 and CON-048** were met by an earlier change order and nothing here touches them: what the app saves, its addresses and its names stay as they are.
- **AWS cost.** Nothing is added. This ticket gets a temporary site, as every ticket does.
- **Going back.** Undoing this change brings the old workflow back, and then no other ticket can start here until this change is made again or the factory's contract goes back too.

## Verification

- The factory's conformance check, run on this branch's files, finds nothing.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline, and so does the live-site check on the ticket's site.
- The log of this ticket's run on GitHub holds the line that begins with `factory-browser-tests`, with a number of tests and a time. If the time is over 7 minutes, the page of the run shows the warning with the slowest tests.
- On the ticket's site the app looks and works as on the live site, apart from the ticket's name.
- After the merge the live site works as before, and the ticket's site no longer opens once its branch is deleted.

---

## Outcome

Written before the requester's check on the ticket's site.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | none | none | |
| LLDs | none | none | |
| Specs | +0 ~0 −0 | +0 ~0 −0 | |
| Tests | none | none | |
| Code | 1 file | 1 file | |

### Checks

- The new step that reports the time was run on this Mac on the report of a real browser test of this app, once within a limit and once over it.
- The factory's conformance check, run on this branch's files, finds nothing.

### Surprises

- The plan says that the tests of one file do not run side by side. In `e2e/floor.spec.ts` and `e2e/walk.spec.ts` they do, by a setting in the files themselves. The ticket for faster tests should look at drawing and at waiting for movement.
- The ticket's site differs from the live one in more than the ticket's name: it also has the "Busy day" button, as every site but the live one has.
- The first run of this change on GitHub was ended by the job's limit of 25 minutes. Installing the test browsers took 21 of them, where it takes less than one otherwise, so the browser tests could not finish. Nothing here changes that step.
- The unit test "stops at each place once, longer where there is more to see or to say" needs about 4 seconds of its limit of 5 on this Mac, and failed on time there while the Mac was busy. It passes when fewer tests run at once, and on GitHub.

### Commits

Two commits on this branch after the change order's: the change, and this record of the run that GitHub ended.

### Measurements

| | |
|---|---|
| Tests before → after | unit 325 → 325, browser unchanged |
| Lines changed | +59 −3 (workflow), +10 −0 (design and instructions) |
| Deployed | the ticket's own site on push; production on merge |
