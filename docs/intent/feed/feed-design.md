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

Four parts may be missing, because the factory's versions differ in whether they send them:

- **The factory's description of itself**, `factory`. The page takes from its `steps` the `id` of each step whose `approval` is an object, which a list is not. Steps the page does not know are left out.
- **Whether Andrei reviewed a change he approved**, `reviewed`, on an approval: true or false.
- **The review under way**, `review`, on a run: when it began, `startedAt`, how many reviewers it has, `of`, and how many of them are done, `done`. It is null while nobody reviews the run.
- **The tokens a run used**, `tokens`, on a run: one whole number, for all of its work together.

When one of them is missing or holds something else, the file is still used, and the page treats what that part would have told as unknown. A review that cannot be used counts as none: a count of reviewers that does not add up is worse than no count. The same goes for tokens that are not a whole number of at least 0.

Parts the page does not know are ignored. A file that fails any check is refused as a whole, because a floor with one run left out would look complete and be wrong.

## What it says

With the runs, the feed passes on the steps at which Andrei approves, as the file in use names them, and says which of these holds:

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

On every address the feed can take its files from a made-up busy day instead, which the page calls the demo: public files, each with its moment, that together contain every situation the high-level design lists. They describe the factory as having its two approvals, and hold approvals given after a review, without one, and without a word about it, and a review under way from its first reviewer to its last. Some of the ended runs have tokens and some have none. They pass the same checks and take the same way through the page as real ones, so what is previewed is what the real page would do.

Every ticket in it is called DEMO and a number, and every project is invented, so that a crate, an entry of the list and a panel each say by themselves that they are not real.

The made-up day has no end. The same stories come in rounds, each under new numbers and each beginning while the tickets of the one before are still on their way, so that three to seven tickets are always open. A ticket stays in the files for ten minutes after it has ended, so that a viewer can read its panel in peace. A ticket that goes through in the demo takes a minute or two, and its record says so and has few tokens to match. Those that were over before the demo began have lengths and tokens like real ones.

Switching it on begins the made-up day anew, as if the page had just been opened with it. For the real runs, the time of the demo is as if the page had been hidden: nothing is asked for meanwhile, and when the demo is switched off, they stand where they stood, a replay goes on as it was chosen, and the page asks the factory at once. Without a connection the page then still has the last runs it knew and says how old they are.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| How often to ask | Every five seconds | Every second; every 30 seconds | With the factory's sending and the two seconds of caching, five keeps a change within the ten seconds the page aims for. Each second would cost battery for nothing. |
| A file with one bad run | Refuse the file | Leave the run out | A missing crate cannot be seen to be missing. |
| A description, a `reviewed`, a `review` or `tokens` that cannot be used | Take it as missing | Refuse the file | Without them the floor shows less, but nothing false. Refusing would take the runs away because of a part that only adds to what is shown. |
| Where the made-up day enters | As files, at the feed | As states, at the picture | The whole page is then exercised by it. |
| What the demo shows | Invented tickets | Real finished tickets replayed at speed | The replay does that already. Real tickets hold neither every situation nor many at once. |
| How the demo gets onto the page | As part of it | Loaded when it is switched on | Loading could fail, and the page would need words for that. The demo is small. |
| When the made-up day is over | It never is: new tickets keep coming | It starts again from its beginning | A new start would empty the floor and close the panel that a visitor is reading. |

## Relies on

- The file's format, its parts and its guarantee to hold the whole picture (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-001, FLOOR-002, FLOOR-003, FLOOR-006, FLOOR-007). Pinned in `src/feed/feed.test.ts` with a file made by the factory's own code and kept as a sample.
- Which steps have an approval, from the factory's description of itself (`andreizimin/software-factory-andrei`, `shape` § Steps, SHAPE-002; `floor` § The public file, FLOOR-014). Unpinned until the factory sends it and the sample can be made with it.
- That an approval says with `reviewed` whether Andrei looked at the change. The name is this page's proposal to the factory, which does not define it yet. Unpinned: under another name every approval would count as unknown.
- What the review under way holds, and that it is null while there is none (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-018). Pinned in `src/feed/feed.test.ts` with a file the factory sent while a review was under way, kept as a sample.
- That a run says with `tokens` how many it used, as one number, and null where there is no count (`andreizimin/software-factory-andrei`, `floor` § The public file, FLOOR-028). Unpinned until a sample holds it: under another name the page would show no tokens.
- That no team in Linear calls its tickets DEMO, and that no project of the factory has the name of an invented one. Unpinned: this repository is public and cannot name every project.
- The names of steps, statuses and outcomes (`andreizimin/software-factory-andrei`, `conductor` § Steps, § Run status and outcome, RUN-001, RUN-004, RUN-005). To be pinned by the same sample.
- The address of the file, for how long copies of it are kept, and what is answered when there is none (`hosting` § The run data). Pinned in `e2e/live.spec.ts`.

## References

- HLD § The picture is the record; § The page asks for the file; § A demo shows every situation.
