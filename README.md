# EBIFRY GRAND PRIX AR — Tsuruma Park Table Race

A Snap **Specs** Lens built for the **Learn AR with SPECS** hackathon.
Creator: **Kato / 果糖**

Your table becomes a miniature race venue. A 30 × 20 cm diorama of a spring park circuit, inspired by Tsuruma Park in Nagoya, sits fixed in space on the table in front of you. Four photoreal CPU *ebi-fry* (golden fried shrimp) racers slide around it for 3 laps. They pick up random items, overtake each other, and finish on a stone podium with a gold trophy. You watch from any angle by moving your head and body, and you control everything with a one-hand pinch.

> **Preview note:** No Specs device was available. Everything below was built and checked in the Lens Studio Preview (Interactive, SPECS 27 stereo). The preview has no real table detection, so the Lens uses a clearly labelled **virtual table** stand-in, as the approved design brief specifies. Real-surface detection is **not implemented**.

## What works (checked in the Lens Studio Preview)
- A virtual table (labelled "VIRTUAL TABLE (preview stand-in)") with a world-fixed 3D diorama. It has a road built from the course data, red/white kerbs, a start/finish gate, a fountain tower, a bandstand (a separate structure), cherry trees, rose beds, a pond with a bridge, a historic hall, a library-motif building and a background tower inspired by STATION Ai (no logos).
- **START** pinch → 3 · 2 · 1 · GO countdown with sound → 4 racers (P1 red, P2 blue, P3 yellow, P4 green). The batter nose faces the driving direction and the red tail faces backward (heading check `dot = 1.000`). The racers have no wheels and slide along the road.
- Per-racer pace differences, random per-race form, lateral overtaking, drift on sharp corners, sparks and crumb effects.
- 6 random items fire the moment they are picked up and change the race: Fresh-Fried Boost, Batter Barrier, Lemon Shock, Tartar Trap, Giant Ebifry and Frozen Ebifry.
- Spatial UI fixed to the diorama: lap and time board, standings panel (pinch a row to follow a racer), racer markers (pinch to select or deselect), and an info card above the selected racer showing rank, speed and item.
- FINAL LAP banner and sting, finish, results with times, a 3D podium, confetti and a fanfare. **RETRY** starts a new race.
- − / + scale steps (0.75 / 1.0 / 1.25 / 1.5), a move handle, and **RESET**. Moving and scaling work only before and after a race.

See `devpost/LEAF_RESULTS.md` for the automated LEAF test results for each done criterion.

## How to run
1. Open `Learn_AR_with_SPECS.esproj` in **Lens Studio 5.25.1** or later.
2. In the Preview panel, choose **Interactive** with the **SPECS** device.
3. The diorama is in front of you, below eye level. Look down with right-drag (or Shift), and move with WASD / Q / E. A click acts as a pinch.
4. Pinch **START**. Pinch a racer's marker or a standings row to follow that racer. Pinch it again to deselect.

## Project layout
| Path | What |
|---|---|
| `Assets/Scripts/EbifryGPMain.ts` | Main controller: race state machine, public test API |
| `Assets/Scripts/EbifryGPRaceSim.ts`, `EbifryGPItems.ts` | Race simulation and item effects |
| `Assets/Scripts/EbifryGPCourseBuilder.ts`, `EbifryGPRacerVisuals.ts` | Code-built road, kerbs and table; racers, rings, trails, FX, podium |
| `Assets/Scripts/EbifryGP*UI.ts`, `UIKitHelpers.ts` | Spatial UI (UIKit + InteractionKit) |
| `Assets/Scripts/Data/CourseData.ts` | Course centreline, item box positions, landmarks, item table |
| `Assets/Models/` | Photoreal racer, fountain, bandstand, sakura and trophy (Meshy, Blender-optimized) |
| `Assets/Textures/`, `Assets/Materials/` | CC0 PBR ground (ambientCG): asphalt, grass, paving, stone |
| `Assets/GeneratedMeshes/` | Other landmark props (Lens Studio SPECS text-to-3D) |
| `tools/blender/` | Headless Blender scripts: decimate / orient / downscale GLBs, preview renders |
| `Assets/GeneratedSFX/` | Sound effects and music (local algorithmic synthesis) |
| `Assets/Imported/Ebifry.glb` | The creator's original ebi-fry model (fallback) |
| `devpost/` | Approved design brief, LEAF results, submission documents |
| `.clad/` | CLAD build-step records (plan, assets, scripts, bootstrap, audit) |

## How it was made
Planned with the Devpost Learn **plan-lens** skill (`devpost/design-brief.md`). Built with Snap's **CLAD** agents in Claude Code through the **Lens Studio MCP** in Lens Studio 5.25.1, using **InteractionKit 4.0.0** and **UIKit 4.0.0**. Tested with **LEAF**. See `devpost/ASSETS_AND_LICENSES.md` for where every asset came from and what to disclose.

## Photoreal polish (2026-12-07)
Photoreal ebi-fry racers with real panko, a realistic fountain tower, a Sogakudo-style bandstand and sakura (Meshy, optimised to 2–6k tris). Also new: CC0 PBR asphalt with white lines, grass, paving and a stone plinth; blue/white barriers; a stone podium with a gold trophy. See `devpost/BEFORE_AFTER.md`, `ASSET_MANIFEST.md` and `PERFORMANCE_REPORT.md`.

| Pre-race | Racing | Finish |
|---|---|---|
| ![](devpost/media/before_after/after_01_prerace.png) | ![](devpost/media/before_after/after_02_racing_selected.png) | ![](devpost/media/before_after/after_03_finish_podium.png) |

## Screenshots from the first build
| Pre-race | Racing (P1 selected, Giant Ebifry active) | Finish |
|---|---|---|
| ![](devpost/media/01_prerace.png) | ![](devpost/media/02_racing_selected.png) | ![](devpost/media/03_finish_podium.png) |

## Submission documents
`devpost/DEVPOST_FORM_EN.md` (every Devpost field), `devpost/DESCRIPTION_EN.md`, `devpost/design-brief.md` (plan-lens), `devpost/LEAF_RESULTS.md` (5/5 PASS in Preview), `devpost/ASSETS_AND_LICENSES.md`, `devpost/DEMO_VIDEO_SCRIPT.md` + `devpost/demo_subtitles.srt`.

## Status and honesty notes
- Built and tested in the Lens Studio Preview only; **not tested on a Specs device**. No real table detection (labelled virtual table).
- The creator's separate paper-plate phone racing game (EBIFRY GRAND PRIX, web/Unity) is finished on its own. **A live link from that game to this Lens is not implemented** (future work).

## License
Code © 2026 Kato / 果糖. Third-party and AI-generated assets keep their own terms (see `devpost/ASSETS_AND_LICENSES.md`); ambientCG textures are CC0.
