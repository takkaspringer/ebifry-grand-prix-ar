# EBIFRY GRAND PRIX AR — Tsuruma Park Table Race
**Turn your table into a miniature racing stadium.**

## Inspiration
Ebi-fry (golden fried shrimp) is Nagoya's famous comfort food. Tsuruma Park is one of Nagoya's best-loved parks, with its fountain tower, bandstand, rose garden and cherry trees. We imagined four fried shrimp sliding through the park at full speed, and watching that race as a living diorama on your table.

## What it does
- Puts a 30 × 20 cm 3D miniature of a spring park circuit on a table in front of you, fixed in space. Lean in, walk around and watch from any angle. *(In the preview, a clearly labelled virtual table stands in for real table detection.)*
- Pinch **START**: a 3-2-1-GO countdown, then four CPU ebi-fry racers (red, blue, yellow, green) slide around 3 laps. The golden batter nose leads and the red tail trails. They have no wheels and drift through tight corners with sparks and crumbs.
- Every race is different. Racers have different pace and random form, they overtake each other, and six random items fire the instant they are picked up: Fresh-Fried Boost, Batter Barrier, Lemon Shock, Tartar Trap, Giant Ebifry and Frozen Ebifry.
- Pinch a racer's marker or a row in the standings to follow your favourite. A glowing ring, a trail and a small card with rank, speed and item appear next to it. Pinch again to stop following.
- FINAL LAP banner, finish times, a 3D podium for the top three, confetti and a fanfare. Then **RETRY** for a rematch.
- Resize the diorama in steps, drag it by its handle, or RESET it. All UI is spatial and attached to the diorama. Nothing is stuck to your face.

## How we built it
- Planned with the Devpost Learn **plan-lens** skill, which produced the approved `devpost/design-brief.md`.
- Built with Snap's **CLAD** agents in Claude Code through the **Lens Studio MCP**, in Lens Studio 5.25.1 for Specs, using **InteractionKit** and **UIKit** for one-hand pinch input.
- The photoreal racer, fountain tower, bandstand, sakura and trophy were generated with **Meshy** image-to-3D and cut down to 2–6k triangles in Blender so they stay light on glasses. The other landmark props come from Lens Studio's **SPECS text-to-3D**. The road and ground use CC0 PBR textures from ambientCG. Sound effects and music were synthesized locally. The road, kerbs, table and effects are built from code.
- The racer model and course layout come from the creator's companion ebi-fry racing game.
- Tested with **LEAF** scenarios, one per done criterion in the design brief.

## Challenges
- Making a photoreal miniature that still runs light: 15–30k-triangle AI models were decimated to 2–6k triangles with 512–1024 px textures. Some shapes melted when decimated (bandstand columns, sakura blossoms), so each model was render-checked and re-tuned.
- Specs' additive display: dark reads as transparent and bright washes out, so the table, water and materials were re-balanced.
- Fitting a 2.2 km circuit onto a 30 × 20 cm table while keeping 3 cm racers readable and the road from overlapping itself.
- Keeping every panel inside the narrow field of view of glasses without covering the race. The standings moved from beside the base to its back corner for that reason.
- Making sure the shrimp always faces nose-first: heading comes straight from the track tangent, with an automated check.

## What we learned
- A spatial "product" Lens lives or dies by placement. Getting the diorama and its UI into the first view mattered more than any single effect.
- Exposing a small public state API made automated LEAF tests of a whole race practical.

## What's next
- Real table detection on Specs hardware. The preview uses a virtual table.
- Live Spectator mode: mirror a real 4-player phone-controlled race from the companion game onto the table. **Not implemented yet.**

## Built with
Lens Studio · Snap Specs · InteractionKit · UIKit · LEAF · CLAD · Lens Studio MCP · Claude Code · TypeScript
