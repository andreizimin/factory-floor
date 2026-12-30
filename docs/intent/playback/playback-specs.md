# Playback Specs

Prefix `PLAY`. Design: [playback-design.md](playback-design.md).

## Places

- [x] **PLAY-001**: The places on the line shall be, in this order, `intake`, `change-order`, the intent barrier, `build`, `gate`, `deploy-dev`, `preview`, the behavior barrier, `deploy-prod` and `check-and-record`.
- [x] **PLAY-002**: While an open run's status is `running`, its place shall be the machine of its step and its state `working`.
- [x] **PLAY-003**: While a run's status is `waiting-approval`, its state shall be `waiting` and its place the intent barrier if its step is `change-order` and the behavior barrier if its step is `preview`.
- [x] **PLAY-004**: While a run's status is `waiting-answer`, its place shall be the machine of its step and its state `asking`.
- [x] **PLAY-005**: While a run's status is `stopped`, its place shall be the machine of its step and its state `stopped`.
- [x] **PLAY-006**: While several crates are at one place, playback shall give each a position in a queue in the order in which they arrived there, the first at the place itself.
- [x] **PLAY-007**: If a run's status is `waiting-approval` and its step is neither `change-order` nor `preview`, then its place shall be the machine of its step and its state `waiting`.
- [x] **PLAY-008**: For each step the feed names as having an approval (FEED-015), a person shall always be at one place: the intent barrier for `change-order`, the behavior barrier for `preview`, and the machine of the step for any other.
- [x] **PLAY-009**: While a crate is at a place in the state `waiting`, `asking` or `stopped`, a person shall be needed at that place, whether or not PLAY-008 names it.
- [x] **PLAY-053**: Playback shall say of each place whether it is free. It is free unless a crate is at it, first or later in its queue; a crate is third or later in the queue of the next place on the line; a crate is on a way that begins or ends there or leads past it, on the belt, on the return rail or through the air; a crate leaves the line from it; a thumbs up stands above it (PLAY-034); or it is `deploy-prod` and the rocket was launched less than ten seconds ago (PLAY-027), in a replay by the replay's own time.

## The past of a run

- [x] **PLAY-010**: Playback shall make from a run's attempts and step-ins a list of stays in the order of time, each with a place, a state, a start and an end, and shall mark the last stay of an attempt that did not pass as failed.
- [x] **PLAY-011**: When an attempt at `change-order` or `preview` contains a step-in of kind `approval`, playback shall make of it a stay at the machine until the step-in's `shownAt` and a stay at the barrier after that machine from `shownAt` to `dealtAt`, in the state `waiting`, and no further stay at the machine for what is left of the attempt.
- [x] **PLAY-012**: When a step-in of kind `approval` has the same `shownAt` and `dealtAt`, playback shall make no stay at the barrier for it.
- [x] **PLAY-013**: When a run has a step-in of kind `question` or `rescue`, playback shall make a stay at the machine of the step-in's step from `shownAt` to `dealtAt`, in the state `asking` for a question and `stopped` for a rescue; when that falls inside an attempt, the attempt shall be a stay `working` before it and another after it.
- [x] **PLAY-014**: If two stays of a run made by PLAY-010 to PLAY-013 still overlap, then playback shall start the later one where the earlier one ends, and shall make no stay that ends before it starts.
- [x] **PLAY-015**: While a run is open, the last of its stays shall be its present place and state, with no end.
- [x] **PLAY-016**: While a run's status is `waiting-approval` or `waiting-answer`, the start of its present stay and the end of the stay `working` before it shall be unknown, because the public file does not hold when the run began to wait.
- [x] **PLAY-017**: When a crate's stay is failed and its next stay is at an earlier place, playback shall hold the crate where it is for one second in the state `failed` before it goes back, in addition to the times of PLAY-022.
- [x] **PLAY-018**: Playback shall count an attempt as approved when it passed and a step-in of kind `approval` of its step was shown during it, also one that PLAY-012 makes no stay for; the last such step-in shall say whether Andrei reviewed the change (FEED-016).

## Live

- [x] **PLAY-020**: When playback gets its first runs after the page opened, it shall put the crate of every open run at the run's present place without travelling.
- [x] **PLAY-021**: When a new file adds stays to a run on the floor, or ends the run, its crate shall travel from where it is shown through every added stay in order, to the run's present place or its end (PLAY-029, PLAY-030).
- [x] **PLAY-022**: While a crate travels through added stays that are over, each of them shall take one second with the way to it, or eight seconds divided by their number when there are more than eight; any other way from one place to another shall take two seconds.
- [x] **PLAY-023**: When a new file arrives while a crate is still travelling, the crate shall go on from where it is, through the stays it has not reached yet and then those the new file added.
- [x] **PLAY-024**: When the page becomes visible after being hidden for more than 60 seconds, playback shall put every crate, including those of runs that are new or have ended, in its place in the next file it gets, without travelling and without a rocket.
- [x] **PLAY-025**: When a run appears in a file for the first time after the page opened, and it is open or ended less than 60 seconds ago, its crate shall enter at `intake` and travel through all its stays, except where PLAY-024 applies.
- [x] **PLAY-026**: When a crate's next stay is at an earlier place on the line, playback shall mark its way there as going back.
- [x] **PLAY-027**: When a crate that travels leaves a `deploy-prod` stay whose attempt passed, playback shall launch the rocket once.
- [x] **PLAY-028**: While the floor is live, playback shall launch no rocket for an attempt at `deploy-prod` that had passed in the first file after the page opened or in the file a crate was put in place by (PLAY-024).
- [x] **PLAY-029**: When a run on the floor ends with the outcome `shipped`, its crate shall travel to the end of the line and then to the shelf.
- [x] **PLAY-030**: When a run on the floor ends with the outcome `rejected`, `abandoned` or `reverted`, its crate shall be marked as leaving the line from its last place, and then no longer be shown.
- [x] **PLAY-031**: While the floor is live, the shelf shall hold the crates of the 15 runs with the outcome `shipped` that ended last, and no other crate.
- [x] **PLAY-032**: While the feed's state is `unreachable` or `not-understood`, playback shall mark the live floor as not known to be current, and shall let the present stays last only until the moment of FEED-027.
- [x] **PLAY-033**: Playback shall keep the live floor up to date while the floor replays, so that a change to live shows every crate where it would have been.
- [x] **PLAY-034**: When a crate travels on from an approved attempt (PLAY-018), playback shall show a thumbs up for four seconds, in a replay by the replay's own time, at the place a crate has while it waits for an approval in that step (PLAY-003, PLAY-007), marked as reviewed, not reviewed or unknown, also while the viewer's system asks for reduced motion; a later thumbs up at the same place shall take the place of an earlier one.
- [x] **PLAY-035**: While the floor is live, playback shall show no thumbs up for an attempt that had passed in the first file after the page opened.
- [x] **PLAY-036**: When a file puts the crates in place (PLAY-024) and the viewer has not chosen the replay, playback shall at that moment show the thumbs up of PLAY-034 for each attempt that is approved in that file and had not passed in the file before, also of a run that has ended, also of a run that was not in the file before if the attempt ended after that file was sent, and also when the floor replayed before the page was hidden; where several such attempts, of one run or of several, were approved at one place, it shall show only that of the attempt that ended last.
- [x] **PLAY-037**: When a file, other than the first after the page opened and one that puts the crates in place (PLAY-024), has a run that was not in the file before and ended 60 seconds ago or longer, and the viewer has not chosen the replay, playback shall at that moment show the thumbs up of PLAY-034 for each approved attempt of that run that ended after the file before was sent, though its crate does not travel (PLAY-025); where several such attempts, of one run or of several, were approved at one place, it shall show only that of the attempt that ended last.

## Replay

- [x] **PLAY-040**: While no run is open and, by the viewer's clock, no run has ended less than 60 seconds ago, no crate still travels to its end (PLAY-021, PLAY-025) and no thumbs up of the live floor stands (PLAY-034, PLAY-036, PLAY-037), the floor shall replay, from the start of the loop when it was live before, unless the viewer has chosen live.
- [x] **PLAY-041**: The replay shall show the five runs that ended last, or all ended runs when there are fewer, one at a time from the one that ended first to the one that ended last, each through all its stays to the shelf or off the line, with a rocket for each attempt at `deploy-prod` that passed and a thumbs up for each approved attempt (PLAY-034); it shall then start again.
- [x] **PLAY-042**: A stay in a replay shall last 1.35 seconds for each minute it really lasted, but at least 1.6 and at most 13 seconds.
- [x] **PLAY-043**: While a run is replayed, the shelf shall hold the up to 15 runs with the outcome `shipped` that ended last before that run started.
- [x] **PLAY-044**: While the floor replays, the viewer shall be able to pause it, go on with it, go to any moment of the whole loop, and set its speed to half, one, two or four times.
- [x] **PLAY-052**: The runs of a replay shall stay the same until its loop ends, and the next loop shall take the runs that ended last by then.
- [x] **PLAY-045**: When a run is open and the viewer has not chosen the replay, the floor shall be live.
- [x] **PLAY-046**: When the viewer chooses live or replay, or pauses a replay, goes on with it, goes to a moment of it or changes its speed, the floor shall stay with live or the replay until the viewer chooses the other or loads the page again.
- [x] **PLAY-047**: While the viewer's system asks for reduced motion, a replay shall start paused, a crate shall be shown at each stay it would travel through but change place without a way in between, and no rocket shall be launched.
- [x] **PLAY-048**: While no run has ended, there shall be no replay, and the viewer's choice of it shall change nothing; while there are no runs, the line and the shelf shall be empty.
- [x] **PLAY-049**: While the made-up day is chosen, its files shall count as sent at the moment they are shown, and the floor shall change to the replay only when the viewer chooses it.

## Truth

- [x] **PLAY-050**: Playback shall give a crate no place, state or movement that does not follow from the run's record in a file, other than its way between two places.
- [x] **PLAY-051**: The same runs, the same earlier state and the same time shall always give the same places, states and movements.
