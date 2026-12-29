# CO-002: A site per ticket, and a test that nothing is saved

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2026-12-28 |
| Completed | 2026-12-28 |
| Ticket | ZZF-110 |

## Request

"Bring andreizimin/factory-floor in line with the factory's contract, so that its changes can be made by the factory." The contract changed after CO-001. What the conformance check found: `e2e/saved-data.spec.ts` is missing; `e2e/saved-data/` holds no saved data for it to open; `.github/workflows/ci.yml` differs from the contract's workflow.

## Intent

Several tickets of this page can be open at once, each tried on a temporary site of its own that is removed when the ticket's branch is deleted, and each recognizable by its name. The contract also asks for a standing test of what an app saves on a person's device. This page saves nothing, so its test proves that instead. The live page looks and works as before.

The contract's two requirements that a script cannot judge are CON-047, the test of saved data, for which this project takes the form "saves nothing on the device", and CON-048, an address and a name for every stage other than production.

## Predicted Impact

### HLD

Key Design Decisions, "The dev page can show every situation": the made-up busy day is on every address other than production, a ticket's own site included, not on the dev address alone. No tenet, goal or decision changes.

### LLDs

| Component | Section | Change |
|---|---|---|
| `hosting` | Addresses | The table gains the ticket's temporary site; `dev` is for branches that belong to no ticket; the stage's name in the page's title; that a stage other than production is removed whole, while SST's setting for production keeps its buckets and nothing else |
| `hosting` | The run data | Every page other than production's reads the file from the production address, not dev's alone |
| `hosting` | The live-site check | The made-up day and the marker are there on every stage other than production |
| `hosting` | Decisions & Alternatives | The rows on what dev shows, where the run data is checked and search engines speak of every stage other than production |
| `hosting` | Relies on | The contract's rules on a ticket's stage, its removal and its name |
| `board` | The page | The marker with the stage's name beside the title, on every address other than production; the made-up day's switch is there too |
| `board` | Relies on | The stage's name comes from `hosting` |
| `board` | Visits | That nothing is stored is held by the standing test |
| `feed` | The made-up day | It is on every address other than production, not on the dev address alone |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `HOST-004` | Add | On every stage other than `production`, the page's title shall be the stage's name in capitals, such as "DEV" or "ZZF-110", followed by a space and "Factory floor"; on `production` it shall be "Factory floor". A build made without a stage, as on a developer's machine, shall count as a stage named "local". |
| `HOST-005` | Add | A deploy shall give the address of the stage's page as `url`, and shall set every resource of a stage other than `production` to be deleted when that stage is removed, and the buckets of `production`, the one with the run data included, to be kept if `production` is ever removed. |
| `HOST-043` | Revise | `test:live` shall fail if the made-up day cannot be chosen or the marker of BOARD-006 does not show the name of the deployed stage on a stage other than `production`, or if the made-up day or a marker is there on the `production` stage. |
| `BOARD-006` | Add | Where the page is built for a stage other than `production`, the page shall show the stage's name (HOST-004) in capitals as a marker beside its title; where it is built for `production`, it shall show no marker. |

`BOARD-051`, "The page shall store nothing in the viewer's browser", stays as it is and gets a stricter test.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `e2e/saved-data.spec.ts` | Add | `BOARD-051`: uses the page's controls, live, in a replay and in the made-up day, then loads it again, and fails if local storage, session storage, cookies, IndexedDB, the cache storage, the private file system or a service worker holds anything. The controls are: choosing a run, How it works, Live and Replay, pause, the bar, the speeds, and Busy day. Also fails if the page's own code, that is `index.html`, `deploy/hosting.ts` and everything under `src/` but its tests, names one of these means of storing, so that an action the test does not take cannot save unnoticed. Contains the contract's words `saves nothing on the device` |
| `e2e/floor.spec.ts` | Change | `BOARD-051`: its short test of the same moves to the new file. `BOARD-006`, `BOARD-043`: with a marker as long as "ZZF-1100", nothing scrolls sideways and the marker is whole at 360 pixels, on a phone held sideways, and with text at twice its size |
| `e2e/live.spec.ts` | Change | `HOST-043`: the marker with the name of the deployed stage, and the made-up day |
| `deploy/hosting.test.ts` | Change | `HOST-004`, by building the page for production, dev, a ticket and without a stage; `HOST-005`, by reading what `sst.config.ts` returns for production, dev and a ticket: the address, and SST's removal setting, `remove` or `retain`. What SST does with the setting is SST's own |
| `src/board/board.test.ts` | Change | `BOARD-006`: the marker is there with a stage's name and absent without one |

### Code

| File | Action | What changes |
|---|---|---|
| `.github/workflows/ci.yml` | Change | The contract's workflow, unchanged, with this page's two addresses |
| `deploy/hosting.ts` | Change | One function that gives a stage's name as shown, and none for production; a build without a stage is "LOCAL" |
| `vite.config.ts` | Change | Puts that name at the start of the page's title |
| `src/main.ts` | Change | Hands the name to the board |
| `src/board/board.ts` | Change | Shows the marker |
| `src/style.css` | Change | The marker's look |
| `sst.config.ts` | Change | A comment on the temporary stages and the citation of `HOST-005`; it already returns `url` and already removes every stage but production |

### Other

- `docs/change-orders/README.md`: this change order's row.

## Cross-Segment Effects

- `hosting` decides the stage's name; `board` shows it. The board is given the name and knows nothing of stages otherwise.
- `feed` changes in wording only: the made-up day is already built into every stage other than production.

## Decisions Needed

None.

## Must-Stop Areas

- deploy-settings
- aws-cost
- data-deletion

## Risks and Edge Cases

- **The workflow now deletes sites on AWS.** It takes the stage's name from the deleted branch, and only a name with a number counts, so it can be neither `production` nor `dev`. The run data lies in a bucket that only production has. This is why data deletion is named.
- **A temporary site that is not removed keeps costing,** though very little for static files with few visitors. If a removal fails, its job on GitHub Actions fails; nothing else reports it.
- **If this ticket is given up before it is merged, its site stays.** GitHub runs the workflow of `main` when a branch is deleted, and the one there today has no removal. It would have to be removed by hand with `npx sst remove --stage zzf-110`.
- **The first deploy of a ticket takes several minutes longer,** because AWS sets up a new address. Later pushes of the same ticket do not.
- **`andrei-factory-dev.andreizimin.com` stops following tickets.** It stays at the last version deployed there, whose title and page carry no stage's name, until a branch without a ticket is pushed. It is kept because such branches still go there.
- **A ticket's site reads the real run data from the live address,** as dev does. It can only read it.
- **The marker takes room beside the title on a phone.** The browser tests run on a build whose marker says "LOCAL"; the layout is also tested with a longer name.
- **The test looks at the local build, not the production one.** What production has besides is the Umami script, which comes from Umami's server and is not run in tests. The search of the page's code covers the page's own code for every stage.
- **Shared links keep the plain title,** "Factory floor", on every stage. The contract asks for the stage's name in the page's title and in installed names, and this page has no web app manifest.

## Verification

- The new and changed tests fail before the change and pass after it, except those of `BOARD-051` and `HOST-005`, which hold already. To show that the test of `BOARD-051` does its work, it is run against two deliberate faults, neither committed: a value written to local storage when the page opens, and one written by an action the test does not take.
- Typecheck, unit tests, the spec check, the build and the browser tests pass in the pipeline.
- The factory's conformance check, run on this branch's files, finds nothing.
- On the ticket's own site, on a laptop and a phone: the address opens, the browser's tab says "ZZF-110 Factory floor", the marker beside the title says "ZZF-110", and "Busy day" works.
- On the live page after the release: the title is "Factory floor", without a marker and without "Busy day".
- After the release the ticket's site no longer opens.

---

## Outcome

Written before the first deploy.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 1 section | 1 section | Its heading changed too, to "Every page but production can show every situation" |
| LLDs | 9 sections | 9 sections | The references to that heading in `hosting` and `feed` follow it |
| Specs | +3 ~1 −0 | +3 ~1 −0 | Worded as in the table above |
| Tests | 5 files | 5 files | The search for means of storing also covers `vite.config.ts` and `public/`, as the review suggested |
| Code | 7 files | 7 files | |

### Checks

- Before the code was written, the unit tests of `HOST-004` (two) and `BOARD-006` failed, and those of `HOST-005` passed, as predicted. The browser tests were first run with the code in place.
- The test of saved data was run against two deliberate faults in a copy outside the repository. A value written to local storage when the page opens, by code that hides the storage's name, fails the tests that use the page. One written when a place is explained, which the tests never do, fails the search of the code.
- The live-site check passes on a build for `zzf-110` and on one for production, both served on the developer's machine.
- The laptop browser tests also pass without a graphics chip.

### Surprises

- **GitHub's machine was too slow for the first version of the new test.** It clicked through every control in one test and ran into the limit of 3 minutes twice, so nothing was deployed. It is now two tests, which use the keyboard, because a click waits for several drawn frames, and a smaller picture on the laptop size.
- **The same machine is slower on some days.** The existing test "the camera stays above the floor and near it" also ran into its limit, even on the code that had passed the day before. It too now uses a smaller picture; what it checks is the same. This is a change to `e2e/floor.spec.ts` that its row above does not mention. ZZF-115 is about the speed of the tests as a whole.
- None in the code: `sst.config.ts` already gave every stage an address and removed all but production.
- `docs/change-orders/README.md` still said that a change is tried on dev. Two reviewers noticed; the sentence is corrected with this change order's row.

### Commits

Two commits on this branch besides the change order's own: the change, and the repair of its tests for GitHub's machine.

### Measurements

| | |
|---|---|
| Tests before → after | unit 154 → 160, browser 36 → 42, live-site 3 → 3 |
| Lines changed | +28 −9 (code), +134 −13 (workflow), +191 −17 (tests), +26 −18 (docs, without this file) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
