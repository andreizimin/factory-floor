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

The software factory can carry changes for this project only if its repository looks like every other web app it knows: the same change order process, template, instructions, code owner and CI workflow. This change adds those files. It is also the first time the page is deployed, so it makes two checks fit for that: the live-site check on dev must not need a production address that does not exist yet, and the spec check must accept change orders. What the page shows and does stays the same.

## Predicted Impact

### HLD

None. It already says that the project follows the factory's contract for web apps.

### LLDs

| Component | Section | Change |
|---|---|---|
| `hosting` | The live-site check | The check of the run data belongs to production deploys only |
| `hosting` | Decisions & Alternatives | A row on why a dev deploy does not check the run data |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `HOST-042` | Revise | On the `production` stage, `test:live` shall fail if `/data/runs.json` at the production address answers with anything other than a file the feed accepts (FEED-010, FEED-011) or status 404. |

It stays marked as not implemented, like `HOST-011` to `HOST-015`, `HOST-017` and `HOST-022`: they can be confirmed only once production exists. Marking them is a later change.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/live.spec.ts` | Change | `HOST-042`: the test of the run data runs only when `LIVE_STAGE` is `production` |

### Code

| File | Action | What changes |
|---|---|---|
| `.github/workflows/ci.yml` | Add | The contract's workflow for web apps with this project's two addresses filled in. Every push is tested; then a branch deploys to dev and `main` deploys to production, each followed by the live-site check |
| `scripts/check-specs.mjs` | Change | Leaves out the change orders when it checks that every spec named in a document exists. A change order names specs before they are written and after they are deleted |

### Other

- `AGENTS.md`: gains the contract's Change Orders section, unchanged. Two passages of the LID section that contradict it go: "inspected at each phase", and the rule that each phase's output is inspected before the next begins. That ambiguous spec readings go back to the user stays. The navigation table gains a row for change orders, and the line on the coherence check says that it leaves them out.
- `.github/CODEOWNERS`: new; the requester owns every path.
- `docs/change-orders/TEMPLATE.md`: new; the contract's change order template, unchanged.
- `docs/change-orders/README.md`: new; how a change flows, and the index of change orders.

## Cross-Segment Effects

None. The page's other parts are unchanged.

## Decisions Needed

1. **Should a dev deploy stop checking the run data?** As written, the check after every deploy, dev included, asks the production address for the run data. That address appears only with the first production deploy, which comes after dev has passed, so the first dev deploy could never pass.
   - **Check it on production only (recommended).** Dev's check covers the page itself. A fault in the production data would then no longer block a change on dev. In return, a dev deploy no longer notices such a fault; the next production deploy does.
   - **Keep it on dev, and accept an address that does not exist.** Dev would keep noticing a file the page cannot read, but an address that has stopped working would pass unnoticed.

   **Answer (2026-12-27):** check it on production only.

## Must-Stop Areas

- authentication
- deploy-settings
- aws-cost

## Risks and Edge Cases

- **Merging this creates production.** The files for it are already on `main`, but nothing has deployed them. The push of this branch creates the dev site on AWS; the merge creates the public site at https://andrei-factory.andreizimin.com, the bucket for the run data, and the role that lets the factory write one file into it. That is why authentication is named, although `deploy/hosting.ts` does not change.
- **The first deploy tests the AWS setup for real.** The sign-in from GitHub, the certificates and the addresses have never been used. If dev fails, nothing is merged. If production fails, there is no earlier version to return to; no visitor has the address yet, and a revert would not remove what was created on AWS.
- **A new address can take minutes to be found.** The live-site check could run before that and fail although the deploy worked. The deploy is then checked again before anything is changed.
- **The production page shows no runs at first.** The factory does not send its data yet; that is a change to the factory. Until then the page has no data to show.
- **The tests have never run on GitHub's machines.** They passed on macOS, also without a graphics chip. If they fail there, nothing is merged; a repair that needs a file not named here means that this change order is amended and approved again.
- **AWS cost.** Static files, one small bucket and a content network for each of the two sites, billed by use; with few visitors the amount should be small.

## Verification

- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline, and the live-site check passes on dev.
- The factory's conformance check, run against this branch, finds nothing in the repository's files that departs from the contract.
- On dev, on a laptop and a phone: the floor is drawn, and the "Busy day" switch shows crates moving through every step.
- After the merge, the live-site check passes on production, and `/data/runs.json` there answers with status 404 until the factory sends it.

---

## Outcome

Written before the first deploy.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 0 changes | 0 changes | |
| LLDs | 2 sections | 2 sections | The new row also gives the cost of the choice: a page that wrongly refuses the real file is noticed only once it is live |
| Specs | +0 ~1 −0 | +0 ~1 −0 | |
| Tests | 1 file | 1 file | |
| Code | 2 files | 2 files | The spec check leaves out only files named `CO-NNN-*.md`; the index and the template are still checked |

### Surprises

- **A browser test can fail on a busy machine without a graphics chip.** In a full run on macOS that imitated GitHub's machine, the keyboard test failed once: the list had not appeared within the 5 seconds the test waits for the page to load. It passed three times alone, and failed the same way in two of three runs when three browsers ran at once. Nothing in this change causes it. The workflow repeats a failed test once. A longer wait belongs in `playwright.config.ts`, which this change order does not name.

### Commits

One commit on this branch, after the change order's own.

### Measurements

| | |
|---|---|
| Tests before → after | unit 154 → 154, browser unchanged, live-site 3 → 3 on production and 2 on dev |
| Lines changed | +80 −2 (code), +1 −0 (tests), +152 −5 (docs, without this file) |
| Agent time | not measured |
| Deployed | dev on push; production on merge |
