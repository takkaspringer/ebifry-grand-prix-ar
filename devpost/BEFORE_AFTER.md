# Before / after — photoreal polish (2026-12-07)

All images are real Lens Studio Preview captures (Preview 1, Interactive, SPECS, Evening Outdoor scene, **virtual table**), in `devpost/media/before_after/`.

| | Before (stable 4e64cfa) | After (polish/photoreal) |
|---|---|---|
| Pre-race | ![](media/before_after/before_01_prerace.png) | ![](media/before_after/after_01_prerace.png) |
| Racing | ![](media/before_after/before_02_racing_selected.png) | ![](media/before_after/after_02_racing_selected.png) |
| Finish / podium | ![](media/before_after/before_03_finish_podium.png) | ![](media/before_after/after_03_finish_podium.png) |

The "PASSED" line in the after racing/finish shots is the LEAF test overlay. It was used to drive the race to those states.

## What changed
- **Racers**: procedural low-poly shrimp → Meshy photoreal ebi-fry with real panko and a red-orange tail. Nose forward, no face or wheels, one shared mesh.
- **Landmarks**: toy fountain, bandstand and cartoon sakura → photoreal fountain tower, Sogakudo-style bandstand and blossoming sakura.
- **Ground**:
  - flat colour → CC0 PBR asphalt with white edge lines and a checkered start line
  - grass lawn, paving plazas under the fountain and bandstand, a stone plinth around the base
  - blue/white barriers with red/white kerbs
- **Table**: light wood → dark walnut. On the additive Specs display, light surfaces wash the diorama out.
- **Podium**: toy block → stone steps with gold, silver and bronze trim, a gold trophy and confetti.
- **UI**:
  - Title now reads "EBIFRY GRAND PRIX AR", subtitle "Tsuruma Park Table Race", "Created by Kato / 果糖".
  - The previous title lost its "AR" in the layout.
  - The control panel moved down and forward so it no longer covers the front of the course.

Gameplay, items, standings, selection, scale/move/reset and RETRY are unchanged.
