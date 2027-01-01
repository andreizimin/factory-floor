# CO-011: The floor says how far a review is

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2026-12-31 |
| Completed | 2026-12-31 |
| Ticket | ZZF-236 |

## Request

> While reviewers look at a change, the factory floor page should say how far they are, such as "3 of 4 reviewers done", and for how long the review has been under way.
>
> The factory provides the numbers with ZZF-104 (CO-034 of software-factory-andrei). Each run in the public file then has a part `review`: null, or
>
> * `startedAt`: when the review began
> * `of`: how many reviewers it has
> * `done`: how many of them are back
>
> Worth knowing:
>
> * Files sent before ZZF-104 has shipped have no `review`. The page has to go on accepting them.
> * `done` can be too low for a while, and a review whose session broke off stays with its old start time.
> * Who the reviewers are and what they found is not in the file and stays private.

## Intent

While reviewers look at a ticket, its entry in the list says how many of them are done, and its panel also says for how long the review has been under way. Until now the page said only "Change order" or "Preview" for all that time.

## Predicted Impact

### HLD

- § The picture is the record: a row in the table of what has a place in the picture. While reviewers look at a change, the picture stays that of a step being worked on, and the list and the ticket's panel say how many reviewers are done.

### LLDs

| Component | Section | Change |
|---|---|---|
| `feed` | What it accepts | `review` joins the parts that may be missing or unusable |
| `feed` | The made-up day | It holds a review under way, with none, some and all of its reviewers done |
| `feed` | Decisions & Alternatives | The row on parts that cannot be used names `review` too |
| `feed` | Relies on | What `review` holds (`andreizimin/software-factory-andrei`, `floor`, FLOOR-018) |
| `board` | The list of tickets | What an entry says while reviewers look at the run |
| `board` | Choosing a run | The line on the reviewers under the present stay |
| `board` | For everyone | That a screen reader is not told of each reviewer |
| `board` | Decisions & Alternatives | Two rows: the time stands in the panel only, and a screen reader is not told of each reviewer |
| `board` | Relies on | The review under way (`feed` § What it accepts, FEED-017) |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `FEED-011` | Revise | The feed shall accept a file only if every run in it has each part the public file's format defines for a run, apart from those of FEED-016 and FEED-017, with a value of the kind the format defines, and with steps, statuses, outcomes, sizes and step-in kinds from the names the factory defines. |
| `FEED-017` | Add | The feed shall pass on with each run its review under way, which is when it began, how many reviewers it has and how many of them are done, if the run's `review` has a time in `startedAt`, a whole number of at least 1 in `of`, and in `done` a whole number from 0 to that of `of`; if `review` is missing, null or anything else, then the feed shall pass on that there is none and shall not refuse the file for it. |
| `FEED-032` | Revise | As it is, with "a review under way with none, with some and with all of its reviewers done," before "and a run ended with each outcome". |
| `BOARD-012` | Revise | As it is, with "followed by what BOARD-079 adds" at the end. |
| `BOARD-079` | Add | While the floor is live, a run has a review under way (FEED-017) and its crate is being worked on at the run's present place, the run's entry in the list shall say after where the run is how many of how many reviewers are done, such as "Preview, 3 of 4 reviewers done", or with a single reviewer "Preview, 0 of 1 reviewer done", unless BOARD-016 applies; and the page shall announce no change of these numbers to screen readers. |
| `BOARD-080` | Add | While the panel of a run shows a present stay of work and the run has a review under way (FEED-017), a line right after that stay shall say "Reviewers", how many of how many are done, such as "3 of 4 done", and for how long the review has been under way, in the form the panel gives lengths (BOARD-023). |

All are marked `[x]`.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/feed/feed.test.ts` | Change | `FEED-011`, `FEED-017`, `FEED-032` |
| `src/board/board.test.ts` | Change | `BOARD-012`, `BOARD-079`, `BOARD-080` |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/format.ts` | Change | `review` on a run, taken as none where it cannot be used |
| `src/feed/made-up-day.ts` | Change | One more ticket, whose review at Preview takes half a minute |
| `src/feed/sample-review.json` | Add | A file the factory sent while a review was under way, cut down to a few runs, for the test that pins the format |
| `src/board/words.ts` | Change | The words for the entry and the panel |
| `src/board/board.ts` | Change | Shows them in the entry |

### Other

- `docs/change-orders/README.md`: this change order's row in the index, and the row of CO-010, which is done.
- `docs/change-orders/CO-010-live-runs-on-test-sites.md`: its status and dates, which were left at Proposed.

## Cross-Segment Effects

- `feed` hands `board` one more part of a run. `playback` and `scene` pass it over: where a crate stands and how it moves does not change.

## Decisions Needed

None.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **The factory's count can lag.** A reviewer who is back counts as done only when the factory has noted it. The page shows what the file says.
- **A review that was broken off** keeps its old start, so its time goes on growing until the review is taken up again or the run moves on. The page does not guess that it is broken off.
- **All reviewers are done and the run has not moved on.** "4 of 4 reviewers done" stays until the factory has recorded the results.
- **The factory cannot be reached.** The numbers stand still like everything else, the time too, and the line at the bottom says how old they are.
- **The viewer's clock is behind that of the factory.** A review that seems to begin in the future has lasted 0 s.
- **The entry gets longer.** On an entry of the usual width the words take two lines, as "Waiting for Andrei to approve the plan" does today. The entries have the height of the tallest one, so the footer grows by one line when no other entry has two.
- **The level of the review can be guessed from the number of reviewers.** The factory decided to send it (CO-034).
- **A crate that is still on its way** to the place where the reviewers are has no count beside it, because its entry says where the crate is. The panel has the count at once.
- **A replay and the guided walk** show runs that have ended, and those have no review.

## Verification

- `npm test`: files with no `review`, with null, with every kind of unusable one and with a good one; an entry and a panel with none, some and all done, with one reviewer, while the crate travels, while a thumbs up is shown, during a replay and when Andrei is asked; that the screen reader hears of the arrival once and of no reviewer; a file the factory itself made.
- The browser tests pass unchanged.
- On the ticket's site with "Busy day" on, within the first half minute: the entry of DAY-16 counts from 0 to 3 of 3 reviewers done, and its panel has the same and the time. On a phone 360 pixels wide, upright and sideways, on a desktop, and with text at 200%: the words can be read in full, and nothing scrolls sideways that did not before.
- On the ticket's site without "Busy day", while a real review is under way: the same with the real numbers.

---

## Outcome

Filled in before the work is handed over.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 1 section | 1 section | |
| LLDs | 2 nodes | 2 nodes | |
| Specs | +3 ~3 | +3 ~3 | |
| Tests | 2 files | 2 files | |
| Code | 5 files | 5 files | |

### Surprises

None. The code was tried out before the approval, and looked at then on a desktop and on a phone, upright and sideways. The sample holds only runs that have ended as shipped, and the one under review without its title.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 325 → 335, browser 128 → 128 |
| Lines changed | +42 −11 (code), +96 −0 (tests), +513 (sample), +28 −14 (docs) |
| Agent time | not measured |
| Deployed | the ticket's own site on push; production on merge |
