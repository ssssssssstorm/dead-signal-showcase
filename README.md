# DEAD SIGNAL: graphics showcase (step 1)

A top-down 3/4 survival game set in a modern post-apocalypse: a virus has turned people and animals into monsters, and there is no fuel and no internet. The target platform is **Yandex Games** (HTML5, Android first).

This repository holds **the visual showcase for client approval**. The world, characters, items, UI and lighting are done, with a short playable slice. The full game will be built in the next step.

**Ideas author:** Дмитрий Стародымов

## Run
Open `index.html` in a browser. There is no build step and there are no dependencies.

| URL flag | What it does |
|---|---|
| `?lang=en` / `?lang=ru` | Interface language (it can also be switched in the menu or settings) |
| `?play` | Skip the main menu |
| `?demo` | Scripted autopilot tour |
| `?record` | Deterministic mode used to capture the trailer |
| `?touch` | Force the mobile touch controls |

## Controls
- **Desktop:** WASD to move, Shift to run, E to interact, Space or left mouse button to use the held item, 1–7 to pick the held item (bat, pistol, rifle, rod, watering can, feed, medkit; press the medkit key again to use it), I for inventory, J for the journal, B for the bestiary, Esc to close.
- **Mobile:** joystick, an E button and an attack button.

## What is in the showcase
- **World:**
  - A village at dusk.
  - Dynamic lighting: a flickering campfire, lit windows, lanterns, a burning barrel, fireflies and a moon reflection.
  - An enterable lodge whose roof fades when you walk in, with loot inside.
  - A cave entrance, a road with wrecked cars, a pond with a pier, and fishing.
  - A farm with tomatoes and cabbages, a cow, a dog and a cat.
  - A trader stall.
- **Characters:** player, civilian (quest giver), trader, bandit and two survivors at the fire.
  - Hand-pixelled at art resolution (`js/pixel_humans.js`): faces with eyes, brows, hair, beards, masks and skin shading; front, back and side views (side mirrored for left).
  - The held item is drawn in the hands, and every item has its own animation: bat (wind-up, swing arc, follow-through), pistol (aim, flash, recoil, ejected shell), rifle (two-handed, 3-round burst), rod (cast, bob, reel), watering can (tilt, drops), feed (throw), medkit (bandage, +HP), empty hands (punch).
  - Idle, walk, run, hurt, death (lying with a blood pool) and sitting.
- **Hits and deaths:** enemies flash white and recoil 1 px; monsters topple backwards, animals roll belly-up, humans fall.
- **Animals:** wolf, bear, tiger, boar, cow, dog, cat.
- **Monsters:** zombie, two-legged mutant, four-legged mutant, and a boss. Each has idle, walk and attack animations.
- **Items:** 30 icons in 4 rarity tiers: Common, Uncommon, Rare, Very rare.
- **UI:**
  - HUD with objectives, a clock with pause/play/fast, HP, coins, ammo and quick slots.
  - Inventory.
  - Quest journal with all 20 quests and a delete button.
  - Trader window with a trader budget.
  - Bestiary.
  - Settings: sound, language, reset progress.
  - Welcome sign.
  - Main menu with a Start/Continue button and the author credit.
- **Audio:** procedural WebAudio ambience (wind, fire, water, crickets, music pad) and sound effects.

## Pixel-density levels (`?px=`)

Honest pixel art at several densities, with the same framing (480×270 world units on screen). Any `?px=` without `?style=` opens the pixel build; `?px=1` equals `?style=pixel`.

| URL | Level | Art buffer at 1080p | Screen scale |
|---|---|---|---|
| *(none)* / `?px=1` | 1: chunky (current) | 480×270 | ×4 |
| `?px=2` | 2 | 640×360 | ×3 |
| `?px=3` | 3 | 960×540 | ×2 |
| `?px=4` (`?px=5` alias) | 4: fine, native 1:1 | 1920×1080 | ×1 |

A 1280×720 (×1.5) level was tried and dropped: at 1080p, ×1.5 nearest-neighbour makes pixels alternate between 1 and 2 screen pixels wide.

At levels 2–4 the art is re-pixelled for the grid instead of being scaled up:
- vector sprites are reduced straight onto the finer grid, and ink lines stay 1 art px;
- flat fills get pixel clusters (grain, specks); roofs get wood grain and knots, and foliage gets small leaf clusters;
- humans keep their per-item animations: a 4× EPX master is reduced to the level grid, outlines are thinned back to 1 px, cloth and hair get ramp shading, and faces are redrawn at the level's density;
- ground grass blades, pebbles and dirt are scaled to the grid (generated in chunks at level 4);
- light stays stepped, with finer bands and dithered glow edges.

Code: `js/pxlevels.js` (plus `PXL`/`PXD` in `js/util.js`).

## Style variants (`?style=`)

The same scene can be rendered in several art styles. **The default (no parameter) is variant B, smooth 2D**, chosen by the client; the pixel-art version stays available at `?style=pixel` (unchanged) together with the `?px=` levels.

| URL parameter | Variant | What it does |
|---|---|---|
| `?style=pixel` | Pixel art (former default) | 3 px per world unit, 4× upscale, limited palette |
| `?style=hd` | A: HD pixel | 2× art resolution (scale2x humans, 5 px/unit bakes), 150-colour palette, finer light bands, thinner UI frames |
| *(none)* / `?style=smooth` | **B: smooth 2D (default)** | Full-resolution anti-aliased vector art, clean dark outlines, smooth light/glow, rounded UI with Rubik font |
| `?style=paint` | C: painterly | Smooth art with soft outlines, Kuwahara brush filter + canvas texture on every sprite and the ground, colour grade and grain |
| `?style=cine` | D: cinematic | Smooth art + long shadows cast from the campfire, ground mist, bloom, tilt-shift depth of field, teal/orange grade, vignette |

### Variant B details

- Humans are drawn as vector art in `js/smooth_humans.js`, driven by the same pose tables as the pixel humans (`HUM.T` in `js/pixel_humans.js`). All 4 directions; idle (with blinking), walk, run, hurt, death (sit → fall → blood pool), sitting.
- Expressive faces: eyes with iris, pupil, highlights and lids; brows and mouths by mood (player determined, trader smirk, bandit scowl, survivors smile or soft); hurt `> <` face.
- Per-item held animations match the selected item: bat and spiked-bat swing with a trail, pistol aim with muzzle flash and recoil, rifle two-hand burst, rod cast, bob and reel, watering-can tilt with drops, feed throw, medkit heal with a plus sign, punch.
- Frames are baked lazily on first use (4 px per unit) to keep boot fast and memory low on Android.

### Mobile performance (style B)

- All smooth-style canvases are GPU canvases (no `willReadFrequently`, which forces software canvases on iOS Safari and Android Chrome). The world is drawn straight into the screen canvas; there is no extra full-screen copy.
- The canvas backing store is the internal render size (about 1 MP on phones, about 1.8× DPR on an iPhone), and CSS scales it to the screen.
- Adaptive resolution: if frames average more than 21 ms, the pixel budget drops (down to 30%); it climbs back when there is headroom. A drop that doesn't speed things up (a 30 Hz cap such as iOS Low Power Mode) is undone. `?res=0.5` pins the budget.
- Lights and halos come from cached gradient sprites, so no gradients are built per frame. The light map renders at 1/4 resolution. Glow is added directly onto the frame. Ground shadows are drawn as one batched path. Image filtering is bilinear on phones.
- Bloom: a 1/8-resolution bright-pass canvas, refreshed every 2nd frame without `ctx.filter`, shown as a CSS layer with `mix-blend-mode: screen`, so the compositor does the full-screen blend.
- `?fps=1` shows an FPS meter: FPS, frame time, JS time per frame, internal resolution and the adaptive scale.

Code: `STYLE` in `js/util.js`, style hooks in `js/style.js`, UI skins in `css/ui_pixel.css` / `css/ui_smooth.css`. Rubik font: SIL OFL (`fonts/OFL-Rubik.txt`).

## Tech
- Plain JavaScript and Canvas 2D, with no engine and no dependencies.
- Every sprite is drawn in code at startup and cached into canvases. There are no external image or audio assets (the only third-party file is the pixel font).
- The whole build is about 0.8 MB (about half of that is the font).

### Pixel-art pipeline (`js/pixel.js`, `js/render.js`)
- The world is rendered into a **low-res buffer** (about 480×270 on a 1080p screen, 1 art pixel per world unit) and upscaled to the screen with **nearest-neighbor integer scaling** (4× on 1080p, 3× on most phones).
- At boot every code-drawn sprite is **pixelized**: it is supersampled 4× on the target pixel grid and each pixel takes a representative (non-blended) colour, so there is no anti-aliasing.
- A **palette** (about 84 colours for the world, plus the exact colours of the hand-pixelled humans) (median cut plus anchor colours) is built from the art itself. Every sprite, icon and the ground are quantized to it, with a 1 px dark outline and a top-left rim light on sprites.
- Grass gets pixel tufts and clusters; the camp clearing is pixel-painted dirt (clustered tones, ragged grass edge, pebbles, cracks); leafy canopies get a scalloped leaf-clump pattern.
- Humans skip the downsampling step: they are drawn pixel by pixel with exact colours, which are added to the palette.
- Lighting is a darkness overlay plus warm light pools. Both the lightmap and the glow pass are **banded into stepped rings**, so light reads as pixel art too.
- The ambient colour follows the in-game time of day.
- The UI uses 9-slice pixel frames generated in code and the **Tiny5** pixel font, which has full Cyrillic (SIL Open Font License, see `fonts/OFL-Tiny5.txt`).

| Folder | Contents |
|---|---|
| `js/` | Game, art (`art_*.js`; `art_camp.js` holds the camp set dressing), pixelization and render code |
| `css/` | UI styles |
| `fonts/` | Tiny5 pixel font and its licence |
| `dev/` | Art sheets used during development |
