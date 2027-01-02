# Flat Specs

Prefix `FLAT`. Design: [flat-design.md](flat-design.md).

## What a box shows

- [x] **FLAT-001**: The flat view shall show one box for each place of PLAY-001, in that order, with the place's name (as in the list of steps, BOARD-060), its number in that order and the drawing of its machine or barrier at rest (BOARD-068), and after them a box "Shipped"; an arrow shall lead from each box to the next. Where the place right before a gate is the machine of the step it goes back to (FEED-015), an arrow shall lead back from the gate's box to that one; where it goes back to a step further away, its box shall say "Goes back to" and that step's name.
- [x] **FLAT-002**: The box of every place where a person always decides (PLAY-008) shall say "A person decides here"; the barriers' boxes shall also have another outline than the others; the box of a gate shall say "Checks that must pass"; and the box of a step that runs alongside others (FEED-015) shall say "At the same time as" and their names.
- [x] **FLAT-003**: Each crate that playback has at a place, on a way or leaving the line shall be shown as a ticket in one box: at a place, in that place's box; on a way between places, in the box it goes to; on its way to the shelf, in "Shipped"; and while it leaves the line, in the box it leaves from. Tickets in one box shall stand in the order of their queue, those on a way last.
- [x] **FLAT-004**: Each ticket in a box shall show its project's color, its identifier and its state in the words of the design's table, and, where BOARD-079 would add it to the list, how many of the reviewers are done. A ticket that waits for Andrei, asks or has stopped, and one that did not pass, shall be told apart from the others by words and by color, never by color alone.
- [x] **FLAT-005**: The box "Shipped" shall show the five crates on the shelf whose runs ended last, the latest first, by color and identifier, and any that is on its way there before them.
- [x] **FLAT-006**: While playback shows a thumbs up at a place (PLAY-034), that place's box shall show a thumbs up with the ticket's identifier and how the approval ended, in the words of BOARD-027.

## A chosen run

- [x] **FLAT-007**: While a run is chosen, the box of each place shall show how that run stands there by its record: how its last stay there ended, in the words of BOARD-023, BOARD-025 and BOARD-027, with "Now" and the state's words of FLAT-004 for its present one; for an approval recorded there without a stay, how that ended; "Not reached" where neither it nor any later place has a stay; and "Did not stop here" otherwise. A box from which the run went back to an earlier place shall also say how often (PLAY-065). The boxes shall show this also in a replay, whatever its moment, as the run's panel does.
- [x] **FLAT-008**: While a run is chosen, each arrow over which it went forward shall be marked, whether it stopped at both ends or not, and an arrow back from a gate if the run went back from that gate; the run's ticket shall be marked in its box.

## On the page

- [x] **FLAT-009**: When the viewer chooses a ticket in the flat view, that run shall be chosen as if in the list of tickets (BOARD-020, BOARD-021), and when the viewer chooses a box's name, that step as if in the list of steps (BOARD-061); the box of a chosen step shall be marked. Both shall work with the keyboard.
- [x] **FLAT-010**: Where the flat view is at least 40 rem wide, the boxes of the places shall stand in rows of at most five, each read from left to right, with an arrow from the end of each row to the beginning of the next, and "Shipped" shall stand under the last; otherwise all shall stand in one column from top to bottom. No row shall end between two boxes that an arrow back joins (FLAT-001). Of the arrangements that keep to this, it shall be one with the fewest rows; of these, one in which the longest and the shortest row differ least; and of these, the one whose first rows are the longest.
- [x] **FLAT-011**: On every screen at least 360 CSS pixels wide, with text at up to twice its usual size, no text in the flat view shall be cut off or lie over another, and nothing shall make the page scroll sideways.
- [x] **FLAT-012**: When a run or a step is chosen, or the guided walk comes to a stop, the page shall scroll so that the box of the step, of the run's present place or of the stop, or for a run that has ended "Shipped" or the box of its last stay that has a place (PLAY-070), is in sight, clear of the header, the buttons over the page and the open panel, on every upright screen at least 360 CSS pixels wide and 640 high and every sideways screen at least 1024 wide and 640 high, with text at its usual size. A change in the runs alone shall not scroll the page.
- [x] **FLAT-013**: Nothing in the flat view shall move or flash by itself, other than the drawing in a step's panel (BOARD-068).
- [x] **FLAT-014**: The flat view shall show the crates, thumbs up and people that playback gives for the same moment as the board's words, live, in a replay and in the guided walk, and no other.
