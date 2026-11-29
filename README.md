# Brainiac Arcade (`cenCel`)

> **"Outsmart the Machine."**  
> *Five Games. One Algorithm. Zero Mercy.*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status: Planning & Scaffolding](https://img.shields.io/badge/Status-Planning%20%26%20Design-orange.svg)](#implementation-roadmap)
[![Target: 100% Offline Kiosk](https://img.shields.io/badge/Deployment-100%25%20Offline%20Kiosk-brightgreen.svg)](#kiosk--hardware-constraints)

---

## 1. Project Overview

**Brainiac Arcade** is an educational arcade kiosk cabinet that *plays you back*. Designed for high-footfall department stalls, exhibitions, and university open days, it disguises deep computer science education inside bite-sized, competitive, fast-paced arcade puzzles.

A visitor approaches the cabinet, plays a 60–90 second puzzle game, and tries to achieve the best possible score. At the end of the round, the cabinet reveals the twist: **the player has just benchmarked their human intuition against a classical computer science algorithm.** 

The machine plays its own optimal solution side-by-side with the player's run, highlighting in real time why the machine found the shortest route, packed the highest value, or avoided dead ends—turning abstract algorithmic theory into a tangible, memorable spectacle in seconds.

---

## 2. Core Games & The Algorithmic Reveal

Each game maps a familiar arcade trope to an algorithmic paradigm:

| Game | Metaphor & Gameplay | Underlying Algorithm | Complexity | Signature Reveal |
|---|---|---|---|---|
| **Cyber Maze Rush** | Navigate a neon car through a glitching city grid before reboot | **BFS** (Rookie/Pro) / **A\*** (Brainiac) | $\mathcal{O}(V + E)$ | **Ghost Car Replay:** Split-track replay displaying the expanding BFS frontier vs player's path and wrong turns. |
| **Greedy Goblins** | Loot vault items into a limited-capacity satchel without exceeding weight | **0/1 Knapsack (Dynamic Programming)** | $\mathcal{O}(nW)$ | **The Goblin Audit:** Animated greedy heuristic getting trapped vs full DP table memoization. |
| **Glitch Tiles** | 8-puzzle / 15-puzzle sliding tiles back to numerical order | **A\* Search / IDA\*** (Manhattan Distance) | $\mathcal{O}(b^d)$ | **Debug Mode:** Tile-by-tile $f = g + h$ heuristic heatmaps revealing the optimal sliding sequence. |
| **Courier Chaos** | Deliver parcels across cities with fuel running out in one closed tour | **Bitmask Dynamic Programming (TSP)** | $\mathcal{O}(2^n \cdot n^2)$ | **Route Radar:** Subsets sweep visualising evaluated sub-paths collapsing into the true shortest Hamiltonian cycle. |
| **Backtrack Attack** | Place royal queens on a grid under attack such that none threaten each other | **Depth-First Search with Backtracking (N-Queens)** | $\mathcal{O}(N!)$ | **Undo Master:** Column-by-column placement with audible conflicts and dramatic 400ms recursive retreat steps. |

### Difficulty Tiers
- **Rookie (Easy):** Winnable in 60–90s by first-timers, gentle constraints, forgiving scoring.
- **Pro (Medium):** Balanced human vs. algorithm contest.
- **Brainiac (Hard):** Algorithm almost always triumphs; human victory demands exceptional precision.

### Game Modes
- **Quick Play:** Single-game challenge (~2–3 minutes total cycle time).
- **The Brainiac Gauntlet:** Consecutive 5-game marathon with an aggregated grand score.
- **Brain Duel (v1.1 Roadmap):** Head-to-head split-screen two-player competition.

---

## 3. UI/UX Metaphor & Design System

Operating in bright, fluorescent exhibition halls creates severe screen glare, making dark interfaces unreadable. Brainiac Arcade implements a bespoke, high-contrast **Light Linux-Desktop Aesthetic**:

- **Color Palette:**
  - Canvas: Cool Paper (`#F4F5F7`) with a subtle 24px dot grid (`#D6DAE1`).
  - Panels: Clean elevated White surfaces (`#FFFFFF`) with crisp borders (`#CFD5DD`).
  - Text: Deep Ink (`#0E141B`) for body readability; Slate (`#5A6472`) for metadata.
  - Signature Accents: Cyan (`#007A87`) for **YOU** / Player; Gold (`#A36B00`) for **THE ALGORITHM**; Magenta (`#B81D65`) for alerts/conflicts.
- **Typography:**
  - Display / Arcade Headings: `Silkscreen` (Pixel DNA without body-text illegibility).
  - UI / Body: `IBM Plex Sans`.
  - Terminals / Metrics: `JetBrains Mono`.
  - *All fonts bundled locally as WOFF2 for offline use.*
- **Window Management & Motion:**
  - OS-style top bar (station clock, breadcrumb, audio/kiosk status).
  - Launch dock with active game cards.
  - Tiling terminal windows for code/algorithm step reveals.

---

## 4. Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Host Runtime: Node 20 + Fastify (127.0.0.1:4173)            │
│  ├─ Static SPA Server (Vite production bundle)               │
│  ├─ /api/scores    → Write-through score submission          │
│  ├─ /api/admin/*   → PIN-guarded Control Room management     │
│  └─ /api/health    → Hardware heartbeat & diagnostic status  │
│               │                                             │
│               ▼                                             │
│   brainiac.db (SQLite with WAL mode) + Local CSV Backups    │
└─────────────────────────────────────────────────────────────┘
              ▲
              │ HTTP (Local loopback)
┌─────────────┴───────────────┐
│ Chromium / Edge Kiosk Mode  │  (Fullscreen, hardware-accelerated 2D)
│ - React 18 + TypeScript     │
│ - Canvas 2D Game Loops      │
│ - Zustand Domain Stores     │
│ - Framer Motion Transitions │
└─────────────────────────────┘
```

### Key Engineering Decisions
1. **100% Offline Runtime:** Zero external API calls, bundled assets, embedded web fonts, and no cloud dependencies (`NFR-014`).
2. **Deterministic 60 FPS Canvas 2D:** Avoids heavy 3D engine overhead and WebGL driver fragility on varied kiosk laptops (`D-10`).
3. **Pluggable `GameModule` Interface:** Shared contract (`init`, `start`, `update`, `finish`) isolating game logic from the shell UI (`FR-014`).
4. **Crash-Resilient State & Persistence:** SQLite WAL mode ensures transactional durability across sudden power cuts; client-side `localStorage` queue buffers scores if the server process bounces (`FR-032`, `FR-050`).
5. **Control Room (Admin Portal):** Hidden triple-key gesture + PIN authentication (`FR-040`) allowing staff to redact leaderboard abuse, clear test data, and export CSV logs.
6. **Volunteer Operator Ergonomics:** One-chord emergency reset (`Ctrl+Shift+R`) to attract screen without wiping leaderboard state (`FR-052`).

---

## 5. Repository Structure

```
cenCel/
├── planning/                      # Master architectural specs & requirements
│   ├── 01-vision-and-scope.md     # Vision, constraints, audience, and scope
│   ├── 02-requirements.md         # MoSCoW functional & non-functional criteria
│   ├── 03-games-and-algorithms.md # Math, rules, heuristics, and reveal logic
│   ├── 04-workflow-and-flows.md   # State machines and transition diagrams
│   ├── 05-ui-design-system.md     # Design tokens, color system, and motion
│   ├── 06-screen-specs.md         # ASCII wireframes and layout blueprints
│   ├── 07-content-and-copy.md     # Locked strings, copy deck, and captions
│   ├── 08-technical-architecture.md # Process model, schemas, and GameModule
│   ├── 09-build-plan.md           # 9 phase gates, milestones, and deliverables
│   ├── 10-testing-and-qa.md       # Oracles, unit tests, and kiosk soak tests
│   ├── 11-event-day-runbook.md    # Hardware checklist, setup, and incident SOP
│   └── 12-risks-decisions-questions.md # Risk matrix and architectural decisions
├── src/                           # Frontend application source (Phase 0+)
│   ├── design/                    # CSS tokens, typography, motion curves
│   ├── shell/                     # Desktop windowing, dock, top panel, router
│   ├── screens/                   # Attract, Register, Mode, Reveal, Leaderboard
│   ├── games/                     # 5 game implementations implementing GameModule
│   └── data/                      # Local store, persistence, API client
├── server/                        # Fastify backend, SQLite migrations, admin API
└── tests/                         # Algorithmic oracle verifications & E2E tests
```

---

## 6. Implementation Roadmap

The project follows a 9-phase gated release cycle outlined in `planning/09-build-plan.md`:

- [ ] **Phase 0 — Foundations:** Project scaffolding, strict TypeScript configs, design tokens, and basic window shell.
- [ ] **Phase 1 — Design Kit:** Living component kitchen sink, Silkscreen/Plex/JetBrains typography, and Framer Motion primitives.
- [ ] **Phase 2 — Session Flow:** Attract loop, player registration, mode selection, and SQLite write-through.
- [ ] **Phase 3 — Cyber Maze Rush & Reveal (End-to-End Milestone):** First full game loop with BFS generation, Canvas 2D engine, and Ghost Car Replay.
- [ ] **Phase 4 — Four Remaining Games:** Implementation of Greedy Goblins, Glitch Tiles, Courier Chaos, and Backtrack Attack with algorithmic oracles.
- [ ] **Phase 5 — Boards, Results & Gauntlet:** Hall of Brainiacs, Grand Brainiac aggregate leaderboard, and Gauntlet interstitial flow.
- [ ] **Phase 6 — Control Room:** Volunteer admin portal, PIN lock, score redaction, and local CSV exports.
- [ ] **Phase 7 — Hardening & Kiosk Mode:** 6-hour headless soak test, Edge/Chromium kiosk lockdown scripts, and abrupt power-loss verification.
- [ ] **Phase 8 — Rehearsal & Freeze:** Event-day runbook validation with non-technical volunteers and `v1.0.0` release tag.

---

## 7. Development & Operations

### Prerequisites
- Node.js 20+ LTS
- Windows 10/11 or Linux kiosk target machine

### Development Commands *(Once Scaffolding Begins)*
```bash
# Install dependencies
npm install

# Start local dev server (Frontend + Fastify backend)
npm run dev

# Run algorithmic correctness oracles & unit tests
npm run test

# Type-check and lint
npm run check
```

---

## 8. License

Internal Department Stall Project / Open Academic Exhibition. Distributed under the MIT License.
