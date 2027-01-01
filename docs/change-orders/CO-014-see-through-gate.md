# CO-014: The Gate can be seen through from the front

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2026-12-31 |
| Completed | 2026-12-31 |
| Ticket | ZZF-205 |

## Request

> When Gate is picked, a scanner sweeps through the machine. It is the hardest of the ten shows to read, because the machine's front post hides the middle of the sweep.
>
> * From the view the camera takes when Gate is picked, the whole sweep can be followed, on a computer and on a phone, without turning the camera
> * It is still clear that the machine is scanning something
> * The other nine shows stay as they are

The ticket asks to look at point 2 of ZZF-202 with it, which has the same cause: "When Gate is picked while a ticket is there, the machine's front pillar hides the crate."

## Intent

The front of the Gate becomes two slim posts in place of one wide slab. Between them the viewer sees what is under the arch: the sheet of light during the show, and the crate while it is being checked. The scan itself does not change.

## Predicted Impact

### HLD

None

### LLDs

| Component | Section | Change |
|---|---|---|
| `scene` | The table of machines | Gate: the arch is open towards the camera, so that what is scanned is in sight |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `SCENE-055` | Add | Seen from the direction in which the camera shows a chosen step (SCENE-037), no part of the machine at `gate` shall hide more than two thirds of the sheet of light at any moment of its show, nor more than half of the front and the top of a crate that stands first at `gate`. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/scene/scene.test.ts` | Change | `SCENE-055`: lines from points all over the sheet, and over the crate, towards the camera, in every frame of the show, and for a crate that stands there |

### Code

| File | Action | What changes |
|---|---|---|
| `src/scene/machines.ts` | Change | The Gate's front slab becomes two slim posts at its edges |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None

## Decisions Needed

None. The shape was tried out and looked at on a computer and on a phone before this was written.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **The machine could look frail.** The coral roof, the back with its display and the height stay. The two posts stand where the slab had its edges.
- **The roof still covers the top of the sheet** in the middle of the sweep, as a roof does. In the trial at least 40% of the sheet was in sight at every moment; today there are two stretches in which nothing of it is. Of a crate's front and top 83% are in sight, and today nothing.
- **The turned camera.** From other sides the posts hide less than the slab did.
- **The room of the machine** that the camera frames stays the same, because the roof and the back set its size. So do its name's place, the other shows and the time of the browser tests.
- **ZZF-202** keeps its other three points. Its second one is done with this, which is noted on that ticket when this ships.

## Verification

- `npm test`, `npm run typecheck` and `npm run check:specs` pass. The new test fails with the slab.
- The browser tests pass unchanged.
- On the ticket's site, on a computer and on a phone: pick Gate. The sheet of light can be followed from the left end to the right and back. Switch "Busy day" on and pick Gate while a crate is there: the crate can be seen.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | none | none | |
| LLDs | 1 node | 1 node | |
| Specs | +1 | +1 | |
| Tests | 1 file | 1 file | |
| Code | 1 file | 1 file | |

### Surprises

None. The test measures all parts of the machine together, which is how SCENE-055 is meant.
- The first CI run failed in a test this change does not touch, `a crate that comes ends the show of its place`. It moves its stopped clock four seconds ahead as soon as the page has asked for the runs; if the page has not handled the answer by then, it asks again too late for the test. It passes 12 of 12 times on Andrei's machine.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 335 → 336, browser unchanged |
| Lines changed | +5 −3 (code), +25 −0 (tests), +2 −1 (design and specs) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
