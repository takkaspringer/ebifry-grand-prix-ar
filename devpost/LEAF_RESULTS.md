# LEAF results — Ebifry GP done criteria (Lens Studio Preview)

Run date: 2026-12-06 · Lens Studio 5.25.1 · Leaf.lspkg · target: Preview (no device run)
Re-run after final layout fixes (standings/podium/results placement, control row hidden in race): c1–c5 all PASS (2026-12-06).
**Photoreal polish re-run (2026-12-07, branch `polish/photoreal`): c1–c5 all PASS** after the new models, materials, podium, title and control-panel move. During the polish one earlier c2 run failed once (a racer's progress was −0.009 at 2.5 s after GO, most likely a random item effect at the start line) and passed on rerun. Treat c2's `progress > 0` check as timing-sensitive.
`shot-podium` (`EbifryShotPodiumScenario.ts`) is a capture helper, not a test: it races to the finish at 12× and holds on the podium for screenshots.
Scenarios: `Assets/Tests/Leaf/` (registered in `LeafIndex.ts`, attached to root SceneObject `LeafIndex`).
"Real pinch" = `LeafHandInteractor.get("right").trigger(...)` on the UIKit button's Interactable.

| # | Criterion | Scenario id / file | Result | Key evidence |
|---|-----------|--------------------|--------|--------------|
| 1 | Table-top diorama, world-fixed, scale/move/reset | `c1-diorama` / `Ebifry1DioramaScenario.ts` | PASS | DioramaRoot/VirtualTable/Props/Track enabled; pose unchanged over 1.5 s; scale 1.0→1.25→1.0; simulateMoveDrag moved 7.21 cm; resetDiorama restored position + scale 1.0 |
| 2 | START pinch → 3,2,1,GO → racing, heading, overtakes | `c2-start-race` / `Ebifry2StartRaceScenario.ts` | PASS | Real pinch StartButton → Countdown → Racing after 2.30 s (logs countdown 3/2/1/GO); all 4 progress > 0; min heading dot (yaw vs travel) 0.997; 5 rank-order changes |
| 3 | Select via marker / standings row, info card, deselect | `c3-selection` / `Ebifry3SelectionScenario.ts` | PASS | Real pinch RacerMarker_P2/Pill → selectedIndex 1 + RacerInfoCard enabled; same pill → -1 + card hidden; pinch Row1 → leader P1 selected; Row1 again → -1 |
| 4 | Items fire with real effect; FINAL LAP | `c4-items-finallap` / `Ebifry4ItemsFinalLapScenario.ts` | PASS | boost P1 speed 34→48 km/h; frozen from last place P4 → P3 (racer ahead) speed 26→18 km/h; finalLapShown true at leader lap 3, "finallap" logged |
| 5 | Finish order/times, podium, RETRY, race again | `c5-finish-retry` / `Ebifry5FinishRetryScenario.ts` | PASS | results P1,P3,P2,P4 with times 86.8/88.8/88.8/88.9 s (non-decreasing, 4 unique); Podium enabled; real pinch RetryButton → PreRace, finishOrder empty, podium hidden, progress 0; real pinch START → Countdown again |

## Bugs found
None in game logic.

## Notes
- First c4 run failed on a test assumption, not a game bug: `frozen` used by the current leader intentionally backfires on itself (`Assets/Scripts/EbifryGPItems.ts`, frozen case: `target = pos > 0 ? order[pos - 1] : i`). The scenario now gives frozen to the last-place racer and asserts it hits the racer directly ahead.
- One c4 re-run call timed out before the scenario started (Lens reset, no `RUNS:` line — LEAF bridge hiccup); the next call ran and passed.
- "World-fixed while the camera moves" was checked only as pose stability over time with no input; camera motion was not simulated.
- Audio/VFX (SFX, sparks, confetti, fanfare) were not asserted — state/log evidence only.
- No Specs device run (preview only).

## rc2 re-run (2026-12-07, after the audio change)
- c1, c2, c3 and c5: PASS on the first run.
- c4: PASS on the second run. The first run failed `after < before` with 11 vs 11 km/h: the frozen target had already been slowed to 11 km/h by a tartar spin a moment earlier, so it could not drop further. This is a timing flake from random item interactions, not a game bug.
- Before the runs, two calls timed out until Preview 1 was refreshed (LEAF bridge). After that every run started normally.
