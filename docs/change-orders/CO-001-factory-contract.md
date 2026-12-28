# CO-001: Follow the software factory's contract

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-27 |
| Approved | 2026-12-28 |
| Completed | 2026-12-28 |
| Ticket | ZZF-110 |

## Request

"Start onboarding factory-floor."

## Intent

The software factory can carry changes for this project only if its repository looks like every other web app it knows: the same change order process, template, instructions, code owner and CI workflow. This change adds those files. It is also the first time the page is deployed, so it makes three checks fit for that: the live-site check on dev must not need a production address that does not exist yet, the spec check must accept change orders, and the browser tests must allow for GitHub's machine, which has no graphics chip and draws about one frame a second. Those tests also showed a bug, which is repaired here: when the browser loses 3D just before a frame is drawn, the page raises an error, although `SCENE-043` asks that the board goes on working and the design says that nothing is drawn any more. What the page shows stays the same.

## Predicted Impact

### HLD

None. It already says that the project follows the factory's contract for web apps.

### LLDs

| Component | Section | Change |
|---|---|---|
| `hosting` | The live-site check | The check of the run data belongs to production deploys only |
| `hosting` | Decisions & Alternatives | A row on why a dev deploy does not check the run data, and what that costs |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `HOST-042` | Revise | On the `production` stage, `test:live` shall fail if `/data/runs.json` at the production address answers with anything other than a file the feed accepts (FEED-010, FEED-011) or status 404. |

It stays marked as not implemented, like `HOST-011` to `HOST-015`, `HOST-017` and `HOST-022`: they can be confirmed only once production exists. Marking them is a later change. `SCENE-043` stays as it is; the code did not fully keep to it.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/live.spec.ts` | Change | `HOST-042`: the test of the run data runs only when `LIVE_STAGE` is `production` |
| `e2e/floor.spec.ts` | Change | `SCENE-043`: a new test loses 3D just before a frame is drawn, and expects the list and no error. It fails without the repair |

### Code

| File | Action | What changes |
|---|---|---|
| `.github/workflows/ci.yml` | Add | The contract's workflow for web apps with this project's two addresses filled in. Every push is tested; then a branch deploys to dev and `main` deploys to production, each followed by the live-site check |
| `playwright.config.ts` | Change | Where there is no graphics chip, a test waits up to 30 seconds instead of 5 for something to appear, and may take 180 seconds instead of 120. With a graphics chip the limits stay |
| `src/scene/scene.ts` | Change | Before each frame the scene asks whether 3D is lost; if so, it reports it and draws nothing |
| `scripts/check-specs.mjs` | Change | Leaves out the change orders, that is the files named `CO-NNN-*.md`, when it checks that every spec named in a document exists. A change order names specs before they are written and after they are deleted |

### Other

- `AGENTS.md`: gains the contract's Change Orders section, unchanged. Two passages of the LID section that contradict it go: "inspected at each phase", and the rule that each phase's output is inspected before the next begins. That ambiguous spec readings go back to the user stays. The navigation table gains a row for change orders, and the line on the coherence check says that it leaves them out.
- `.github/CODEOWNERS`: new; the requester owns every path.
- `docs/change-orders/TEMPLATE.md`: new; the contract's change order template, unchanged.
- `docs/change-orders/README.md`: new; how a change flows, and the index of change orders.

## Cross-Segment Effects

None. The repair stays inside `scene`, which reports the loss to the board as before.

## Decisions Needed

1. **Should a dev deploy stop checking the run data?** As written, the check after every deploy, dev included, asks the production address for the run data. That address appears only with the first production deploy, which comes after dev has passed, so the first dev deploy could never pass.
   - **Check it on production only (recommended).** Dev's check covers the page itself. A fault in the production data would then no longer block a change on dev. In return, a dev deploy no longer notices such a fault, nor a change to the page that wrongly refuses the factory's real file. Both are noticed only by a production deploy, when they are live.
   - **Keep it on dev, and accept an address that does not exist.** Dev would keep noticing a file the page cannot read, but an address that has stopped working would pass unnoticed.

   **Answer (2026-12-27):** check it on production only.

## Must-Stop Areas

- authentication
- deploy-settings
- aws-cost

## Risks and Edge Cases

- **Merging this creates production.** The files for it are already on `main`, but nothing has deployed them. The push of this branch creates the dev site on AWS; the merge creates the public site at https://andrei-factory.andreizimin.com, the bucket for the run data, and the role that lets the factory write one file into it. That is why authentication is named, although `deploy/hosting.ts` does not change.
- **Every push to a branch deploys with full rights on AWS.** The workflow signs in with a role that has administrator rights to the whole AWS account, which other apps share, and it does so before anyone has approved the pushed code. The fleet's other apps work the same way. Only accounts with write access to the repository can push.
- **The first deploy tests the AWS setup for real.** The sign-in from GitHub, the certificates and the addresses have never been used. If dev fails, nothing is merged. If production fails, there is no earlier version to return to; no visitor has the address yet, and a revert would not remove what was created on AWS.
- **A new address can take minutes to be found.** The live-site check could run before that and fail although the deploy worked. The deploy is then checked again before anything is changed.
- **Neither page shows runs at first.** Until the merge, dev has no address to ask and says "Cannot reach the factory."; that is expected. After the merge, both pages have no data to show until the factory sends it, which is a change to the factory. "Busy day" on dev shows crates throughout.
- **The browser tests could still be too slow on GitHub's machine.** In their first run there, 8 of 34 failed twice and 4 passed only when repeated, nearly all because the list appeared just after the 5-second limit. With the longer limits and the repair, all 17 laptop tests that then existed passed on macOS without a graphics chip while four browsers drew at once; only GitHub's own run can confirm it. If tests fail there again, nothing is deployed.
- **Longer limits could hide a page that has become slow.** They apply only without a graphics chip, where speed says little about a visitor's computer.
- **AWS cost.** Static files, one small bucket and a content network for each of the two sites, billed by use; with few visitors the amount should be small.

## Verification

- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline, and the live-site check passes on dev.
- The factory's conformance check, run against this branch, finds nothing in the repository's files that departs from the contract.
- The check of the run data first runs after the merge, so nothing before that says anything about `HOST-042`.
- The new test in `e2e/floor.spec.ts` fails without the repair and passes with it.
- On dev, on a laptop and a phone: the floor is drawn, and the "Busy day" switch shows crates moving through every step.
- After the merge, the live-site check passes on production, and `/data/runs.json` there answers with status 404 until the factory sends it.

---

## Outcome

Written before the first deploy.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 0 changes | 0 changes | |
| LLDs | 2 sections | 2 sections | |
| Specs | +0 ~1 −0 | +0 ~1 −0 | |
| Tests | 2 files | 2 files | `e2e/floor.spec.ts` changed more than its row says: two waits with limits of their own were too short for GitHub's machine as well |
| Code | 4 files | 4 files | |

### Surprises

- **GitHub's machine is far slower at drawing than a Mac without its graphics chip.** The first version of this change order expected at most a repeated test there. Instead 8 of 34 browser tests failed twice, and the change order was amended and approved again.
- **The slow machine showed a real bug.** A frame drawn between the loss of 3D and the browser's report of it raised an error. On a fast machine such a frame hardly ever happens.
- **The tests could take a moving camera for a still one.** They compared its place twice within 300 milliseconds, in which a slow machine draws no frame. They now wait for new frames in between. Both reviewers who named these waits found them by reading the tests.

### Commits

Two commits on this branch besides the change order's own: the contract's files, and the repair for GitHub's machine.

### Measurements

| | |
|---|---|
| Tests before → after | unit 154 → 154, browser 34 → 36, live-site 3 → 3 on production and 2 on dev |
| Lines changed | +84 −3 (code), +30 −5 (tests), +151 −5 (docs, without this file) |
| Agent time | not measured |
| Deployed | dev on push; production on merge |
