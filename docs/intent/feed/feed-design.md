---
parent: high-level-design
prefix: FEED
---

# Feed

## Context and Design Philosophy

The feed brings the factory's public file to the page and says how far it can be trusted. Everything the page shows comes through it, so it is the one place that knows about addresses, failed requests and formats. What it hands on is either a complete, checked set of runs or nothing.

## Asking

The page asks for the file when it opens and every five seconds after that. A request that has no answer after eight seconds is given up. The next one starts five seconds after the last one ended, so requests never pile up.

While the page is hidden, the feed does not ask. When the page is shown again, it asks at once.

## What it accepts

A file is used only if all of this holds:

- Its format is 1.
- Every run has every part the format names, with steps, statuses, outcomes and kinds the page knows, and times that are times.
- It was made no earlier than the file already in use. Two copies of the file can arrive out of order through the content network.

Parts the page does not know are ignored. A file that fails any check is refused as a whole, because a floor with one run left out would look complete and be wrong.

## What it says

With the runs, the feed says which of these holds:

| State | When | What the page has |
|---|---|---|
| `waiting` | No answer has come yet | Nothing |
| `current` | The last request brought a file that could be used, or the one already in use | The runs |
| `unreachable` | The last three requests in a row failed | The runs from before, if any |
| `not-understood` | The last file that arrived could not be used, for its format or its content | The runs from before, if any |
| `empty` | The address answers that there is no file, and there was none before | Nothing |

One or two failed requests are not reported. A phone that changes networks loses that many, and a warning that comes and goes teaches people to ignore it.

It also passes on when it last had a good answer, which is the moment up to which the runs are known to be right, and when the file was made. The page cannot tell a quiet factory from one whose sending failed, so it always shows that time.

## The made-up day

On every address other than production and on a developer's machine, the feed can take its files from a made-up busy day instead: a prepared series of public files, each with its moment, that together contain every situation the high-level design lists. They pass the same checks and take the same way through the page as real ones, so what is previewed is what the real page would do.

After its last file the made-up day starts again. Switching it on or off drops everything on the floor, and the page goes on as if it had just been opened.

The build for production leaves the made-up day out altogether.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| How often to ask | Every five seconds | Every second; every 30 seconds | With the factory's sending and the two seconds of caching, five keeps a change within the ten seconds the page aims for. Each second would cost battery for nothing. |
| A file with one bad run | Refuse the file | Leave the run out | A missing crate cannot be seen to be missing. |
| Where the made-up day enters | As files, at the feed | As states, at the picture | The whole page is then exercised by it. |

## Relies on

- The file's format, its parts and its guarantee to hold the whole picture (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-001, FLOOR-002, FLOOR-003, FLOOR-006, FLOOR-007). Pinned in `src/feed/feed.test.ts` with a file made by the factory's own code and kept as a sample.
- The names of steps, statuses and outcomes (`andreizimin/software-factory-andrei`, `conductor` § Steps, § Run status and outcome, RUN-001, RUN-004, RUN-005). To be pinned by the same sample.
- The address of the file, for how long copies of it are kept, and what is answered when there is none (`hosting` § The run data). Pinned in `e2e/live.spec.ts`.

## References

- HLD § The picture is the record; § The page asks for the file; § Every page but production can show every situation.
