# Feed Specs

Prefix `FEED`. Design: [feed-design.md](feed-design.md).

## Asking

- [x] **FEED-001**: When the page opens, the feed shall request the run data at once, and while the page is visible it shall start each further request five seconds after the last one ended.
- [x] **FEED-002**: If a request for the run data has brought no complete answer after eight seconds, then the feed shall end it and count it as failed.
- [x] **FEED-003**: While the page is hidden, the feed shall start no request.
- [x] **FEED-004**: When a hidden page becomes visible, the feed shall request the run data at once, unless a request is under way.

## What it accepts

- [x] **FEED-010**: The feed shall accept a file only if its `format` is 1, its `sentAt` is a time and its `runs` is a list.
- [x] **FEED-011**: The feed shall accept a file only if every run in it has each part the public file's format defines for a run, apart from those of FEED-016, FEED-017 and FEED-018, with a value of the kind the format defines, and with steps, statuses, outcomes, sizes and step-in kinds from the names the factory defines.
- [x] **FEED-012**: If any run in a file fails FEED-011, then the feed shall refuse the whole file.
- [x] **FEED-013**: When an acceptable file has a `sentAt` earlier than that of the file in use, the feed shall keep the file in use.
- [x] **FEED-014**: The feed shall ignore any part of a file that the public file's format does not define, and such a part shall not cause the file to be refused.
- [x] **FEED-015**: The feed shall pass on, with the runs, the step that each entry in the `steps` of the file's `factory` names with its `id`, if the entry's `approval` is an object and not a list, leaving out steps the page does not know; if the file has no `factory`, or its `steps` is not a list or holds anything that is not an object, then the feed shall pass on no such step and shall not refuse the file for it.
- [x] **FEED-016**: The feed shall pass on for each step-in of kind `approval` that Andrei reviewed the change if its `reviewed` is true and that he did not if it is false; if it is missing or anything else, then the feed shall pass on that this is unknown and shall not refuse the file for it.
- [x] **FEED-017**: The feed shall pass on with each run its review under way, which is when it began, how many reviewers it has and how many of them are done, if the run's `review` has a time in `startedAt`, a whole number of at least 1 in `of`, and in `done` a whole number from 0 to that of `of`; if `review` is missing, null or anything else, then the feed shall pass on that there is none and shall not refuse the file for it.
- [x] **FEED-018**: The feed shall pass on a run's tokens if the run's `tokens` is a whole number of at least 0; if it is missing, null or anything else, then the feed shall pass on that the run's tokens are unknown and shall not refuse the file for it.

## What it says

- [x] **FEED-020**: The feed's state shall be `waiting` from the page's opening until its first request has succeeded, been answered with status 404, brought a file that is refused, or failed three times in a row.
- [x] **FEED-021**: When a request brings an acceptable file, the feed's state shall become `current`, whether the file is new, the same as or earlier than the one in use.
- [x] **FEED-022**: When three requests in a row have failed, the feed's state shall become `unreachable`, where a request fails when it brings no answer or an answer whose status is neither 200 nor 404.
- [x] **FEED-023**: When a request brings a file that is refused or is not JSON, the feed's state shall become `not-understood`.
- [x] **FEED-024**: When a request is answered with status 404 and no file has been in use since the page opened, the feed's state shall become `empty`; when a file has been in use, the answer shall count as a failed request.
- [x] **FEED-025**: When the feed's state becomes `unreachable` or `not-understood`, the feed shall keep the runs of the file in use.
- [x] **FEED-026**: The feed shall pass on, with the runs, the `sentAt` of the file in use.
- [x] **FEED-027**: The feed shall pass on, with the runs, the moment of the last request that made its state `current`, up to which the runs are known to be right.

## The made-up day

- [x] **FEED-030**: On every stage, the feed shall take its files from the made-up day while the demo is on (BOARD-005), and from the address of the run data at any other time.
- [x] **FEED-031**: The files of the made-up day shall pass through the same checks as files from the address (FEED-010 to FEED-014).
- [x] **FEED-032**: The made-up day shall contain, at least once each, a run at every place on the line, a gate that fails and then passes, a stopped run, a question to Andrei, a must-stop run, a title held back, two runs at the same place, a passed production deploy, an approval given after a review, one given without a review, one of which this is unknown, a review under way with none, with some and with all of its reviewers done, a run with tokens, an ended run without them, and a run ended with each outcome; and its files shall name `change-order` and `preview` as the steps with an approval (FEED-015).
- [x] **FEED-034**: The made-up day shall go on for as long as the demo is on, with new runs that have identifiers of their own; every run that has been in one of its files shall be in every later one until at least ten minutes after it has ended.
- [x] **FEED-035**: When the demo is switched on, the page shall show the made-up day from its beginning, live, as if the page had just been opened with it. While the demo is on, the page shall count as hidden for the run data and its runs, and when the demo is switched off, as becoming visible again after that time, for FEED-003, FEED-004, PLAY-024, PLAY-028 and PLAY-036. When it is switched off, the page shall drop the made-up day's runs and show the real ones with the feed's state, the times and the choice of live or replay (PLAY-046) they had when the demo was switched on, or that an answer to a request then under way has brought since; a choice made in the demo shall not hold for them.
- [x] **FEED-036**: Every ticket of the made-up day shall have an identifier that begins with "DEMO-", and each of its projects shall be one of these invented ones: `paper-boats`, `frog-race`, `night-sky`, `pancake-timer` and `word-garden`.
- [x] **FEED-037**: Every file of the made-up day shall have at least three and at most seven runs that have not ended.
