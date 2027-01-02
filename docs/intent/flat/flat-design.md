# Flat Design

Prefix `FLAT`. Specs: [flat-specs.md](flat-specs.md).

## Context and Design Philosophy

The flat floor is the line as a plain drawing: boxes joined by arrows. It shows the same moment as the scene, for someone who wants to see the order of the steps, or how one ticket fared at each of them, without looking around in a picture.

It draws nothing that `playback` does not give, and says it in the words of the board. Nothing in it moves, so it can be read calmly and by every browser. A ticket that goes on is simply in the next box.

## What a box shows

There is a box for each place, in the order of the line (`playback` § Places), and one for what has shipped. A box has the place's number and name, a small drawing of its machine at rest, and the tickets that are there. An arrow leads from each box to the next. One more leads from the gate back to the step right before it, where that is the one it sends changes back to, as Build is today. Should other steps stand between the two, an arrow would have to go around them, and the gate's box says "Goes back to" and the name instead. A ticket that a person or the reviewers sent back from elsewhere says so in words, in the box it left.

The approvals are boxes with another outline, and wherever a person always decides the box says "A person decides here". A gate says "Checks that must pass". Steps that run at the same time say "At the same time as" and name each other.

A ticket has its project's color, its identifier and its state:

| On the floor | In words |
|---|---|
| Being worked on | "Working" |
| Before a barrier | "Waiting for Andrei" |
| Asking | "Waiting for an answer from Andrei" |
| Stopped | "Stopped, needs Andrei" |
| Failed | "Did not pass" |
| On its way from the place before | "On its way here" |
| Sent back | "Sent back here" |
| Leaving the line | How its run ended, as in the list of tickets |

A ticket on its way is already in the box it goes to, after those that are there. Those that need Andrei and those that did not pass have a ground of their own besides the words.

The box "Shipped" has the five that arrived last, and no words beside their identifiers, because its name says it.

A thumbs up stands in the box of its place as long as it does in the scene, with the ticket's identifier and how the approval ended.

## A chosen run

While a run is chosen, each box says how it stood there, in the words its panel has for the last of its stays at that place. The place where it is now says "Now" and its state. A place it has not come to says "Not reached", and one it went past says "Did not stop here". Where it was sent back, the box says how often. The arrows it went over are marked.

This is the whole record, also in a replay, as in the run's panel.

## Choosing

A ticket in a box and the name of a box are buttons. They choose the run or the step as the board's lists do.

When something is chosen, or the guided walk comes to a stop, the page is scrolled so that the box it is about is in sight above or beside the open panel. Where the box is higher than the room there is, its beginning is in sight. A ticket that only goes on scrolls nothing, because the viewer may be reading.

## Two arrangements

Where there is room, the places stand in rows of at most five, as few and as even as possible, each read from left to right, with an arrow from the end of each to the beginning of the next. Today these are two rows of five. No row ends between two boxes that an arrow back joins, so that arrow is always short. Otherwise all boxes stand in one column. The room is measured where the boxes stand, beside an open panel, and in the size of the text, so large text gets the column too.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| How it is drawn | As parts of the page | One drawing with text in it | Text in the page wraps, grows with the viewer's setting, and can be chosen with a keyboard and read by a screen reader. |
| A longer line | More rows | Longer rows | With more than five in a row, the boxes are too narrow for their words on a small laptop. |
| The next row | Read from left to right, like the first | From right to left, as the line bends in the scene | People read a diagram like text. The arrow between the rows says where it goes on. |
| A ticket on its way | In the box it goes to | On the arrow | An arrow on a phone has no room for words, and the way takes two seconds. |
| Steps that run at the same time | One after the other, and said in words | Boxes side by side on two arrows; the reviewers as boxes of their own | No steps of the factory do so today, and a ticket could only be shown in one of them. The reviewers do, and their count stands with the ticket. |
| Which picture of a chosen run | Its whole record | The moment of the replay | The box and the run's panel are read together and have to say the same. |

## Relies on

- The places in their order, their names, which are barriers, the gate with its way back, and what runs alongside (`playback` § Places, PLAY-001). Pinned in `src/flat/flat.test.ts`.
- Where every ticket is and in which state, what has shipped and when a thumbs up is shown (`playback` § Places, § Live, § Replay, PLAY-001, PLAY-008, PLAY-034). Pinned in `src/flat/flat.test.ts`.
- What happened to a run at each place, and how often it was sent back from there (`playback` § The guided walk, PLAY-061, PLAY-065). Pinned in `src/flat/flat.test.ts`.
- The words for how a stay and an approval ended (`board` § Choosing a run, § The list of tickets, BOARD-012, BOARD-023, BOARD-025, BOARD-027, BOARD-079). Pinned in `src/flat/flat.test.ts`.
- The drawings of the machines (`board` § Choosing a step, BOARD-068). Pinned in `e2e/flat.spec.ts`.
- What is chosen, and where the board's panels and buttons leave room (`board` § The page, BOARD-087, BOARD-088). Pinned in `e2e/flat.spec.ts`.
- Each project's color (`scene` § Crates). Unpinned.

## References

- HLD § The same floor, laid flat; § The picture is the record; tenets *True over lively*, *Understood at a glance over complete*.
