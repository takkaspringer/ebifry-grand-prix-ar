# Devpost form — copy & paste (EBIFRY GRAND PRIX AR)

Author: **Kato / 果糖**. Paste each block into the matching Devpost field. Check the field names against the live form, because the rules pages could not be fetched automatically.

## Project name
EBIFRY GRAND PRIX AR — Tsuruma Park Table Race

## Tagline (≤ 200 chars)
Turn your table into a miniature racing stadium: four golden fried shrimp drift around a spring-park diorama, and you watch from any angle on Specs.

## Who it's for
- Friends and families who want a shared, glanceable spectacle on the table: a race you can lean into, walk around and cheer for.
- Visitors to Nagoya events and local festivals. Ebi-fry and Tsuruma Park are local icons.
- First-time AR users. One-hand pinch only: START, pick your favourite racer, RETRY. No menus to learn.

## Why AR (why it belongs on glasses)
A race on a monitor is a picture; a race on your table is a place. The circuit stays fixed in space on the table, so your *head and body* are the camera. Lean in to watch a drift at the fountain curve, step around to see the final straight, look up to read the standings. Your hands stay free and the UI lives on the diorama, not on your face. That is the one moment the design brief aimed for: watching a close final lap on a tabletop miniature from the angle you choose.

## What it does
(Use `devpost/DESCRIPTION_EN.md` → "What it does".)

## How we built it
- **plan-lens** (Devpost Learn skill): a short interview checked the idea against AR design practice and what the Lens Studio Preview can do, and wrote the approved `devpost/design-brief.md` (the one spatial moment, where things live, done criteria, preview stand-in = labelled virtual table).
- **CLAD + Lens Studio MCP** (Claude Code): CLAD's build pipeline planned the asset manifest and spatial layout, generated landmark meshes with SPECS text-to-3D, wrote the TypeScript scripts (race simulation, items, code-built road/kerbs/table, spatial UI with InteractionKit + UIKit), bootstrapped the scene through the MCP (VirtualScene / scene-graphql), and audited the build. Every step is recorded in `.clad/steps/*.json`.
- **Photoreal polish**: the racer, fountain tower, bandstand, sakura and trophy were generated with Meshy (image-to-3D) and decimated to 2–6k triangles in headless Blender; ground uses CC0 PBR textures from ambientCG; sound was synthesized locally and later down-sampled to keep the Lens small.
- **LEAF**: one scenario per done criterion, driven with real pinches on the UIKit buttons.

## LEAF verification (Lens Studio Preview)
5/5 PASS — c1 diorama (world-fixed, scale, move, reset) · c2 START → 3-2-1-GO → racing, nose-first heading, overtakes · c3 select via marker / standings row + info card · c4 items take real effect + FINAL LAP · c5 finish order and times, podium, RETRY, race again. Details and the two known timing-sensitive checks: `devpost/LEAF_RESULTS.md`.

## Challenges
(Use `devpost/DESCRIPTION_EN.md` → "Challenges".)

## What we learned
- Placement first: a spatial "product" Lens lives or dies by where the diorama and its UI appear in the first view.
- Specs' additive display changes material design: dark reads as transparent and bright washes out.
- Photoreal AI models must be decimated and render-checked; some shapes melt (columns, blossoms).
- A small public state API (state, standings, selection) made full-race LEAF tests practical, and the tests caught test assumptions before they became bugs.
- Planning with plan-lens before building kept scope honest: what the Preview cannot sense became a clearly labelled stand-in instead of a fake feature.

## Built with
Lens Studio 5.25.1 · Snap Specs (SPECS 27 Preview) · TypeScript · InteractionKit 4.0.0 · UIKit 4.0.0 · LEAF · CLAD · Lens Studio MCP · Claude Code · plan-lens · Meshy · Blender · ambientCG (CC0)

## Assets, AI use and pre-existing work
(Use `devpost/ASSETS_AND_LICENSES.md` → "AI-use statement" and "Pre-existing work by the creator".)
Short version: new Lens made during the hackathon. The racer model and course layout come from the creator's own companion game (pre-existing, disclosed). Scripts were AI-written under the creator's direction. Meshy and SPECS text-to-3D models, CC0 textures, locally synthesized audio.

## Limitations (stated honestly)
- Built and tested in the Lens Studio Preview only. **Not tested on a Specs device.**
- No real table detection: a labelled virtual table stands in for it.
- Lens package size: estimated ≈ 16 MB of referenced source assets; measure it in Lens Studio before publishing.

## What's next
- Real surface detection on Specs hardware.
- **Live Spectator mode (not implemented):** mirror a real 4-player race from the creator's companion web game — players tilt paper plates holding their phones — onto the table in AR. The companion game is finished and playable on its own; the AR link is future work.
- Japanese UI and spatial audio.

## Links
- Video (YouTube, public, < 3 min): `<paste URL>`
- Repository: `<paste GitHub URL>`
