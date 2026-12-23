# How the intro is made

- `scene.py`: the computer, desk and dusk, built and filmed in Blender. `blender -b -P scene.py -- <folder> 0:138:160 none 1600 48` films the wide shot; add `tall` and use 900 wide for phones. The frames become `public/intro/desk-wide.mp4` and `desk-tall.mp4` (30 a second), and the first frame of each its `.jpg`.
- `score.py`: writes the music (120 bpm, D major) and places every sound on the film's own times. The result, limited to a safe peak, is `public/intro/intro.mp3`. It expects the recordings below in `snd/`.
- The film itself is `src/intro/film.ts`, and `src/intro/shot.ts` puts it on the glass with the same camera sums as `scene.py`. Change one, change both.

## Who recorded what

The music, wind, whooshes, bells and the screen's wake-up tone are made in code. The recordings are all CC0:

- Keyboard: "Mechanical keyboard typing (slow, individual keys)" by mccreery, freesound.org/s/509171
- Pops, chimes, errors, plucks: Kenney Interface Sounds, github.com/Calinou/kenney-interface-sounds
- Impact, latch, coins: Kenney packs, github.com/zuujis-cc0/opengameart-kenney-sound-effect
- Whip: JW_Audio, freesound.org/s/838766. Mouse click: Pixeliota, freesound.org/s/678248. Switch: Kenney UI Audio.
