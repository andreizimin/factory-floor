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
- Every run has every part the format names, with statuses, outcomes and kinds the page knows, and times that are times. An open run is at a step of the line (§ The line). Where it or an ended run was before, the line need not have any more.
- It was made no earlier than the file already in use. Two copies of the file can arrive out of order through the content network.

Four parts may be missing, because the factory's versions differ in whether they send them:

- **The factory's description of itself**, `factory` (§ The line).
- **Whether Andrei reviewed a change he approved**, `reviewed`, on an approval: true or false.
- **The review under way**, `review`, on a run: when it began, `startedAt`, how many reviewers it has, `of`, and how many of them are done, `done`. It is null while nobody reviews the run.
- **The tokens a run used**, `tokens`, on a run: one whole number, for all of its work together.

When one of them is missing or holds something else, the file is still used, and the page treats what that part would have told as unknown. A review that cannot be used counts as none: a count of reviewers that does not add up is worse than no count. The same goes for tokens that are not a whole number of at least 0.

Parts the page does not know are ignored. A file that fails any check is refused as a whole, because a floor with one run left out would look complete and be wrong.

## The line

The line is what the factory's description says about its steps: their order, and for each its name, what it does, the approval at its end with its name and explanation, whether it is a gate, the step that a gate sends a change back to, and the steps that run at the same time. Two steps do that when they wait for the same one.

A description is used only as a whole. It needs at least one step, and every step needs an identifier of its own, a name and an explanation, as does every approval a name and an explanation. What only adds to the picture, the gate, the way back and what runs alongside, is left out where it makes no sense.

Otherwise, and until the first file is there, the feed passes on the page's own line: today's eight steps and two approvals, in the factory's words. It says that this is the page's own, because the page does not know then where Andrei decides.

An open run at a step that the line does not have cannot be shown. Left out it would be missing, and anywhere else it would be in the wrong place. So its file is refused.

## What it says

With the runs, the feed passes on the line of the file in use, and says which of these holds:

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

On every address other than production and on a developer's machine, the feed can take its files from a made-up busy day instead: a prepared series of public files, each with its moment, that together contain every situation the high-level design lists. They hold the factory's description as it is today, approvals given after a review, without one, and without a word about it, and a review under way from its first reviewer to its last. Some of its ended runs have tokens and some have none. They pass the same checks and take the same way through the page as real ones, so what is previewed is what the real page would do.

With `line=longer` in the page's address, that day's line has twelve steps and three approvals, and two of the steps run at the same time. With `line=shorter` it has seven steps, and one ended run was at the step that is gone. The address of production has no such effect.

After its last file the made-up day starts again. Switching it on or off drops everything on the floor, and the page goes on as if it had just been opened.

The build for production leaves the made-up day out altogether.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| How often to ask | Every five seconds | Every second; every 30 seconds | With the factory's sending and the two seconds of caching, five keeps a change within the ten seconds the page aims for. Each second would cost battery for nothing. |
| A file with one bad run | Refuse the file | Leave the run out | A missing crate cannot be seen to be missing. |
| A `reviewed`, a `review` or `tokens` that cannot be used | Take it as missing | Refuse the file | Without them the floor shows less, but nothing false. Refusing would take the runs away because of a part that only adds to what is shown. |
| A description with one faulty step | The page's own line in its place | Leave the step out; refuse the file | A line with a step missing looks complete and is wrong. The runs are still right, and nearly always the page's own line fits them. |
| An open run at a step the line lacks | Refuse the file | Show the run at the step before | The run is not there. An older step in the record of a run only leaves a gap in what it has been through. |
| Where the longer and the shorter line are tried | In the address, on the made-up day | A button; a step in the day itself | A button would be there for everyone who looks at a preview, and the day would show a step that the factory does not have. |
| Where the made-up day enters | As files, at the feed | As states, at the picture | The whole page is then exercised by it. |

## Relies on

- The file's format, its parts and its guarantee to hold the whole picture (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-001, FLOOR-002, FLOOR-003, FLOOR-006, FLOOR-007). Pinned in `src/feed/feed.test.ts` with a file made by the factory's own code and kept as a sample.
- The steps in their order, with names, explanations, approvals, gate, ways back and what runs alongside, from the factory's description of itself (`andreizimin/software-factory-andrei`, `shape` § Steps, SHAPE-002; `floor` § The public file, FLOOR-014). Pinned in `src/feed/feed.test.ts` with the description in a file the factory sent, kept as a sample.
- That an approval says with `reviewed` whether Andrei looked at the change. The name is this page's proposal to the factory, which does not define it yet. Unpinned: under another name every approval would count as unknown.
- What the review under way holds, and that it is null while there is none (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-018). Pinned in `src/feed/feed.test.ts` with a file the factory sent while a review was under way, kept as a sample.
- That a run says with `tokens` how many it used. The name is this page's proposal to the factory, which does not send it yet. Unpinned: under another name the page would show no tokens.
- The names of statuses and outcomes (`andreizimin/software-factory-andrei`, `conductor` § Steps, § Run status and outcome, RUN-001, RUN-004, RUN-005). To be pinned by the same sample.
- The address of the file, for how long copies of it are kept, and what is answered when there is none (`hosting` § The run data). Pinned in `e2e/live.spec.ts`.

## References

- HLD § The picture is the record; § The page asks for the file; § Every page but production can show every situation; § The line comes from the factory's description.
