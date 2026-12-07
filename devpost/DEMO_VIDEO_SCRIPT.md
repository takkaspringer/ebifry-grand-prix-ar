# Demo video script — target 2:00–2:30 (must be under 3:00, public on YouTube)

Record only the real Lens Studio Preview (Interactive, SPECS device). Use the Preview panel's record button or a screen recorder (Windows: Win+Alt+R with Xbox Game Bar, or OBS). Show only features that work.

| Time | Shot (real Preview) | On-screen / narration (EN) |
|---|---|---|
| 0:00–0:12 | Pre-race view: title card over the diorama on the virtual table | "EBIFRY GRAND PRIX AR — turn your table into a miniature racing stadium." |
| 0:12–0:30 | Walk around with WASD + right-drag: fountain tower, bandstand, cherry trees, rose beds, pond and bridge | "A spring park circuit inspired by Tsuruma Park, Nagoya, fixed in space on the table." |
| 0:30–0:40 | Click − / + to resize, drag the MOVE handle, then RESET | "Resize it, move it, reset it, all with one-hand pinches." |
| 0:40–0:55 | Click START: 3-2-1-GO | "Pinch START…" |
| 0:55–1:25 | Lean in near the fountain curve. Racers drift with sparks; nose first, tail back | "Four fried shrimp, no wheels, sliding nose-first. Different pace, real overtakes." |
| 1:25–1:45 | Click a racer marker: ring, trail, info card. An item pop-up fires | "Pick your favourite. Random items, Boost, Lemon Shock, Tartar Trap and more, change the race every time." |
| 1:45–2:00 | FINAL LAP banner | "Final lap!" |
| 2:00–2:20 | Finish: results, podium, confetti; click RETRY | "Results, podium, and an instant rematch." |
| 2:20–2:30 | End card | "Planned with plan-lens. Built with CLAD and the Lens Studio MCP. Tested with LEAF. Models by Meshy and Lens Studio text-to-3D, CC0 textures from ambientCG. Shown in Lens Studio Preview on a virtual table." |

Notes
- Say "inspired by" for real landmarks. Don't show the STATION Ai name or logo (none are in the scene).
- Don't claim real table detection or Unity/phone sync. Neither is implemented.
- A full race takes about 80 s at normal speed. To fit the video, cut between the start, mid-race and the finish.

## Subtitles (English, burn in or upload as .srt)
Use the narration column word for word as the subtitle lines, one row per subtitle.

## Recording tips
- Use Preview 1 with the Evening Outdoor scene: the diorama reads best against the dark background.
- Hide the LEAF overlay: drive the race by clicking START yourself rather than running LEAF scenarios while recording.
- Don't show or describe the normal-version (phone/Unity) link. It is future work.

## Recording procedure (final, 2026-12-08) — about 15 minutes
1. Lens Studio: open `Learn_AR_with_SPECS.esproj`. Preview 1 → **Interactive**, device **SPECS**, scene **Evening Outdoor**. Close the LEAF panel overlay.
2. Click the Preview's refresh button so the Lens starts in the pre-race state.
3. Start the recorder on the Preview panel only (Windows: Win+Alt+R records the active window; OBS "Window capture" of Lens Studio cropped to the Preview is better). Record at 1080p if possible.
4. Take the shots in this order, in one take or several clips (cut later):
   1. 10 s still on the title card + diorama.
   2. 15 s walk-around: hold right mouse button to look, WASD to move, Q/E up/down. Pass the fountain tower, bandstand, sakura, rose beds and pond.
   3. 10 s: click − then +, drag the MOVE handle, click RESET.
   4. Click START. Keep the 3-2-1-GO.
   5. 30 s racing: lean in at the fountain curve (W towards the table).
   6. Click a racer marker (ring, trail, info card). Wait for an item pop-up. Click the same marker again to deselect.
   7. Keep recording until the FINAL LAP banner (about 55 s after GO) and the finish, podium and confetti (about 80 s after GO).
   8. Click RETRY, show the pre-race state for 2 s. Stop.
5. Edit to about 2:30 (Clipchamp, which ships with Windows, is enough): keep the order above, cut the middle of the race, add `demo_subtitles.srt` (or type the lines) and optionally read the narration.
6. Optional 0:05–0:10 background shot near the end: a still of the creator's companion paper-plate phone game with the caption from the SRT ("separate game — not connected to this Lens"). Do **not** show it as a live link.
7. Export MP4, upload to YouTube as **Public** (title: "EBIFRY GRAND PRIX AR — Tsuruma Park Table Race | Learn AR with SPECS"), and paste the URL into Devpost.
