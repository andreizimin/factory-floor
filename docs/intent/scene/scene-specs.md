# Scene Specs

Prefix `SCENE`. Design: [scene-design.md](scene-design.md).

## The line

- [x] **SCENE-001**: The scene shall draw the ten places of PLAY-001 along one belt, with those from `intake` to `gate` in a row at the back from left to right and the others in a row at the front from right to left, joined by a bend, and the shelf where the belt ends.
- [x] **SCENE-002**: Each machine and barrier shall be drawn as the design's table of the line describes it.
- [x] **SCENE-003**: While a crate in the state `working` is at a machine and the floor is known to be current (PLAY-032), that machine shall move, and no other machine shall.
- [x] **SCENE-004**: While a crate in the state `waiting` is at a barrier, the barrier shall be down with its lamp lit; otherwise it shall be up with its lamp dark.
- [x] **SCENE-005**: While a crate in the state `failed` is at `gate`, the scanner's light shall be red.
- [x] **SCENE-006**: When a crate goes back from `gate` to `build`, it shall ride the return rail, and when it goes back between any other places, it shall be carried in an arc above the line.
- [x] **SCENE-007**: When playback launches the rocket (PLAY-027), the scene shall show it leaving the pad, and a rocket shall stand there again ten seconds later at the latest.
- [x] **SCENE-008**: When playback marks a crate as leaving the line (PLAY-030), the scene shall lift it off the line until it is out of sight.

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
- [x] **SCENE-022**: If there is no room for every name, then the scene shall show that of the chosen step first, then those of crates, then those of places where a crate is, then the others; and while a step is chosen, the scene shall not show another place's name where it would stand on that step's machine or barrier or within 48 pixels above it.

## The camera

- [x] **SCENE-030**: While no run and no step is chosen and the viewer has not moved the camera, the camera shall show the whole line on a screen at least as wide as it is high, and on any other screen the part of the line around the crate whose run changed last by the times in its record, or in a replay the run being replayed.
- [x] **SCENE-031**: The viewer shall be able to turn the camera, move it closer and move it away, by mouse and by touch, and shall not be able to move it below the floor or so far that the floor is out of view.
- [x] **SCENE-032**: While a run is chosen and its crate is on the line or the shelf, the camera shall follow that crate, and shall keep the angle and the distance the viewer gives it.
- [x] **SCENE-033**: When a chosen run or step is let go and nothing else is chosen, or a chosen run's crate is not shown, the camera shall go back to what SCENE-030 describes.
- [x] **SCENE-034**: When the viewer has moved the camera while no run and no step is chosen, the camera shall stay as the viewer left it until a run or a step is chosen or let go.
- [x] **SCENE-035**: When the viewer clicks or taps a crate, the scene shall report its run as chosen (BOARD-020), and when the viewer clicks or taps a place's name, it shall report that place to the board (BOARD-004); a press that moves more than six pixels shall do neither.
- [x] **SCENE-036**: While the viewer's system asks for reduced motion, the camera shall change place without moving there, and lamps shall glow without pulsing.
- [x] **SCENE-037**: When a step is chosen, also when it was chosen already, the camera shall go to it and show its machine or barrier from the front, whole and with its name, as close as the free part of the screen (SCENE-038) allows within the limits of SCENE-031, and shall keep it so when the free part changes; once the viewer turns the camera or moves it closer or away, also while it is on its way, it shall still arrive at the step but keep the angle or distance the viewer gives it, until a step or run is chosen or let go.
- [x] **SCENE-038**: The middle of the picture shall be the middle of the part of the screen that the page's header and footer, the open list of steps and an open panel of a step or run leave free, except that on a screen where BOARD-064 hides the list, the list shall not count; and the whole line of SCENE-030, the shelf included, shall lie within that part as far as the limits of SCENE-031 allow.

## Staying smooth

- [x] **SCENE-040**: When frames have taken more than 24 milliseconds on average over two seconds, the scene shall give up the next of these that it still has, in this order: resolution above one pixel per CSS pixel, the glow around lights, shadows.
- [x] **SCENE-041**: The scene shall not take back anything it gave up under SCENE-040 while the page is open.
- [x] **SCENE-042**: While the page is hidden, the scene shall draw no frame.
- [x] **SCENE-043**: If the browser cannot draw in 3D when the page opens, or loses the ability later, then the scene shall report that it cannot draw and shall leave the board working.
