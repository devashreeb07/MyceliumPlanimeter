# Hyphae: The Underground Territory

A 2D HTML5 Canvas resource-management and geometric territory-tracing game set inside bioluminescent subterranean fungal groves.

---

## 1. Game Overview

**Hyphae: The Underground Territory** challenges players to pilot a mechanical **Boundary Wheel** across interconnected networks of glowing fungal filaments. Using real-time **planimeter tracing**, players enclose exact target territory areas on a structured 2D grid while managing finite energy and attempts, timing chromatic barrier cycles, and evading patrolling dormant spore dead-ends.

---

## 2. Game Description

Deep beneath the forest floor, subterranean fungal groves pulse with bioluminescent energy. As the cultivator's boundary wheel rolls across hyphae junctions, every closed loop traced calculates genuine enclosed area using discrete Green's Theorem (Shoelace formula) paired with grid-cell containment verification. As expeditions descend deeper, dormant spores awaken into patrolling hazards, chitin rock pillars block chambers, severed filaments force branching routes, and color-coded barriers cycle rapidly through **Cyan**, **Amber**, and **Red** phases.

---

## 3. Gameplay Objective

Complete all **five progressively challenging subterranean levels** by enclosing exact sequential target territory areas on each grid—without overlapping previously captured cells, enclosing blocked rock pillars, running out of energy or attempts, or letting the countdown timer expire.

---

## 4. Key Features

- **Genuine Planimeter Mathematics**: Real-time loop closure detection, Shoelace polygon area calculation, and even-odd grid-cell containment verification.
- **Five Distinct Progressive Levels**: Unique grid sizes, hyphae network topologies, blocked rock layouts, chromatic barrier timings, and sequential territory targets.
- **Chromatic Barrier Phase System**: Configurable **Cyan** (safe), **Amber** (warning / extra energy drain), and **Red** (lethal / trace-rupturing) barrier cycles, including opposing dual-channel phases in later stages.
- **Dormant Spore Dead-Ends**: Inactive sleeping spores in the tutorial level that awaken into stationary and patrolling hazards from Level 2 onward.
- **Resource & Score Management**: Energy per move, capture energy rewards, limited attempts, countdown timers, accuracy bonuses, and penalty deductions.
- **Dual Input Support**: Responsive keyboard (`WASD` / Arrow keys / `Space` / `Enter` / `R` / `Esc`) and mouse click/hover controls.
- **Procedural Audio & Particle FX**: Web Audio API synthesized sound effects (with mute toggle) and ambient subterranean spore particles, mushroom glow, capture bursts, and victory effects.
- **Local Progress Persistence**: Sequential level unlocking and per-level best scores saved via `localStorage` with a reset-progress option.

---

## 5. Five-Level Descriptions

| Level | Title | Difficulty | Grid | Targets | Key Mechanics |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **The First Connection** | Easy Tutorial | `6 × 5` | `4 → 6` | Controlled tutorial chamber; learn anchoring, loop tracing, exact area math, and non-overlapping captures while spores remain dormant. |
| **2** | **The Spore Awakening** | Hard | `7 × 5` | `4 → 6` | Introduces moving dormant spore dead-ends, cycling Red/Amber/Cyan barriers, countdown timer (`120s`), and 3 attempts. |
| **3** | **The Tangled Mycelium** | Advanced | `7 × 6` | `3 → 5 → 4` | Branching hyphae networks, severed pathways, solid chitin rock blocked cells, static + moving spores, and 3 sequential targets. |
| **4** | **The Chromatic Collapse** | Very Hard | `8 × 6` | `4 → 6 → 5` | Accelerated barrier cycles, counter-phase secondary barrier channels, compressed corridors, 3 moving spores, and `115s` timer. |
| **5** | **The Heart of the Grove** | Expert / Final | `9 × 7` | `4 → 6 → 5 → 8` | Multi-chamber vault network, 5 blocked pillars, 6 total spores, dual-channel barriers, and 4 sequential enclosures culminating in an 8-unit sanctuary. |

---

## 6. Technologies Used

- **HTML5** (`index.html` semantic structure & accessibility attributes)
- **CSS3** (`css/style.css`, `css/responsive.css` with glassmorphic HUD & responsive media queries)
- **Vanilla JavaScript (ES6 Modules)** — zero external libraries or build tools required
- **HTML5 Canvas 2D API** — `requestAnimationFrame` delta-time loop and `devicePixelRatio`-aware scaling
- **Web Audio API** — procedural sound synthesis (`js/audio.js`)
- **Web Storage API (`localStorage`)** — progression and high-score persistence (`js/storage.js`)

---

## 7. How to Play

1. **Observe the Objective**: Check the HUD for the current **Target Area** (for example, `4` units) and total captured progress.
2. **Navigate the Network**: Move your boundary wheel across glowing cyan hyphae connections to pick a starting junction.
3. **Drop Anchor (`Space` or Click Wheel)**: Activate tracing mode. A pulsing violet anchor marks your loop origin.
4. **Trace a Closed Boundary**: Move along connected hyphae edges to surround safe grid cells and return to your anchor (or any earlier node in your trail) to close the polygon.
   - Stepping backward onto your immediately previous node undoes your last edge cleanly.
5. **Time Barriers & Dodge Spores**: Watch the HUD **Barrier Phase** timer and spore patrol tracks before committing to a trace.
6. **Complete Sequential Targets**: Each captured region turns glowing emerald and cannot be counted twice. Complete every target in the level to unlock the next grove.

---

## 8. Keyboard and Mouse Controls

| Input | Action |
| :--- | :--- |
| `W` / `A` / `S` / `D` or `Arrow Keys` | Move boundary wheel along connected hyphae |
| `Space` | Drop or lift (cancel) Planimeter Trace Anchor |
| `Mouse Hover` | Highlight reachable junction nodes |
| `Left Click` (adjacent node) | Move boundary wheel to clicked connected node |
| `Left Click` (wheel node) | Toggle Trace Anchor |
| `R` | Instant restart of current level |
| `Esc` | Pause or resume gameplay |
| `Enter` | Advance to next level on Level Complete / Retry on Game Over |

---

## 9. Screenshots

| Main Menu | Level Selection |
| :---: | :---: |
| ![Main Menu](screenshots/main-menu.png) | ![Level Selection](screenshots/level-select.png) |

| Level 1: Tutorial Tracing | Level 2: Barriers & Spores |
| :---: | :---: |
| ![Level 1 Gameplay](screenshots/level-1-gameplay.png) | ![Level 2 Gameplay](screenshots/level-2-barriers-spores.png) |

| Level Complete |
| :---: |
| ![Level Complete](screenshots/level-complete.png) |

---

## 10. Game Rules

- **Valid Boundary**: Must be a closed cycle of at least 4 hyphae edges enclosing only `SAFE` (uncaptured, unblocked, unoccupied) cells.
- **No Double Counting**: Enclosing any already-captured cell is rejected and penalizes 1 attempt.
- **No Blocked or Spore Cells**: Enclosing solid chitin rock (`BLOCKED`) or spore-occupied cells is invalid.
- **Exact Area Match**: The number of enclosed cells must exactly equal the active **Target Area** in the HUD.
- **Barrier Rules**:
  - **CYAN**: Safe traversal at normal energy cost.
  - **AMBER**: Warning phase; crossing drains extra energy.
  - **RED**: Lethal barrier; attempting to cross ruptures your trace and deducts 1 attempt.
- **Failure Conditions**: Running out of **Attempts**, depleting **Energy** before completing objectives, or letting the **Countdown Timer** reach `0:00`.

---
