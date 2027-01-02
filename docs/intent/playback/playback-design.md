---
parent: high-level-design
prefix: PLAY
---

# Playback

## Context and Design Philosophy

Playback decides what the floor shows at each moment. It turns runs into crates with a place and a state, moves them when the runs move, and replays old runs when there is nothing new. The picture and the words both read from it.

It is a calculation without a clock, a screen or 3D of its own: given the runs, what it showed before and the time, it says what to show now. That makes the page's truthfulness something a test can check.

## Places

The places follow from the line the feed passes on: the machine of each step in the line's order, and right after it the barrier of its approval, if it has one. After them comes the shelf. Today that makes ten places: `intake`, `change-order`, the intent barrier, `build`, `gate`, `deploy-dev`, `preview`, the behavior barrier, `deploy-prod`, `check-and-record`. Steps that run at the same time stand one after the other, because a run's record names one step at a time.

Everything that shows a moment gets the line with it, so that the picture, the boxes and the words are never of two different lines.

An open run's crate stands where its record says:

| Status | Place | State |
|---|---|---|
| `running` | The machine of its step | working |
| `waiting-approval` | The barrier after the machine of its step | waiting |
| `waiting-answer` | The machine of its step | asking |
| `stopped` | The machine of its step | stopped |

Should an approval be waited for in a step that has no barrier on the line, as in a run from before the line changed, the crate waits at that step's machine.

A project may leave out steps. Its crates pass the machines of those steps without stopping.

A person always stands at every barrier, because the factory's description says that Andrei approves there. On the page's own line, which stands in for a missing description, nobody does.

A person is needed, for as long as it lasts, wherever a crate waits, asks or has stopped.

Crates that share a place queue behind it in the order they arrived there.

A place is free for a show when nothing on the floor is at it, passes it or has just happened there. It is not free while a crate stands at it or queues for it, while one travels from it, to it or past it by belt, rail or air, or while one leaves the line from it. It is not free either while a thumbs up stands above it, nor is `deploy-prod` during the ten seconds after a launch. A queue takes room too: its third crate stands so near the place before that this place is no longer free. The scene and the board both ask playback, so that the picture and the drawing cannot disagree.

## The past of a run

From a run's attempts at steps and the times Andrei was needed, playback makes a list of stays: a place, a state, and from when to when. An attempt at a step with a barrier in which an approval was asked for becomes two stays: at the machine until the request was shown to Andrei, and at the barrier until he dealt with it. The record does not say when the approval was first asked for, so the time a request lay unseen is counted as work at the machine.

A question put to Andrei and a stop that needed him become stays too, at the machine of their step: asking or stopped, from when he was shown it until he dealt with it. If work went on around it, the crate works, asks, and works again.

While a run waits, the file does not say since when. The start of that stay and the end of the work before it are then unknown, and nothing is made up for them.

A step that the line no longer has keeps its stays, because they happened and the words tell of them. But they have no place: the crate goes from the stay before to the one after, and nobody sees an approval given there. A run that has ended and has no stay with a place is on the shelf if it shipped, and otherwise only in words. There is nothing of it to replay or to walk along.

An approval that was given before it was shown leaves no stay at the barrier; the crate only passes it. Times that overlap, which happens because GitHub's clock is not the factory's, are cut so that no stay ends before it begins.

An attempt that passed and in which an approval was asked for is an approved one, also when the approval was given before it was shown. The last approval in it says whether Andrei reviewed the change. An attempt that did not pass is never an approved one, because the file cannot tell an approval that came to nothing from one that was refused.

A failed attempt ends its stay as failed, and before its crate goes back it stands there for a second as failed, on top of the time its stay has. A gate that failed three times is three failed stays, with a stay at the build before each.

## Live

When the page opens, every crate is put where its run is. Nothing travels, because nothing just happened.

When a new file says that a run has moved, its crate travels from where it was shown to where it is now, through every stay in between and in the order they happened. Each stay on the way takes one second, the way to it included. If more than eight stays lie in between, they share eight seconds. The last way, to where the run is now, takes two. A crate that is still on its way when the next file arrives goes on from where it is.

A run that has ended goes through its stays in the same way and then off the line. The floor stays live until every crate has reached its end and no thumbs up stands any more, however long ago the run ended. A page that had lost the factory therefore still shows how a run went on, and only then replays.

If the page was hidden for more than a minute, everything is put in place as when it opens, also what is new or has ended. Only the thumbs up for approvals that were given meanwhile are shown then, at each place the one of the attempt that ended last. The floor stays live until they are gone, and a replay then begins at its start. If the viewer has chosen the replay, it goes on and none is shown.

When a file brings other places, or the same in another order, the old ways lead past machines that are gone. Everything is then put in place as after a minute hidden, and a replay begins anew, paused or not and as fast as it was. When only a name, an explanation, the gate or a way back is different, nothing moves for it.

When the feed has lost the factory, nobody knows whether work goes on. The crates stay where they were last known to be, and their time stands still.

- **Going back.** A crate whose run returns to an earlier step is carried back to it above the line.
- **Shipping to production.** When an attempt at `deploy-prod` passes, the rocket leaves. It leaves once for each such attempt, and while the floor is live not for one that was already past when the page opened.
- **Approved.** When a crate goes on from an approved attempt, a thumbs up stands above the place of the approval for four seconds, once for each attempt, and in the guided walk when § The guided walk says. It says that Andrei reviewed the change, that he did not, or that this is unknown. While the floor is live there is none for an approval that was already past when the page opened. If a second approval falls at the same place within the four seconds, its thumbs up takes the place of the first.
- **Shipped.** The crate goes to the shelf. The shelf holds the 15 runs that shipped last.
- **Rejected, abandoned or reverted.** The crate is lifted off the line and is gone. It is never put on the shelf.

A run that is new to the file enters at the first place, even when it is already further on, and travels to its place. One that ended a minute ago or longer does not travel. It began and ended while the page had lost the factory, and only the thumbs up for its approvals are shown.

Of a run that is new to the file and is not travelling, only what was approved after the file before was sent counts as missed. What is older was not missed: a file can bring back an old run, as the made-up day does when it starts over.

## Replay

When no run is open, none has ended within the last minute by the viewer's clock, no crate is still on its way to its end and no thumbs up of the live floor stands, the floor replays. It shows the five runs that ended last, one after another from the oldest to the newest, and starts again. Runs that end meanwhile join at the next start.

A replay is shortened: each minute of a stay becomes 1.35 seconds, but no stay is shorter than 1.6 seconds or longer than 13. The order of the stays and their states are never changed. The rocket and the thumbs up run on the replay's own time, so they stand still while it is paused and are shorter when it is fast. The shelf shows what had shipped before the run being replayed.

The viewer can pause, go to any moment and change the speed to half, two or four times.

As soon as a run is open, the floor goes back to live. The guided walk comes before both live and replay while it is on (§ The guided walk). The crates are then where they would have been without the replay, and the one that just started enters the line. The viewer can also choose replay or live, and whoever pauses a replay or uses its other controls has chosen it too. A replay the viewer chose goes on when a run opens, and the page says that something is happening now.

When the viewer's system asks for less motion, a replay starts paused, crates are shown at one place after another without travelling, and the rocket does not fly. A thumbs up is still shown, because it tells something.

As long as no run has ended there is nothing to replay, also while runs are open. The floor is then live, and choosing the replay does nothing, neither then nor when a run ends later. If there are no runs at all, the line is empty. If the viewer chose live and no run is open, only the shelf has crates.

The made-up day is shown as live, as if each of its files had just been sent. Its runs can be replayed too, but only when the viewer chooses that.

## The guided walk

The walk is for a visitor who has never heard of the factory. It takes the run that shipped last at the moment it is started and leads its crate once along the line, from place to place in their order. It stays with that run as its record was then, and with the line as it was then, whatever a later file says, except that it drops the title when the factory holds it back.

A real run is seldom tidy: it fails, goes back, asks, stops. Told in full it would take minutes and bury the story, so the walk leaves the returns and the interruptions out of the picture. It is the one place where the floor shows less than the record holds. For the words, playback says of each place whether the run ever stood there, how often it went back from there, and which approval is recorded there. It also says whether that approval's thumbs up has appeared yet, so that the words can come with it.

A stop lasts seven seconds, and eight where there is more to see or to read: at every barrier, at `deploy-prod`, where the run went back from, and where it never stood. The crate arrives within two seconds. It waits at a barrier and is worked on at a machine. In the middle of a stop at a barrier it goes on, and the thumbs up appears if an approval is recorded there; in the middle of the stop at `deploy-prod` it goes on, and the rocket leaves. So both are seen while the camera is still there. The crate is then ahead of the walk for a moment and waits at its next place.

Where the run never stood, the crate is not shown standing. It stays at the last place it stood at and passes this one on its way.

While the walk is on, the floor is neither live nor in a replay. The live floor is kept up to date behind it, as behind a replay, and a replay stands still, paused or not, as it was. When the walk is left, the floor goes on with whichever of the two it would show without the walk.

The walk has a time of its own, which stands still while the viewer has paused it or the page is hidden. After the last stop the crate goes to the shelf, and the walk stays at its end until it is left or started again. Started again, it takes the run that shipped last by then.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| Showing a move | Travel through every stay that was missed | Go straight to the new place | A gate that failed and passed between two files would never be seen. |
| When the page opens | Crates are in place | Replay how each got there | Someone who glances at the floor wants to know how things are. |
| One run at a time in a replay | Yes | As they overlapped in time | A visitor can follow one crate. Runs seldom overlapped, and the gaps between them are long. |
| Time in a replay | Shortened within limits | True proportions | A deploy to dev takes four seconds and an approval can take a day. In true proportion one of them cannot be seen. |
| When the thumbs up is shown | When the crate goes on | At the time of the approval in the record | The page hears of an approval seconds after it was given, and often only with the next step under way. |
| What was missed while the page was hidden or had lost the factory | A thumbs up is always shown, a rocket only when its crate still travels | Neither; both | Andrei approves outside this page and comes back to it afterwards, so without this he would seldom see the answer to his own approval. That a change has shipped is still to be seen: its crate is on the shelf. |
| Which run the walk follows | The one that shipped last | A made-up example | The production page shows nothing that did not happen. A made-up run would always be tidy, but a visitor could not trust the rest of the page. |
| Returns in the walk | Told in words | Shown, as in a replay | A run that was sent back five times would take several minutes, and the visitor would lose the order of the steps. |
| Steps that run at the same time | One after the other on the line | A belt that forks | A run's record names one step at a time, so no crate could be shown in both branches. The words say that the steps run together. |
| A stay at a step that is gone | Keep it in the words, without a place | Keep a place for it on the line; leave it out everywhere | A machine for a step the factory no longer has would say that it still has it. Leaving it out of the words would hide what the record holds. |
| The line changes while the page is open | Put everything in place | Let the crates travel on | A way from or to a place that is gone cannot be drawn, and the line changes once in months. |
| How long a stay at a barrier is | From when Andrei was shown the request | Guess when it was asked for | A guess would be shown as if it were known. |

## Open Questions & Future Decisions

### Deferred

- **When an approval was first asked for.** The factory would have to record it. The replay would then show the whole wait at the barrier.

## Relies on

- Runs come complete, checked and in the format's names, with the state of the feed (`feed` § What it accepts, § What it says). Pinned in `src/playback/playback.test.ts`.
- The line: its steps in their order, the approval of each, and whether it is the page's own (`feed` § The line, FEED-015, FEED-040). Pinned in `src/playback/playback.test.ts`.
- That an open run is at a step of the line (`feed` § The line, FEED-011). Pinned in `src/feed/feed.test.ts`.
- Whether a change was reviewed (`feed` § What it accepts, FEED-016). Pinned in `src/playback/playback.test.ts`.
- What each status means (`andreizimin/software-factory-andrei`, `conductor` § Steps, § Run status and outcome, RUN-001, RUN-004, RUN-005). Pinned in `src/playback/playback.test.ts` through the feed's sample.
- A step-in's times are when a request was shown to Andrei and when he dealt with it (`andreizimin/software-factory-andrei`, `run-record` § Step-ins, REC-020, REC-022). Pinned in the same way.

- How far apart the places and the crates of a queue are drawn, which decides from which crate on a queue takes the room of the place before (`scene` § The line). Pinned in `src/playback/playback.test.ts`.

## References

- HLD § The picture is the record; § Something to watch when nothing is running; Key Design Decisions *The page works out the movement*, *The line comes from the factory's description*; tenet *True over lively*.
