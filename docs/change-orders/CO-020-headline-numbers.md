# CO-020: A chosen ticket shows its headline numbers

| | |
|---|---|
| Type | Feature |
| Status | Done |
| Requested | 2026-12-28 |
| Approved | 2027-01-01 |
| Completed | 2027-01-01 |
| Ticket | ZZF-149 |

## Request

"When I click on any job on the floor, one that is in process or one that has been completed, I want the headline numbers for that ticket. The floor is what everyone can see, so it shows the bulk numbers only."

- Total time elapsed
- Total tokens consumed
- Number of iterations
- Number of times a human was involved
- Total time it took the human to give the approvals
- For a job still in process, the numbers so far and which step it is on now
- No per-step breakdown and nothing private on this public page

## Intent

The panel of a chosen ticket opens with a few large numbers, each with a word or two under it: how long the ticket took or has taken so far, how often it was worked through, how often a person stepped in, how long the approvals took, and, once the factory sends it, how many tokens it used. An open ticket also says where it is now. The list of its steps stays below.

What counts:

- **Time** is from the run's start to its end, or to now.
- **Iterations** are one, and one more for each time the run went back to an earlier step, for example from Gate to Build.
- **A person stepped in** each time Andrei dealt with something the run had asked: an approval, a question or a stop.
- **Approvals** took the time from when Andrei was shown each one to his answer.
- **Tokens** come from the public file, which has none today. The page shows them as soon as it does.

## Predicted Impact

### HLD

- § The same in words: choosing a ticket also shows its headline numbers.

### LLDs

| Component | Section | Change |
|---|---|---|
| `board` | Choosing a run | The numbers, what each counts, when one is left out |
| `board` | Decisions & Alternatives | The numbers stand above the steps, not in place of them; what counts as an iteration; a number that is not known is left out |
| `feed` | What it accepts | A fourth part that may be missing: a run's `tokens` |
| `feed` | The made-up day | It has runs with and without tokens |
| `feed` | Decisions & Alternatives, Relies on | The row about parts that cannot be used names `tokens` too; the name is this page's proposal to the factory, unpinned until the factory sends it |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `BOARD-089` | Add | While a run is chosen, its panel shall show, above the stays of BOARD-023, each number with its words: the time from the run's start to its end, as "Took", or while it has not ended to now, or, when the feed's state is not `current`, to the moment of FEED-027, as "So far"; its iterations, as "Iteration" for one and "Iterations" otherwise, which are one more than the times that, in the order of the file's `steps` followed by the run's `step`, a step is followed by one that comes earlier in the factory's order of steps; the number of its step-ins in the file, of every kind, as "Time a person stepped in" for one and "Times a person stepped in" otherwise; if it has a step-in of kind `approval`, the times from `shownAt` to `dealtAt` of these added up, as "For approvals"; and if the feed passes on its tokens (FEED-018), these, as "Tokens". Times shall have the form the panel gives lengths (BOARD-023). The numbers shall be those of the whole record also in a replay. |
| `BOARD-090` | Add | While a run that has not ended is chosen, its panel shall say above the numbers of BOARD-089 "Now:" and the name of the place of its present stay, followed by "waiting for Andrei" where that stay is in the state `waiting` or `asking`, and by "stopped" where it is in the state `stopped`. |
| `BOARD-091` | Add | The panel shall give a number of tokens below 1,000 as it is, one below 999,500 rounded to thousands with "K", and any other in millions with one decimal and "M". |
| `BOARD-092` | Add | On every screen at least 360 CSS pixels wide, with text at up to twice its usual size, no number of BOARD-089 and none of its words shall be cut off or lie over another, and a screen reader shall read each number together with its words. |
| `FEED-018` | Add | The feed shall pass on a run's tokens if the run's `tokens` is a whole number of at least 0; if it is missing, null or anything else, then the feed shall pass on that the run's tokens are unknown and shall not refuse the file for it. |
| `FEED-011` | Revise | "apart from those of FEED-016 and FEED-017" becomes "apart from those of FEED-016, FEED-017 and FEED-018". The rest stays as it is. |
| `FEED-032` | Revise | After "with all of its reviewers done," comes "a run with tokens, an ended run without them,". The rest stays as it is. |

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/board/board.test.ts` | Change | `BOARD-089`, `BOARD-090`, `BOARD-091`: a run that is open, waiting, asking, stopped, sent back twice, ended without an approval, with an approval given before it was shown, with and without tokens, at each limit of the forms; in a replay |
| `src/feed/feed.test.ts` | Change | `FEED-018`, `FEED-011`, `FEED-032`: tokens that are there, missing, null, negative, broken and text |
| `e2e/floor.spec.ts` | Change | `BOARD-092`, `BOARD-089`: the numbers on a small phone and a laptop, with text at its usual and at twice its size, and as the browser's accessibility tree gives them |

### Code

| File | Action | What changes |
|---|---|---|
| `src/feed/format.ts` | Change | `tokens` on a run, and what is done with one that cannot be used |
| `src/feed/made-up-day.ts` | Change | Tokens for some of its ended runs |
| `src/board/words.ts` | Change | The numbers, their words and their forms |
| `src/board/board.ts` | Change | The panel shows them |
| `src/style.css` | Change | The numbers' look, in as many columns as fit |

### Other

- `docs/change-orders/README.md`: this change order's row.

## Cross-Segment Effects

- `feed` passes on one more part, which the factory does not send yet. ZZF-244 in the factory adds it under the name this change order gives it.
- `playback` and `scene` are unchanged.

## Decisions Needed

Answered on 2027-01-01:

1. The public file has no tokens. Show them later, or leave them out? — **Show them later**: the page shows them as soon as the file has them, and publishing them is ZZF-244.
2. The panel already lists every step with its time. Do the numbers stand above that list or in its place? — **Above the list**, which stays.

## Must-Stop Areas

None

## Risks and Edge Cases

- **Something private.** Every number but the tokens is worked out from times and steps the page already shows. Whether the tokens are public is settled in the factory, which sends them or does not.
- **A wait that is going on.** The file does not say since when Andrei is being waited for. The numbers hold only what he has dealt with, and "Now:" says that the run waits.
- **Approvals that took no time.** One given before it was shown counts as a step-in and adds no time.
- **A small phone.** The panel takes about a third of the screen there and is scrolled, as today. The numbers come first, so the steps are what one scrolls to.
- **ZZF-166 and ZZF-136** are under way at the same time. The flat view uses the same panel. If the steps come from the factory's description later, "earlier" follows that order.

## Verification

- `npm test`, the browser tests, type check, spec check and build.
- On the ticket's own address, with "Busy day" on, on a phone and on a computer: choose DAY-11, which Gate sent back once, and find two iterations; choose a ticket that is still on the line and watch its time go on and its place change; choose an ended one with tokens and one without.
- With "Busy day" off: choose a shipped ticket and compare its time with the comment the factory left on it in Linear.
- A production deploy follows the behavior approval.

---

## Outcome

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | 1 section | 1 section | § The same in words |
| LLDs | 6 sections in `board` and `feed` | 7 sections | `board` § Relies on as well: two entries, for the run's tokens and for the order of the steps |
| Specs | +5 ~2 | +5 ~2 | as listed |
| Tests | 3 files | 3 files | as listed |
| Code | 5 files | 5 files | as listed |

### Surprises

- The board now uses two decisions of other components that it did not use before, so its design names them under Relies on. The change order listed that section only for `feed`.
- Nothing else. The numbers fit at every size on the first look, also with the longest forms and text at twice its size.

### Commits

| Hash | Message |
|---|---|
| this commit | CO-020: A chosen ticket shows its headline numbers |

### Measurements

| | |
|---|---|
| Tests before → after | unit 369 → 386, browser 152 → 154 (of these 28 are skipped on the device they are not for, as before) |
| Lines changed | +52 −13 (code), +121 −1 (tests), +34 −8 (docs, without this change order) |
| Released | on merge |
