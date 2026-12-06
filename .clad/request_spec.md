# EBIFRY GRAND PRIX AR — Tsuruma Park Table Race (build spec for CLAD steps)

Authoritative product spec: `devpost/design-brief.md` (approved — read it, do NOT edit it).
This file adds the user's production instructions + concrete decisions the orchestrator already made.
Creator credit: 果糖 / Kato. UI language: English.

## Pre-existing assets (do NOT regenerate)
- `Assets/Imported/Ebifry.glb` — the user's own fried-shrimp racer (~2k tris, has a panko texture). Source units metres → imports ~119 cm long:
  bounds x −13.6..13.5, y 4.7..36.8, z −69.2..50.0 (cm at import scale 1). **+Z = rounded batter nose = driving direction, −Z = red tail.**
  Racer target length ≈ 2.6 cm → uniform scale ≈ 0.022 on a child "Visual" node; offset y so the belly sits on the road.
  Orientation rule: yaw = atan2(tangent.x, tangent.z); rot = quat.fromEulerAngles(0, yaw, 0) maps local +Z onto the track tangent. Never rotate 180°.
  Keep the natural golden/red colours; identify players with marker/ring/trail only.
- `Assets/Imported/ebifry_panko.png` — panko texture (already embedded in the GLB; spare copy).
- `Assets/Scripts/Data/CourseData.ts` — ALREADY WRITTEN (do not rewrite). Exports:
  `COURSE_NAME`, `COURSE_LAPS=3`, `TRACK_WIDTH_CM=2.4`, `COURSE_POINTS` (flat [x,z,...], 360 points, closed loop, diorama-local cm, driving order, lap ≈ 71.6 cm),
  `ITEM_BOX_FRACTIONS` [0.12,0.27,0.42,0.56,0.71,0.86], `CHECKPOINT_FRACTIONS`, `SECTIONS`, `LANDMARKS` {id,en,x,z,r} (diorama-local cm),
  `ITEMS` (6 items: boost, barrier, lemon, tartar, giant, frozen with weight/duration/speedMul/... fields).
  Start/finish = point 0 at (11.9, 0.3), racers initially drive toward −X.
  Landmark positions (x,z cm): entrance (13.4,0.3), fountain tower (0.3,0.3), sogakudo bandstand (5.5,2.2), rose garden (−0.5,−4.7),
  lawn (−7.6,−5.2), pond+bridge (−8.4,−1.3), library motif (−9.5,8.6), kokaido hall (5.9,9.4), sakura avenue (−13.8,3.6), ginkgo (8.5,−0.5),
  STATION Ai motif (far back-left, place just BEHIND the base at about (−13,−13), background only, no logos/text).
  Buildings must not sit on the road: scripts should nudge any prop whose footprint overlaps the track centreline within (TRACK_WIDTH/2 + prop radius).

## World layout (world cm; camera starts at origin looking −Z; additive display → no black/dark UI)
- VirtualTable (obvious stand-in): light wood top 70 w × 45 d × 3 thick, TOP SURFACE at y = −15, centred z = −50; 4 legs down to y = −87 (72 cm table).
  Small light label on its front edge: "VIRTUAL TABLE (preview stand-in)".
- DioramaRoot at (0, −15, −50) on the tabletop. Everything below is a child so move/scale carries it.
  - Base: 30 w × 20 d × 1.5 thick, grass top at local y = 1.5. Road ribbon (MeshBuilder from COURSE_POINTS, width 2.4) slightly above grass,
    red/white kerbs on both edges, low barriers on outside of sharp corners, start/finish gate arch at point 0.
  - Scenery: fountain tower, Sogakudo bandstand (different structures!), sakura trees lining avenue, rose garden flower beds, pond (flat light-blue disk) with arched bridge,
    lawn, Kokaido hall, library motif, STATION Ai-motif modern tower in the far background. Props 1.5–4 cm tall, lightweight.
  - Item boxes at ITEM_BOX_FRACTIONS (≈1.0 cm floating, spinning, translucent rainbow/golden cube), respawn after 3 s.
  - Spatial UI (all children of DioramaRoot, never head-locked):
    - Title "EBIFRY GRAND PRIX AR" + "Tsuruma Park Circuit" + short instructions — behind the base (z ≈ −12, y ≈ 8), pre-race only.
    - Lap / time board — behind the base (z ≈ −12, y ≈ 6) during the race: "LAP 2/3  0:41.2".
    - Standings panel — right of base (x ≈ +20, y ≈ 6, z 0), ~8 cm wide, 4 pinchable rows "1 P2 ●blue  LAP 2". Rows flash on overtakes.
    - Control buttons — in front of base (z ≈ +13, y ≈ 2, tilted toward user ~40°): START, −, +, RESET (pre-race); RETRY, RESET (post-race). Buttons ≈ 4 cm square.
    - Move handle — a grab bar on the base's front edge (x ≈ −12, z ≈ +10.5). Drag moves DioramaRoot on the tabletop plane only (y locked).
    - Selected-racer info card — floats ~3 cm above the selected racer, billboarded to the camera: "P2  RANK 1  32 km/h  ITEM: BOOST".
    - Item pop-up — icon/label above the racer who triggered it for 1–3 s.
    - FINAL LAP banner and FINISH / RESULTS — above the diorama centre (y ≈ 10).
  - Podium (after finish) — left of base (x ≈ −21, z 0): 3 steps (1st centre/highest), top 3 racers placed on it, confetti + golden sparkle around winner.
- Scale steps: 0.75 / 1.0 / 1.25 / 1.5 via + / −. Move & scale only enabled before START and after finish. RESET restores position + scale 1.0.

## Race rules
- 4 CPU racers: P1 red #e8322f, P2 blue #2f6fe8, P3 yellow #f2c919, P4 green #2fbf4a. Grid at point 0, 2×2 staggered behind the line.
- 3 laps, total race ≈ 60–90 s → base speed ≈ 3.0 cm/s (lap ≈ 71.6 cm ≈ 23 s/lap). Per-racer variation: top speed ±6 %, cornering skill, random per-race "form" noise, rubber-band mild.
  Corner slowdown by local curvature; drift (yaw offset 10–20° + panko crumbs + skid trail) on sharp corners. Lane offsets / overtaking: racers move laterally within the road width to pass.
- Countdown 3·2·1·GO with beeps. Lap counting with checkpoint order (no shortcut). Rank = laps*1 + fraction. FINAL LAP banner + SFX when leader starts lap 3.
  Lead-change and overtake SFX/flash. Finish time per racer; race ends when all 4 finish (or 15 s after the winner, extra racers get estimated times); results show final order + times.
- Items (auto-fire on pickup; real gameplay effect):
  1 Fresh-Fried Boost (speed ×1.45 for 1.6 s) · 2 Batter Barrier (shield 8 s, blocks next hostile effect) · 3 Lemon Shock (rivals within 45 m-equivalent ≈ 6 cm slowed ×0.6 for 2 s) ·
  4 Tartar Trap (drops a trap behind; the next racer over it spins/slows 0.9 s; trap lasts 10 s) · 5 Giant Ebifry (scale ×2 for 6 s, bumps racers it touches: they slow + get pushed sideways) ·
  6 Frozen Ebifry (racer directly ahead frozen: speed ×0.6 for 1.8 s, icy tint).
- Sparks: small spark particles at the tail/underside while sliding, more while drifting/boosting.

## Interaction (InteractionKit + UIKit, single-hand pinch; must work with mouse in Interactive Preview and with LEAF)
- START button → countdown. Marker above each racer (pinchable, collider bigger than visual) toggles selection; standings rows toggle selection; same racer again = deselect.
- Selected racer: glowing ring under it in its colour + trail; info card. Unselected: small marker only.
- + / − / RESET / RETRY / move handle as above. RETRY fully re-initialises race state (positions, laps, items, traps, timers, UI, podium hidden).

## Audio
- SFX: countdown beep, GO, item pickup, boost whoosh, barrier shimmer, lemon zap, tartar splat, giant boing, freeze crackle, overtake blip, lead change chime,
  final lap sting, finish whistle, victory fanfare, UI click. Short, non-annoying. Spatial audio on racer events if available, else normal.
- Music: light upbeat race loop (low volume) that can play slightly faster/louder on the final lap; ends at finish.

## Testability (LEAF)
Expose clear, stable SceneObject names and a small public state API on the main controller (state: 'PreRace'|'Countdown'|'Racing'|'Finished',
getRacerStates(), selectedIndex, scaleStep, finishOrder, finishTimes, lastItemEvents, finalLapShown) and print concise logs like
`[EBIFRY] state=Racing`, `[EBIFRY] item P2 boost`, `[EBIFRY] finish P3 1:12.4` so LEAF scenarios can assert on them.
Support an optional debug time scale (e.g. `setTimeScale(8)`) for fast LEAF runs.

## Constraints
- Lightweight for Specs (few materials, low poly, small textures, unlit/simple PBR, particle counts modest).
- No real logos or signage text for third parties. No black/dark UI. No head-locked UI.
- Do not modify anything outside this Lens Studio project. Do not touch the Unity projects.
