# Scene Specs

Prefix `SCENE`. Design: [scene-design.md](scene-design.md).

## The line

- [x] **SCENE-001**: The scene shall draw the places of PLAY-001 along one belt, the first of them in a row at the back from left to right and the others in a row at the front from right to left, joined by a bend, with the shelf where the belt ends. The row at the back shall have half of the places, and one more than the other where their number is odd; but where a gate would then stand in another row than the step it goes back to, it shall have one place more than that, or else one fewer, if this brings the two into one row.
- [x] **SCENE-002**: Each machine and barrier shall be drawn as the design's table of the line describes it, every barrier in the same way, and the machine of a step the table does not name as its general machine.
- [x] **SCENE-003**: While a crate in the state `working` is at a machine and the floor is known to be current (PLAY-032), that machine shall move unless the guided walk is paused (SCENE-039), and no other machine shall, except in a show (SCENE-050).
- [x] **SCENE-004**: While a crate in the state `waiting` is at a barrier, the barrier shall be down with its lamp lit; otherwise it shall be up with its lamp dark.
- [x] **SCENE-005**: While a crate in the state `failed` is at `gate`, the scanner's light shall be red.
- [x] **SCENE-006**: When a crate goes back from the first gate on the line to the step that gate goes back to (FEED-015), and both stand in one row, it shall ride the return rail, and when it goes back between any other places, it shall be carried in an arc above the line. Where there are no two such places, there shall be no rail.
- [x] **SCENE-007**: When playback launches the rocket (PLAY-027), the scene shall show it leaving the pad, and a rocket shall stand there again ten seconds later at the latest.
- [x] **SCENE-008**: When playback marks a crate as leaving the line (PLAY-030), the scene shall lift it off the line until it is out of sight.
- [x] **SCENE-060**: When the places, their order, a name, the gate or its way back changes (PLAY-071), the next picture the scene draws shall be of the new line, with no machine, barrier, name, person or rail of the old one, and the memory of the graphics chip that these took shall be given back. A chosen step that is still on the line shall stay in view as SCENE-037 says, and a camera the viewer has moved shall stay as SCENE-034 says.

## People

- [x] **SCENE-009**: The scene shall show the same figure of a person at each place where a person always is (PLAY-008) and at each place where one is needed (PLAY-009), and at no other place; each reviewer at `preview` shall be a box on wheels with an antenna and a lit visor.
- [x] **SCENE-018**: While a person is needed at a place (PLAY-009), the figure there shall have a hand raised and, unless SCENE-036 applies, wave it, also while the floor is not known to be current (PLAY-032); otherwise its hands shall be down.
- [x] **SCENE-019**: While playback shows a thumbs up (PLAY-034), the scene shall, except where SCENE-026 applies, show a hand with its thumb up above that place, turned to the viewer: with an open eye on it when Andrei reviewed the change, with a closed eye when he did not, and with neither when this is unknown.
- [x] **SCENE-025**: While the belt before the place of a thumbs up (SCENE-019) is inside the part of the picture that the board leaves free, the thumbs up shall be wholly inside that part, wherever the camera is: between the board's header and its footer, between the sides of the screen, and, on a screen at least as high as it is wide, above the panel of a chosen run, above that of the guided walk and above "How it works" while they are open. And, from half a second after it appears until half a second before its four seconds are over (PLAY-034), it shall be at least twice as high as a crate, or as large as fits in that part where that is less.
- [x] **SCENE-026**: Where the part of the picture that the board leaves free (SCENE-025) is less than 60 CSS pixels high, the scene shall show no thumbs up, wherever the camera is.

## Crates

- [x] **SCENE-010**: Each crate shall show its ticket's identifier on its top and its front.
- [x] **SCENE-011**: Each crate shall have its project's color, which shall be the same for all crates of the project and shall not change while the page is open.
- [x] **SCENE-012**: While the page has runs of eight projects or fewer, no two projects shall have the same color.
- [x] **SCENE-013**: No project's color shall be the amber or the red the scene uses as signals.
- [x] **SCENE-014**: While a crate's state is `waiting` or `asking`, it shall glow amber, and while its state is `stopped` or `failed`, or it is going back after a failed attempt, it shall glow red.
- [x] **SCENE-015**: A crate of a must-stop run shall carry two red bands and a flag, wherever it is shown.
- [x] **SCENE-016**: While a crate's state is `stopped`, it shall shake, unless the viewer's system asks for reduced motion.
- [x] **SCENE-017**: While a crate's state is `asking`, it shall carry a question mark above it.

## Names

- [x] **SCENE-020**: Each place shall have its name below it, and each crate on the line its ticket's identifier above it.
- [x] **SCENE-021**: No two names in the scene shall overlap.
- [x] **SCENE-022**: If there is no room for every name, then the scene shall show that of the chosen step first, then those of crates, then those of places where a crate is, then the others; and while a step is chosen, the scene shall not show another place's name where it would stand on that step's machine or barrier or within 48 pixels above it. Of the names that one of the board's buttons lying over the picture, or the hint of BOARD-086, would cover, even in part, the scene shall show only that of a chosen step.
- [x] **SCENE-023**: The name of each place where a person always is (PLAY-008) shall carry a small sign of a person and have the blue of the figure's jacket as its background, which no other name has.
- [x] **SCENE-024**: While a thumbs up is shown (SCENE-019), the scene shall leave out, whatever SCENE-022 says, the name of each place that would stand in front of it and the identifier of each crate that would stand in front of the middle of the hand, where the eye is.

## The camera

- [x] **SCENE-030**: While no run and no step is chosen, the viewer has not moved the camera and the guided walk is not at a stop (SCENE-039), the camera shall show the whole line on a screen at least as wide as it is high, and on any other screen the part of the line around the crate whose run changed last by the times in its record, or in a replay the run being replayed. Where there is no such crate, it shall show on such a screen the part where the line begins: the beginning of the belt, and the machine and the name of the first place; on such a screen at least 375 CSS pixels wide and 660 high, with text at its usual size, also the name of the last place, where the line ends, where neither name is longer than 16 characters.
- [x] **SCENE-031**: The viewer shall be able to turn the camera, move it closer and move it away, by mouse and by touch, and shall not be able to move it below the floor or so far that the floor is out of view.
- [x] **SCENE-032**: While a run is chosen and its crate is on the line or the shelf, the camera shall follow that crate, and shall keep the angle and the distance the viewer gives it.
- [x] **SCENE-033**: When a chosen run or step is let go and nothing else is chosen, or a chosen run's crate is not shown, the camera shall go back to what SCENE-030 describes.
- [x] **SCENE-034**: When the viewer has moved the camera while no run and no step is chosen, the camera shall stay as the viewer left it until a run or a step is chosen or let go, or the guided walk comes to a stop or its end or is left (SCENE-039).
- [x] **SCENE-058**: When the viewer first turns the camera, moves it closer or moves it away after the page was loaded, the scene shall report this to the board; a click or a tap (SCENE-035) and movements the camera makes by itself shall not count.
- [x] **SCENE-035**: When the viewer clicks or taps a crate (SCENE-056), the scene shall report its run as chosen (BOARD-020), and when the viewer clicks or taps a place's name, or its machine or barrier (SCENE-056), it shall report that place to the board (BOARD-004). A press on the picture that moves more than six pixels, during which a second finger touches the picture, or that is made with another button of the mouse than the main one, shall do neither.
- [x] **SCENE-056**: A point of the picture shall count as on the nearest crate there, unless before that crate lies a part of a machine or barrier whose room (the box around it that SCENE-037 shows whole) is more than half a crate's width away from the crate. Any other point shall count as on the machine or barrier whose part is the nearest there, and where there is no part, as on the one whose room is the nearest there. People, a thumbs up and what only a show brings shall not count.
- [x] **SCENE-057**: When a mouse moves over the picture with no button pressed, the pointer shall be the one for links where a click would choose a run or a step, and an open hand elsewhere.
- [x] **SCENE-036**: While the viewer's system asks for reduced motion, the camera shall change place without moving there, lamps shall glow without pulsing, a raised hand shall not wave, a thumbs up shall appear and go without moving, and there shall be no show (SCENE-050).
- [x] **SCENE-037**: When a step is chosen, also when it was chosen already, the camera shall go to it and show its machine or barrier from the front, whole and with its name, as close as the free part of the screen (SCENE-038) allows within the limits of SCENE-031, and shall keep it so when the free part changes; once the viewer turns the camera or moves it closer or away, also while it is on its way, it shall still arrive at the step but keep the angle or distance the viewer gives it, until a step or run is chosen or let go.
- [x] **SCENE-038**: The middle of the picture shall be the middle of the part of the screen that the page's header and footer, the open list of steps and an open panel of a step, a run or the guided walk, and on a screen at least as high as it is wide also "How it works", leave free, except that on a screen where BOARD-064 hides the list, the list shall not count; and the whole line of SCENE-030, the shelf included, shall lie within that part as far as the limits of SCENE-031 allow.
- [x] **SCENE-039**: While the guided walk is at a stop (PLAY-061), the scene shall give its place the camera and the room for its name that a step chosen when the stop began would have (SCENE-022, SCENE-037), and no step shall count as chosen; at the walk's end and when it is left with nothing chosen, the camera shall go to what SCENE-030 describes, on a screen taller than wide around the walk's crate at its end. While the walk is paused, no machine shall move.

## Shows

- [x] **SCENE-050**: When a step is chosen, also when it was chosen already, and its place is free (PLAY-053), the scene shall put on the show that the design's table of shows describes for that place, from its beginning. The show shall be over at least two and less than three seconds after the choice, and its movement shall begin between 0.4 and 0.8 seconds after the choice. When it is over, the machine or barrier shall stand as it did before.
- [x] **SCENE-051**: When the step is let go, another step or a run is chosen, or the place is no longer free, a show shall be over at once. A place that becomes free after its step was chosen shall get no show until the step is chosen again.
- [x] **SCENE-052**: While a show is on, a cone of white light shall stand over its place, and as soon as it is over the cone and everything the show added shall be gone; the machine's own parts may take up to half a second more to come to rest.
- [x] **SCENE-053**: In a show the scene shall leave the lamp of the machine or barrier as it is without a show, the barrier up, the rocket on its pad without a flame and the figure's hands down, and shall add no crate; nothing the show lights up shall have the amber or the red of the signals (SCENE-013), except that the welding at `build` has its sparks and its light, which shall not flash more than three times in a second.
- [x] **SCENE-054**: A show shall take the same time by the viewer's clock whether the floor is live, has lost the factory, or replays at any speed or is paused, and also when frames are slow or the page is hidden meanwhile. It shall not move the camera, change the room for which SCENE-037 places it, or change which names are shown or what a click or tap does; and everything that moves in it shall stay within half a crate's width of that room.
- [x] **SCENE-055**: Seen from the direction in which the camera shows a chosen step (SCENE-037), no part of the machine at `gate` shall hide more than two thirds of the sheet of light at any moment of its show, nor more than half of the front and the top of a crate that stands first at `gate`.

## Staying smooth

- [x] **SCENE-040**: When frames have taken more than 24 milliseconds on average over two seconds, the scene shall give up the next of these that it still has, in this order: resolution above one pixel per CSS pixel, the glow around lights, shadows.
- [x] **SCENE-041**: The scene shall not take back anything it gave up under SCENE-040 while the page is open.
- [x] **SCENE-042**: While the page is hidden or the flat view is shown (BOARD-087), the scene shall draw no frame, and shall show none of its names; when the scene is shown again, its first frame shall show the floor of that moment, with the camera where the viewer left it or where SCENE-030 or SCENE-037 would have it by then.
- [x] **SCENE-043**: If the browser cannot draw in 3D when the page opens, or loses the ability later, then the scene shall report that it cannot draw and shall leave the board working.
