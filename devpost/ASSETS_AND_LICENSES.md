# Assets, licenses and disclosures — EBIFRY GRAND PRIX AR

The official Devpost pages (rules / resources) returned HTTP 403 to automated fetches during the build, so **the creator must check this list against the current official rules before submitting**. The local notes from 2026-12-05 say that existing code or works must be disclosed, and that AI coding assistance is allowed as a standard tool.

## Pre-existing work by the creator (disclose)
| Asset | Origin | Used as |
|---|---|---|
| `Assets/Imported/Ebifry.glb` (+ `ebifry_panko.png`) | The creator's own ebi-fry model, made earlier with the creator's own script (`gen_ebifry.py`, written with Claude) for the companion EBIFRY GRAND PRIX Unity/web game | Racer model in the first build. Since the 2026-12-07 polish it is a fallback only (replaced by the Meshy model below) |
| `Assets/Scripts/Data/CourseData.ts` | Converted during this build from the creator's own `course.json` / `items.json` (made with `gen_course.py` for the companion game) | Course centreline, item boxes, landmarks, item table (6 of the 12 items) |
| Game concept (ebi-fry racing in Tsuruma Park) | The creator's companion game | Theme only. No Unity code was reused. |

## Made during the hackathon build
| Asset | How |
|---|---|
| All TypeScript in `Assets/Scripts/` (except data above) | Written by CLAD agents (Claude) in Claude Code through the Lens Studio MCP |
| 11 landmark meshes in `Assets/GeneratedMeshes/` | Lens Studio **SPECS text-to-3D** generation (Snap's built-in service, signed-in account) |
| 14 SFX + 3 music tracks in `Assets/GeneratedSFX/` | Local algorithmic synthesis (CLAD build-sfx / build-music; generator scripts in `tempAssetGen/`). No samples, no licensed music. |
| Road, kerbs, base, virtual table, rings, trails, sparks, confetti, podium steps | Built from code at runtime (MeshBuilder) |

## AI-generated with Meshy (photoreal polish, 2026-12-07)
The creator's paid Meshy account (Meshy MCP) was used. Under Meshy's terms, paid-plan users own their generated assets; **the creator should confirm this against the current Meshy terms**. Reference images were generated with Meshy text-to-image from text prompts only. No photos of real places and no third-party images were used as AI input. Every model was decimated, re-oriented and its textures downscaled locally in Blender 5.1 (`tools/blender/optimize_glb.py`). Credits: `devpost/MESHY_CREDIT_LOG.md`.

| Asset | Meshy task (image → 3D) | Modifications |
|---|---|---|
| `Assets/Models/EbifryReal.glb` | 01a24bf6-24d5-7168-8c78-683d3a3a8f75 | 20k → 3.5k tris, levelled, nose +Z, 1024 px |
| `Assets/Models/FountainTowerReal.glb` | 01a24bf7-e192-77a8-94cd-d44c4419b39b | 30k → 5k tris, 1024 px |
| `Assets/Models/SogakudoReal.glb` | 01a24bfe-81ba-7234-a3b5-00175b638c19 | 30k → 6k tris, 1024 px |
| `Assets/Models/SakuraReal.glb` | 01a24c17-d7a4-725b-9f3a-6d589852a99a | 15k → 4k tris, 512 px |
| `Assets/Models/TrophyGold.glb` | 01a24c18-c425-7223-ac9a-b76b741d1745 | 9.7k → 2k tris, 512 px, normal map removed, metallic lowered in Lens Studio |

## Free third-party textures (CC0)
| Asset | Author / URL | License | Modifications | Downloaded |
|---|---|---|---|---|
| Asphalt026C → `Assets/Textures/Asphalt_*` | ambientCG (Lennart Demes), https://ambientcg.com/view?id=Asphalt026C | CC0 1.0 | 1K → 512 px; AO + roughness packed into ORM | 2026-12-07 |
| Grass004 → `Grass_*` | ambientCG, https://ambientcg.com/view?id=Grass004 | CC0 1.0 | same | 2026-12-07 |
| PavingStones130 → `Paving_*` | ambientCG, https://ambientcg.com/view?id=PavingStones130 | CC0 1.0 | same | 2026-12-07 |
| Rock030 → `Stone_*` | ambientCG, https://ambientcg.com/view?id=Rock030 | CC0 1.0 | same | 2026-12-07 |

CC0 allows modification and redistribution in a public GitHub repo with no attribution required (credited here anyway). No assets were taken from commercial games.

## Third-party components
| Component | License / source |
|---|---|
| InteractionKit 4.0.0, UIKit 4.0.0, LEAF, Bitmoji 3D (IK hand-visual dependency), SimpleVertexBaseColor material | Snap Inc. packages from the Lens Studio Asset Library / CLAD plugin; used under Snap's terms |
| UI icons (`Assets/Icons/*.png`: play_arrow, add_circle, remove, restart_alt, replay, open_with) | Google Material Icons, Apache License 2.0 |

## Real places and brands
- Tsuruma Park landmarks are shown as stylized **motifs**. There are no real signs or text on them.
- The background tower is only inspired by STATION Ai. It has **no name, logo or signage** in the scene. Avoid naming it as an official STATION Ai depiction in the video. "Inspired by" is fine.

## Not included in the repository
- High-poly Meshy source models (12–17 MB each, `../SourceModels_Meshy/`): kept outside the repo.
- Reference photos and videos (Tsuruma Park photos, race-game reference video, concept art): used only as references, publishing rights unclear, **not included**.
- Local tool configs with tokens (`.mcp.json`, `.claude/`, `.codex/`, `.cursor/`, `.vscode/`): excluded via `.gitignore`.

## AI-use statement (suggested wording)
> Planned with the Devpost Learn plan-lens skill. Built with Snap's CLAD agents running on Claude (Anthropic) in Claude Code, through the Lens Studio MCP. The scripts were AI-written under the creator's direction. Most landmark meshes were generated with Lens Studio's SPECS text-to-3D. The racer, fountain, bandstand, sakura and trophy were generated with Meshy (image-to-3D from Meshy-generated reference images) and optimized in Blender. Ground textures are CC0 from ambientCG. The sound was algorithmically synthesized. The racer model and course data are the creator's own, made earlier with Claude-assisted generator scripts for a companion game.
