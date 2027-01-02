# Change Orders

Every change to the page, whether feature, bug or minor fix, starts as a change order: a document that predicts, before any work begins, everything the change will touch along the arrow of intent (HLD → LLDs → specs → tests → code). Once the change is done, its Outcome section records what was actually touched, so each change shows how well intent predicted code.

## How a Change Flows

1. **Request.** The change is filed as a Linear ticket.
2. **Change order.** A new `CO-NNN-short-slug.md` is written from [TEMPLATE.md](TEMPLATE.md) with status *Proposed*: the predicted impact at every level, cross-segment effects, decisions needed, risks and the verification plan. No design doc, spec, test or code changes before this.
3. **Approval.** The requester reviews the change order, answers its open decisions and approves its commit on the pull request. Status becomes *Approved* (or *Rejected*, and the file stays as a record).
4. **Work.** The change walks the LID arrow as declared, on its own branch. If it needs a spec, a design doc or a file the change order does not declare, the change order is amended and approved again.
5. **Outcome.** Before the work is handed over, the Outcome section is filled in: predicted vs actual at each level, surprises, commits and measurements. Status becomes *Done*, and the row below is updated.
6. **Preview.** The change is deployed to a temporary site of its own, named after its ticket, where the requester approves its behavior. If they want changes, the work and its Outcome are corrected and handed over again. Otherwise the pull request is merged, which deploys it to production.

*Done* says that the work is finished, not that it was released. That is in the run's record and on the ticket.

## Numbering

`CO-001`, `CO-002`, and so on, never reused. The slug is a few lowercase words, for example `CO-004-camera-drift.md`.

## Index

| ID | Title | Type | Status | Specs predicted | Specs actual |
|---|---|---|---|---|---|
| [CO-001](CO-001-factory-contract.md) | Follow the software factory's contract | Minor fix | Done | ~1 | ~1 |
| [CO-002](CO-002-ticket-sites.md) | A site per ticket, and a test that nothing is saved | Minor fix | Done | +3 ~1 | +3 ~1 |
| [CO-003](CO-003-nothing-to-replay.md) | Say when there is nothing to replay | Bug | Done | +1 ~1 | +1 ~1 |
| [CO-004](CO-004-where-a-human-is-involved.md) | Make it obvious where a human is involved | Feature | Done | +21 ~6 | +21 ~6 |
| [CO-005](CO-005-steps-list.md) | A list of the steps that takes the camera to the one picked | Feature | Done | +10 ~10 | +10 ~10 |
| [CO-007](CO-007-guided-walk.md) | A guided walk that follows one ticket from start to finish | Feature | Done | +17 ~20 | +17 ~20 |
| [CO-006](CO-006-step-shows.md) | A little show at the step that is picked | Feature | Done | +8 ~2 | +8 ~2 |
| [CO-008](CO-008-fast-browser-tests.md) | The time of the browser tests, and the rules that keep them fast | Minor fix | Done | none | none |
| [CO-009](CO-009-browser-tests-in-two-halves.md) | The browser tests run in two halves, in Playwright's own image | Minor fix | Done | none | none |
| [CO-013](CO-013-approved-with-the-thumbs-up.md) | The walk says "approved" together with the thumbs up | Minor fix | Done | +1 ~3 | +1 ~3 |
| [CO-010](CO-010-live-runs-on-test-sites.md) | Test sites can load the live runs | Bug | Done | +2 ~1 | +2 ~1 |
| [CO-011](CO-011-reviewer-progress.md) | The floor says how far a review is | Feature | Done | +3 ~3 | +3 ~3 |
| [CO-015](CO-015-click-a-machine.md) | Clicking a machine picks its step | Feature | Done | +2 ~3 | +2 ~3 |
| [CO-014](CO-014-see-through-gate.md) | The Gate can be seen through from the front | Minor fix | Done | +1 | +1 |
| [CO-016](CO-016-steps-list-leftovers.md) | The Steps list shows that it goes on, stays in reach and is heard | Minor fix | Done | +3 | +3 |
| [CO-012](CO-012-browser-tests-under-the-limit.md) | The browser tests stay under the 7-minute limit | Minor fix | Done | none | none |
| [CO-023](CO-023-line-from-the-factorys-description.md) | The floor draws the line from the factory's own description | Feature | Done | +9 ~29 | +9 ~29 |
| [CO-019](CO-019-flat-view.md) | The floor can be seen flat, as boxes with arrows | Feature | Done | +16 ~8 | +16 ~8 |
| [CO-017](CO-017-panels-without-3d.md) | Without 3D, a ticket and "How it works" open within the screen | Bug | Done | +1 | +1 |
| [CO-018](CO-018-phone-first-view.md) | On a phone, the first view shows where the line starts and how to move it | Feature | Done | +2 ~2 | +2 ~2 |
| [CO-020](CO-020-headline-numbers.md) | A chosen ticket shows its headline numbers | Feature | Done | +5 ~2 | +5 ~2 |
| [CO-021](CO-021-back-and-forward.md) | Back and Forward go from step to step | Feature | Done | +4 ~1 | +4 ~1 |
