# Feed Specs

Prefix `FEED`. Design: [feed-design.md](feed-design.md).

## Asking

- [x] **FEED-001**: When the page opens, the feed shall request the run data at once, and while the page is visible it shall start each further request five seconds after the last one ended.
- [x] **FEED-002**: If a request for the run data has brought no complete answer after eight seconds, then the feed shall end it and count it as failed.
- [x] **FEED-003**: While the page is hidden, the feed shall start no request.
- [x] **FEED-004**: When a hidden page becomes visible, the feed shall request the run data at once, unless a request is under way.

## What it accepts

- [x] **FEED-010**: The feed shall accept a file only if its `format` is 1, its `sentAt` is a time and its `runs` is a list.
- [x] **FEED-011**: The feed shall accept a file only if every run in it has each part the public file's format defines for a run, apart from those of FEED-016, FEED-017 and FEED-018, with a value of the kind the format defines, with statuses, outcomes, sizes and step-in kinds from the names the factory defines, with a text that is not blank wherever it names a step, and, while the run has not ended, with a `step` that is on the line passed on with this file (FEED-015).
- [x] **FEED-012**: If any run in a file fails FEED-011, then the feed shall refuse the whole file.
- [x] **FEED-013**: When an acceptable file has a `sentAt` earlier than that of the file in use, the feed shall keep the file in use.
- [x] **FEED-014**: The feed shall ignore any part of a file that the public file's format does not define, and such a part shall not cause the file to be refused.
- [x] **FEED-015**: The feed shall pass on, with the runs, the line, which is the `steps` of the file's `factory` in their order, if `steps` is a list of at least one object, each of these has in `id`, `name` and `description` a text that is not blank, no two have the same `id`, and each `approval` that is an object, which a list is not, has such a text in its `name` and its `description`. Of each step it shall pass on these three; its approval with its name and description, if `approval` is an object; that it is a gate, if its `gate` is true; the step it goes back to, if its `backTo` is the `id` of a step before it in the list; and the steps it runs alongside, which are the others whose `after` is the same text as its own. If the description does not meet this or is missing, and while no file is in use, the feed shall pass on the page's own line (FEED-040), and shall not refuse the file for it.
- [x] **FEED-016**: The feed shall pass on for each step-in of kind `approval` that Andrei reviewed the change if its `reviewed` is true and that he did not if it is false; if it is missing or anything else, then the feed shall pass on that this is unknown and shall not refuse the file for it.
- [x] **FEED-017**: The feed shall pass on with each run its review under way, which is when it began, how many reviewers it has and how many of them are done, if the run's `review` has a time in `startedAt`, a whole number of at least 1 in `of`, and in `done` a whole number from 0 to that of `of`; if `review` is missing, null or anything else, then the feed shall pass on that there is none and shall not refuse the file for it.
- [x] **FEED-018**: The feed shall pass on a run's tokens if the run's `tokens` is a whole number of at least 0; if it is missing, null or anything else, then the feed shall pass on that the run's tokens are unknown and shall not refuse the file for it.
- [x] **FEED-040**: The page's own line shall have the steps `intake`, `change-order`, `build`, `gate`, `deploy-dev`, `preview`, `deploy-prod` and `check-and-record`, with an approval at `change-order` and at `preview`, `gate` as its gate that goes back to `build`, and the names and descriptions the factory sent on 2027-01-01; and the feed shall pass on with it that it is the page's own, so that nobody is said to approve there (PLAY-008).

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

- [x] **FEED-030**: Where the page is built for a stage other than `production`, the feed shall be able to take its files from the made-up day instead of from the address of the run data.
- [x] **FEED-031**: The files of the made-up day shall pass through the same checks as files from the address (FEED-010 to FEED-014).
- [x] **FEED-032**: The made-up day shall contain, at least once each, a run at every place on the line, a gate that fails and then passes, a stopped run, a question to Andrei, a must-stop run, a title held back, two runs at the same place, a passed production deploy, an approval given after a review, one given without a review, one of which this is unknown, a review under way with none, with some and with all of its reviewers done, a run with tokens, an ended run without them, and a run ended with each outcome; and its files shall have a description that can be used (FEED-015), with the steps and approvals of FEED-040 unless FEED-041 says otherwise.
- [x] **FEED-033**: The build for `production` shall contain neither the made-up day's data nor any way to choose it.
- [x] **FEED-034**: When the made-up day's last file has been shown for ten seconds, the made-up day shall start again from its first file.
- [x] **FEED-035**: When the made-up day is switched on or off, the page shall drop all runs it has and go on as if it had just been opened.
- [x] **FEED-041**: Where the page is built for a stage other than `production` and its address has `line=longer` or `line=shorter`, the files of the made-up day shall describe a line of twelve steps, those of FEED-040 and four more, with three approvals and two steps that run alongside each other, or one of seven steps, without `deploy-dev`; and its runs shall go through the steps of that line, except for one ended run in the shorter line that was at `deploy-dev`. Where the page is built for `production`, its address shall change nothing.
