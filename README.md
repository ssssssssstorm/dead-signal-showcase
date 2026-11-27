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
- **Desktop:** WASD to move, Shift to run, E to interact, Space or left mouse button to attack, 1–5 for quick slots, I for inventory, J for the journal, B for the bestiary, Esc to close.
- **Mobile:** joystick, an E button and an attack button.

## What is in the showcase
- **World:**
  - A village at dusk.
  - Dynamic lighting: a flickering campfire, lit windows, lanterns, a burning barrel, fireflies and a moon reflection.
  - An enterable lodge whose roof fades when you walk in, with loot inside.
  - A cave entrance, a road with wrecked cars, a pond with a pier, and fishing.
  - A farm with tomatoes and cabbages, a cow, a dog and a cat.
  - A trader stall.
- **Characters:** player, civilian (quest giver), trader, bandit.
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

## Tech
- Plain JavaScript and Canvas 2D, with no engine.
- Every sprite is drawn in code at startup and cached into canvases. There are no external image or audio assets.
- The whole build is about 0.3 MB.
- Lighting works like this:
  - A half-resolution lightmap (ambient colour plus additive lights) is multiplied over the scene.
  - Then an additive glow pass runs.
  - The ambient colour follows the in-game time of day.

| Folder | Contents |
|---|---|
| `js/` | Game and art code |
| `css/` | UI styles |
| `dev/` | Art sheets used during development |
