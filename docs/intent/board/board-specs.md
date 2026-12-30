# Board Specs

Prefix `BOARD`. Design: [board-design.md](board-design.md).

## The page

- [x] **BOARD-001**: The page shall show the title "Factory floor", the design's sentence for visitors, a choice between Live and Replay, the list of tickets, and the line that says how things stand (BOARD-030), except for what BOARD-067 leaves out.
- [x] **BOARD-002**: While the floor replays, the page shall show controls for everything PLAY-044 lets the viewer do, except while BOARD-067 leaves them out.
- [x] **BOARD-003**: The page shall offer "How it works", which explains each of the ten places on the line in one sentence.
- [x] **BOARD-004**: When the scene reports that a place's name was clicked or tapped, the board shall choose that step as when the viewer chooses it in the list of steps (BOARD-061, BOARD-064).
- [x] **BOARD-005**: Where the page is built for a stage other than `production`, the page shall offer a switch to the made-up day and shall say, while it is on, that everything shown is made up.
- [x] **BOARD-006**: Where the page is built for a stage other than `production`, the page shall show the stage's name (HOST-004) in capitals as a marker beside its title; where it is built for `production`, it shall show no marker.
- [x] **BOARD-007**: While none of the page's runs has ended, the page shall show Replay as unavailable, to screen readers too, and keep it reachable with the keyboard; and unless the feed's state is `waiting`, it shall show "Nothing to replay yet" under the choice between Live and Replay and give these words to screen readers as the button's description.
- [x] **BOARD-008**: "How it works" shall say "A person decides here" at each place where a person always is (PLAY-008), and at no other.

## The list of tickets

- [x] **BOARD-010**: While the floor is live, the list shall hold every open run and the five runs that ended last, in this order: open runs in the state `waiting`, `asking` or `stopped`, other open runs, ended runs; and within each group the run that changed last by the times in its record first.
- [x] **BOARD-011**: While the floor replays, the list shall hold the replayed runs in the order they are played.
- [x] **BOARD-012**: Each entry of the list shall show the project's color, the ticket's identifier, the title, and, unless BOARD-016 applies, where the run is in the words of the design's table for the place and state the scene shows at that moment.
- [x] **BOARD-013**: The board shall leave out tags in square brackets at the start of a title, unless nothing else would be left.
- [x] **BOARD-014**: When a run's title is null, the board shall show "Title not public yet" in its place.
- [x] **BOARD-015**: While the floor replays and a run's turn has not come, its entry shall say "Not yet", and after its turn it shall say how the run ended.
- [x] **BOARD-016**: While playback shows a thumbs up for an approval of a run (PLAY-034) and the run's crate is not in the state `waiting`, `asking` or `stopped`, the run's entry in the list shall say how the approval ended (BOARD-027) in place of where the run is; of two approvals of the run, it shall say that of the one given last.

## Choosing a run

- [x] **BOARD-020**: When the viewer chooses an entry of the list, or the scene reports a chosen crate, that one run shall be chosen, whichever other runs its ticket has, and any other run and any step shall be let go.
- [x] **BOARD-021**: When the viewer chooses the chosen entry or crate again, closes the panel, or presses Escape and the order of BOARD-063 comes to the run, the run shall be let go.
- [x] **BOARD-022**: When the chosen run is no longer in the runs the page has, it shall be let go.
- [x] **BOARD-023**: While a run is chosen, the board shall show a panel with its ticket's title and identifier, its project, its size and its stays in order, each stay with its place, how it ended in the words of the design's table and how long it took, and the present stay with how long it has lasted; a time that is unknown (PLAY-016) shall be left out.
- [x] **BOARD-024**: While the chosen run is a must-stop change, the panel shall say so with the design's sentence.
- [x] **BOARD-025**: The panel shall give the real length of a stay, also in a replay.
- [x] **BOARD-026**: When the viewer chooses a run that the replay will play or has played, the replay shall go to the start of that run; when the chosen run is not one of the replay's, its panel shall be shown and the replay shall go on.
- [x] **BOARD-027**: Where the board says how an approval ended, it shall say "Reviewed and approved" when Andrei reviewed the change, "Approved without looking" when he did not, and "Approved" when this is unknown; but of an approval with which an attempt ended that did not pass, it shall say "Turned down" when the run ended there with the outcome `rejected`, and otherwise "Did not go on".
- [x] **BOARD-028**: When the last approval in an approved attempt (PLAY-018) was never waited for (PLAY-012), the panel shall have a line for it after the attempt's last stay, with its place, how it ended (BOARD-027) and no length.

## Choosing a step

- [x] **BOARD-060**: The page shall offer at its left edge a button "Steps" that shows and hides a list of the ten places of PLAY-001, in that order and by the names they have in the scene; the list shall be hidden when the page opens.
- [x] **BOARD-061**: When the viewer chooses a step in the list of steps, that step shall be chosen and marked in the list, to screen readers too, and any other step and any run shall be let go; when it was already chosen, it shall stay so and the board shall ask the scene to show it anew (SCENE-037). A chosen step shall stay chosen when the made-up day is switched on or off.
- [x] **BOARD-062**: While a step is chosen, the board shall show a panel with the step's name and its sentence from "How it works" (BOARD-003); when a step is chosen while "How it works" is open, "How it works" shall close.
- [x] **BOARD-063**: When the viewer closes the panel of a chosen step, the step shall be let go; and when the viewer presses Escape, the board shall do the first of these that applies: close "How it works", hide the list of steps where it lies over a panel (BOARD-064), let the chosen step or run go, hide the list of steps.
- [x] **BOARD-064**: While the screen is taller than wide or narrower than 64 rem, the list of steps shall be hidden when a step or a run is chosen in any way or "How it works" is opened, and also when the screen takes this shape while a step or a run is chosen or "How it works" is open; while it is shown it shall lie over any panel and over the footer; on any other screen it shall stay as the viewer left it and stand between the header and the footer without covering them or a panel.
- [x] **BOARD-065**: The list of steps and a step's panel shall lie within the screen and be scrollable where they do not fit, also while the scene cannot draw (SCENE-043), and the list shall never cover the button "Steps".
- [x] **BOARD-066**: When the list of steps is hidden while the keyboard's focus is in it, the focus shall go to the step's panel if a step was chosen, and to the button "Steps" otherwise; when a step is let go while the focus is in its panel, the focus shall go to that step in the list, or to the button "Steps" while the list is hidden.
- [x] **BOARD-067**: While the scene can draw, the screen is less than 30 rem high or less than 44 rem wide, and the list of steps is shown or a step is chosen, the page shall leave out the sentence for visitors, the list of tickets and the controls of a replay. With text at its usual size, live or in a replay, with the made-up day on or off, and whatever the line of BOARD-030 and the words of BOARD-007 say, the header and the footer shall then leave at least two fifths of the height free on every sideways screen at least 640 CSS pixels wide and 340 high, and the header, the footer and the step's panel together at least three tenths on every upright screen at least 360 CSS pixels wide and 550 high; and on a screen less than 30 rem high the step's panel shall show its name and its whole sentence without scrolling.
- [x] **BOARD-068**: While the scene cannot draw (SCENE-043) and a step is chosen, the step's panel shall show a flat drawing of that step's machine, which screen readers pass over. When the step is chosen, also when it was chosen already, and its place is free (PLAY-053), the drawing shall go once through the action that `scene`'s table of shows describes for that place, for at least two and less than three seconds, and then stand still; when the place is no longer free, it shall stand still at once; and while the viewer's system asks for reduced motion, it shall stand still throughout. While the scene can draw, the panel shall have no drawing.
- [x] **BOARD-069**: The drawing of BOARD-068 shall take the same room whether it moves or stands still, shall stay within it, and shall cover none of the panel's text or its close button. It shall show no lowered barrier, no lit lamp, no crate and no rocket off its pad, and shall have neither the amber nor the red that the scene uses as signals.

## How things stand

- [x] **BOARD-030**: The page shall always show one line that says how things stand, in the words of the design's table for the feed's state, live or replay, and whether a run is open.
- [x] **BOARD-031**: While the feed's state is `unreachable` or `not-understood`, the line of BOARD-030 shall say so and give the time of the file in use, whether the floor is live or replays.
- [x] **BOARD-032**: While the floor is live and the feed's state is `current`, the line of BOARD-030 shall give the time of the file in use.
- [x] **BOARD-033**: While the viewer has chosen the replay and a run is open, the line of BOARD-030 shall say that a run is in progress and offer to go to live.
- [x] **BOARD-034**: When the scene reports that it cannot draw (SCENE-043), the page shall say so in the design's words, and the list and the panel shall take the scene's place.
- [x] **BOARD-035**: The page shall give times in the viewer's time zone, with the date when it is not the viewer's present day.
- [x] **BOARD-036**: While the feed's state is `waiting`, the line of BOARD-030 shall say that the page is asking the factory.

## For everyone

- [x] **BOARD-040**: Everything the page offers, other than turning and moving the camera, shall be usable with a keyboard alone, with the focused control visibly marked.
- [x] **BOARD-041**: While the floor is live, when a crate arrives at its run's present place or state, the page shall announce it once to screen readers in the words of the design's table for that place and state, also while BOARD-016 applies, and shall announce nothing for stays it only travels through.
- [x] **BOARD-042**: While the floor replays, the page shall announce no change of place or state to screen readers.
- [x] **BOARD-043**: The page shall not scroll sideways on a screen 360 CSS pixels wide, nor when text is shown at twice its size on a screen 1280 CSS pixels wide.
- [x] **BOARD-044**: The board and the scene shall show every text that comes from the run data as plain text, and none of it shall be read as HTML.
- [x] **BOARD-045**: Text on the page shall have a contrast of at least 4.5 to 1 with its background.
- [x] **BOARD-046**: While the floor is live, when playback begins to show a thumbs up (PLAY-034), the page shall announce once to screen readers the ticket's identifier, the name of the place and how the approval ended (BOARD-027), before any arrival (BOARD-041) announced at the same moment.

## Visits

- [x] **BOARD-050**: Where the page is built for `production`, it shall count a visit with Umami when it opens, and shall send Umami nothing else about the viewer.
- [x] **BOARD-051**: The page shall store nothing in the viewer's browser.
