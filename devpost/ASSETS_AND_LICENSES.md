# Assets, licenses and disclosures — EBIFRY GRAND PRIX AR

The official Devpost pages (rules / resources) returned HTTP 403 to automated fetches during the build, so **the creator must check this list against the current official rules before submitting**. The local notes from 2026-12-05 say that existing code or works must be disclosed, and that AI coding assistance is allowed as a standard tool.

## Pre-existing work by the creator (disclose)
| Asset | Origin | Used as |
|---|---|---|
| `Assets/Imported/Ebifry.glb` (+ `ebifry_panko.png`) | The creator's own ebi-fry model, made earlier with the creator's own script (`gen_ebifry.py`, written with Claude) for the companion EBIFRY GRAND PRIX Unity/web game | Racer model (unchanged, scaled at runtime) |
| `Assets/Scripts/Data/CourseData.ts` | Converted during this build from the creator's own `course.json` / `items.json` (made with `gen_course.py` for the companion game) | Course centreline, item boxes, landmarks, item table (6 of the 12 items) |
| Game concept (ebi-fry racing in Tsuruma Park) | The creator's companion game | Theme only. No Unity code was reused. |

## Made during the hackathon build
| Asset | How |
|---|---|
| All TypeScript in `Assets/Scripts/` (except data above) | Written by CLAD agents (Claude) in Claude Code through the Lens Studio MCP |
| 11 landmark meshes in `Assets/GeneratedMeshes/` | Lens Studio **SPECS text-to-3D** generation (Snap's built-in service, signed-in account) |
| 14 SFX + 3 music tracks in `Assets/GeneratedSFX/` | Local algorithmic synthesis (CLAD build-sfx / build-music; generator scripts in `tempAssetGen/`). No samples, no licensed music. |
| Road, kerbs, base, virtual table, rings, trails, sparks, confetti | Built from code at runtime (MeshBuilder) |

## Third-party components
| Component | License / source |
|---|---|
| InteractionKit 4.0.0, UIKit 4.0.0, LEAF, Bitmoji 3D (IK hand-visual dependency), SimpleVertexBaseColor material | Snap Inc. packages from the Lens Studio Asset Library / CLAD plugin; used under Snap's terms |
| UI icons (`Assets/Icons/*.png`: play_arrow, add_circle, remove, restart_alt, replay, open_with) | Google Material Icons, Apache License 2.0 |

## Real places and brands
- Tsuruma Park landmarks are shown as stylized **motifs**. There are no real signs or text on them.
- The background tower is only inspired by STATION Ai. It has **no name, logo or signage** in the scene. Avoid naming it as an official STATION Ai depiction in the video. "Inspired by" is fine.

## Not included in the repository
- Reference photos and videos (Tsuruma Park photos, race-game reference video, concept art): used only as references, publishing rights unclear, **not included**.
- Local tool configs with tokens (`.mcp.json`, `.claude/`, `.codex/`, `.cursor/`, `.vscode/`): excluded via `.gitignore`.

## AI-use statement (suggested wording)
> Planned with the Devpost Learn plan-lens skill. Built with Snap's CLAD agents running on Claude (Anthropic) in Claude Code, through the Lens Studio MCP. The scripts were AI-written under the creator's direction. The landmark meshes were generated with Lens Studio's SPECS text-to-3D, and the sound was algorithmically synthesized. The racer model and course data are the creator's own, made earlier with Claude-assisted generator scripts for a companion game.
