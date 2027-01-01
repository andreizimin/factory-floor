# CO-013: The walk says "approved" together with the thumbs up

| | |
|---|---|
| Type | Minor fix |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2026-12-31 |
| Completed | 2026-12-31 |
| Ticket | ZZF-208 |

## Request

> At both approval stops of the guided walk ("Approve the plan" and "Approve the result"), the panel says "Andrei approved this one." from the first moment. In the picture, the crate is still arriving and Andrei's figure then raises a hand at a closed barrier; the thumbs up only comes about four seconds in. The words give away the answer at the two moments where a visitor should see a person deciding.
>
> * The line about the approval appears when the thumbs up does, at both stops
> * Until then, the panel says only what the stop is for, and that a person decides here
> * The panel doesn't jump when the line appears
> * Pausing before the thumbs up keeps the line back until the walk goes on
> * Someone using a screen reader still hears that it was approved. Today each stop is announced once, when it begins, so this needs a decision

## Intent

At the two stops where Andrei decides, the visitor first sees the question and then the answer: the words "Andrei approved this one." come in the same moment as the thumbs up. Today they stand there four seconds before it.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `playback` | The guided walk | Playback also says of a stop whether its thumbs up has appeared yet |
| `board` | The guided walk | The line on an approval comes with the thumbs up, its room is kept free before, and what a screen reader is told and when |
| `board` | Decisions & Alternatives | A row on when a screen reader hears of the approval |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `PLAY-065` | Revise | As it is, with ", and whether the moment at which the thumbs up for it appears (PLAY-062) has come" at the end. |
| `BOARD-073` | Revise | As it is, with ", of which the one about a recorded approval only as BOARD-081 says" at the end. |
| `BOARD-077` | Revise | When the walk comes to a stop or its end, the page shall announce once to screen readers what the panel shows then, and when the words about a recorded approval appear during a stop (BOARD-081), those words once. |
| `BOARD-081` | Add | While the walk is at a stop for which an approval is recorded (PLAY-065), the panel shall show the design's words about that approval only from the moment its thumbs up appears until the stop ends; before that it shall keep their room free, so that nothing in the panel moves when they appear, and shall not give them to screen readers. |

All are marked `[x]`.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `src/playback/playback.test.ts` | Change | `PLAY-065` |
| `src/board/board.test.ts` | Change | `BOARD-073`, `BOARD-077`, `BOARD-081` |
| `e2e/walk.spec.ts` | Change | `BOARD-081`: one new test, without painting, that the panel and its buttons stay where they are; in the tests that measure the panel nothing changes |

### Code

| File | Action | What changes |
|---|---|---|
| `src/playback/playback.ts` | Change | The walk says whether the stop's thumbs up has appeared |
| `src/playback/walk.ts` | Change | The moment of the thumbs up, asked for by both the picture and the words |
| `src/board/words.ts` | Change | The words about the approval are told apart from the others |
| `src/board/board.ts` | Change | Shows them, keeps their room and announces them |
| `src/style.css` | Change | Words that are kept back take their room and are not seen |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

- `playback` gives `board` one more fact about the walk's stop. What the picture shows and when does not change, and `scene` is not touched.

## Decisions Needed

1. **When a screen reader says that it was approved.** Recommended: twice at these two stops. When the stop begins it says what happens there, and when the thumbs up appears it says "Andrei approved this one." So everyone gets question and answer in the same order. The next stop follows four seconds later, so with a slow voice the sentence can run into it. Otherwise everything is said once at the beginning, as today, and a listener knows the answer before those who look.
   **Answer (2026-12-31):** Together with the thumbs up.

## Must-Stop Areas

None.

## Risks and Edge Cases

- **All four ways an approval is worded are held back**, also "Andrei had already approved this one, so it did not wait here.", because its thumbs up comes at the same moment. Until then such a stop looks like any other.
- **A stop without a recorded approval** says "This ticket did not stop here." from the beginning. No thumbs up comes there, so there is nothing to wait for. "This ticket was sent back from here once." stays at the beginning too: it says what happened before.
- **The room that is kept** shows as an empty line above the buttons for four seconds.
- **Paused before the thumbs up**, the words stay away until the walk goes on. Paused after it, they stay. The same holds while the page is hidden.
- **Less motion** asked for by the viewer's system changes nothing here: the thumbs up appears at the same moment then.
- **The title is taken out of the file during the stop.** The panel is then written anew, with the approval's words shown or held back as before, and nothing is announced again.
- **Enlarged text**: where the panel scrolls, the words may appear below what is in sight, as they stand there today.
- **The next stop comes while a screen reader still speaks.** Both announcements are of the polite kind, which wait for each other in most screen readers; some skip to the newest.

## Verification

- `npm test`: at both approval stops the words are absent just before the thumbs up and there from it on, for each of the four wordings; a pause before it holds them back; a stop without an approval has its words at once; what is announced, and how often.
- `npm run test:e2e`: on a phone and a laptop, the panel, its heading and its buttons have the same place before and after the words appear.
- On the ticket's site, on a phone and a laptop: start the walk and watch "Approve the plan" and "Approve the result". The words come with the thumbs up and nothing moves. Then press "Pause" within the first four seconds: the words stay away until "Go on".

---

## Outcome

Filled in before the work is handed over.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | none | none | |
| LLDs | 3 sections | 3 sections | |
| Specs | +1 ~3 | +1 ~3 | |
| Tests | 3 files | 3 files | |
| Code | 5 files | 5 files | |

### Surprises

None.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 328 → 331, browser +2 (one test, on both devices) |
| Lines changed | +36 −12 (code), +88 −6 (tests), +9 −5 (design and specs) |
| Agent time | not measured |
| Released | the ticket's own site on push; production on merge |
