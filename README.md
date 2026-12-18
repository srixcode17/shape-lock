# G0008 – Shape Lock

**Game ID:** `G0008`  
**Title:** Shape Lock

## Description

Arrange falling shapes to reproduce a target pattern.

Built on a `1280 × 720` HTML5 Canvas with a `10 × 16` game board, **Shape Lock** locks each fallen shape permanently into place with no line clearing. Players guide and rotate falling geometric shapes (`I`, `O`, `T`, `L`, `Z`) into dedicated Lock Zones before the `02:00` countdown timer expires.

## Genre & Difficulty

- **Genre:** Geometric Falling-Block Pattern Puzzle
- **Difficulty:** Hard

## Technologies Used

- **HTML5 Canvas** (`1280 × 720` fixed internal resolution)
- **CSS** (responsive 16:9 viewport scaling and centered stage framing)
- **JavaScript** (single `requestAnimationFrame` loop, 2D Canvas rendering, collision detection, and input handling)

## Game Objective

Reproduce the pattern(s) shown in the right-side **TARGET PATTERN / TARGET PATTERNS** panel inside the marked Lock Zone(s) on the main board:

- Every required target cell must be occupied by a locked block.
- Every cell inside a Lock Zone designated as empty must remain unoccupied.
- Locked blocks are permanent; misplaced blocks display a coral `×` indicator and remain on the board until you restart the level.

## Controls

### Keyboard Controls

| Key | Action |
| --- | --- |
| `←` (Left Arrow) | Move falling shape left (hold for auto-repeat) |
| `→` (Right Arrow) | Move falling shape right (hold for auto-repeat) |
| `↑` (Up Arrow) | Rotate falling shape 90° clockwise (with wall-kick adjustments) |
| `↓` (Down Arrow) | Soft drop (accelerate downward fall) |
| `Space` | Hard drop directly onto the lowest valid position and lock immediately |

### Mouse Controls (Canvas Buttons)

- **PAUSE / RESUME:** Freeze or resume active gameplay and the countdown timer.
- **RESTART / RESTART LEVEL 2:** Reset the current level's board and timer (`02:00`). Restarting Level 1 resets the score to `0000`; restarting Level 2 restores the score carried into Level 2 (`levelStartScore`).

## Levels

### Level 1 – Pattern Formation
- **Board Target:** One centered `5 × 4` **LOCK ZONE** (`columns 2–6`, `rows 12–15`) requiring a `12`-cell symmetrical pattern (`8` empty-required cells).
- **Pieces:** Drawn from a shuffled 5-shape bag (`I`, `O`, `T`, `L`, `Z`) with the upcoming piece shown in **NEXT SHAPE**. Unneeded pieces can be staged in the side columns outside the Lock Zone.
- **Timer:** `02:00` countdown.

### Level 2 – Dual Pattern Challenge
- **Board Targets:** Two simultaneous `4 × 4` target zones—**ZONE A** (`columns 0–3`, `rows 12–15`) and **ZONE B** (`columns 6–9`, `rows 12–15`)—each requiring `8` target cells (`16` target cells total). Both zones show independent status indicators (`✓` / `×` / open ring).
- **Piece Sequence:** Deterministic 4-piece sequence (`I → O → I → T`) with no cycling.
- **Dynamic Hazard (Sentinel):** A `2`-cell-wide **Sentinel** patrols horizontally along `row 7`. Its left anchor moves between `column 0` and `column 8` (and back), allowing the `2`-cell-wide Sentinel to cover all columns `0–9` along `row 7`. If the falling piece collides with the Sentinel (or drops across its path), `50` points are deducted (clamped at `≥ 0`) and that exact same piece respawns at the top without advancing the sequence.
- **Timer:** `02:00` countdown.

## Scoring System

- **Correct Target Cell Placement:** `+100` points per block locked into a required target cell (updated immediately on the **SCORE** HUD).
- **Level 1 Completion Bonus:** `+500` points.
- **Level 2 Completion Bonus:** `+800` points (total score carries forward from Level 1 when advancing via **NEXT: LEVEL 2**).
- **Sentinel Hit Penalty (Level 2):** `-50` points (minimum score `0`).

## Win & Game Over Conditions

### Win Conditions
- **Level 1 Complete (`TARGET LOCKED!`):** All `12` required cells in `LOCK ZONE` are filled with `0` misplaced blocks. Grants access to **NEXT: LEVEL 2** or **REPLAY LEVEL 1**.
- **Level 2 Complete (`DUAL LOCK VICTORY!`):** Both `ZONE A` (`8/8`, `0` misplaced) and `ZONE B` (`8/8`, `0` misplaced) are completed simultaneously. Offers **PLAY FROM LEVEL 1** and **REPLAY LEVEL 2**.

### Lose / Retry Conditions
- **Game Over — Time Expired:** The `02:00` countdown timer reaches `00:00` before the level's target pattern(s) are completed. Stops the timer and disables controls, showing a **RESTART** button.
- **Game Over — Top Limit Reached:** Locked blocks reach the top spawn area and prevent the next piece from spawning safely. Stops the timer and disables controls, showing a **RESTART** button.
- **Puzzle Incomplete — Out of Pieces (Level 2):** All `4` pieces in the Level 2 sequence lock without completing both `ZONE A` and `ZONE B`, presenting **RESTART LEVEL 2**.

## How to Launch

1. Locate `index.html` in the `Shape-lock-G0008` project folder.
2. **Direct launch:** Open `index.html` directly in a modern desktop web browser (for example by double-clicking `index.html`); the project uses static HTML, CSS, and JavaScript with no build step or external dependencies.
3. **Optional local server:** If preferred, serve the project folder with any local static HTTP server and open the served URL in your browser.

## Project Files

- `index.html` — Page shell and `1280 × 720` `<canvas>` setup
- `style.css` — Responsive 16:9 canvas centering and outer backdrop styling
- `game.js` — Game loop, rendering, levels, Sentinel hazard, scoring, timer, and input handling
- `README.md` — Project documentation
- ## Project Documentation Index

This section provides quick access to the supporting documentation for G0008 – Shape Lock.

- [Controls Guide](CONTROLS.md)
- [Gameplay Guide](GAMEPLAY.md)
- [Scoring System](SCORING.md)
- [Level Design](LEVELS.md)
- [Testing Guide](TESTING.md)
- [Technology Stack](TECHNOLOGY.md)
- [Project Structure](PROJECT_STRUCTURE.md)
- [Troubleshooting Guide](TROUBLESHOOTING.md)
- [Achievement System](ACHIEVEMENTS.md)
- [Game Rules](GAME_RULES.md)
- [Changelog](CHANGELOG.md)
- [Installation Guide](INSTALLATION.md)
- [Contribution Guide](CONTRIBUTING.md)
