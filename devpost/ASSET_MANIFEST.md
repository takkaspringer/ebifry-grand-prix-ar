# Asset manifest — EBIFRY GRAND PRIX AR (after the 2026-12-07 photoreal polish)

Triangle counts come from the GLB index buffers (read with a small Python script). File sizes are the on-disk GLB with embedded JPEG textures.
High-poly Meshy sources (12–17 MB each) are kept **outside the repository** in `../SourceModels_Meshy/` and are not shipped.

## In the Lens (game models)
| Asset | Path | Source | Tris | Textures | File | Instances |
|---|---|---|---|---|---|---|
| Ebi-fry racer | `Assets/Models/EbifryReal.glb` | Meshy image-to-3D (meshy-7.1 + meshy-7 PBR), Blender-optimised | 3,500 | base, ORM, normal @1024 | 802 KB | 4 (one shared mesh; player colour = rings/markers) |
| Fountain tower | `Assets/Models/FountainTowerReal.glb` | Meshy, Blender | 5,000 | 3 @1024 | 957 KB | 1 |
| Sogakudo bandstand | `Assets/Models/SogakudoReal.glb` | Meshy, Blender (planar dissolve, no merge) | 6,000 | 3 @1024 | 1,162 KB | 1 |
| Sakura tree | `Assets/Models/SakuraReal.glb` | Meshy, Blender | 4,000 | 3 @512 | 645 KB | 4 (shared) |
| Gold trophy | `Assets/Models/TrophyGold.glb` | Meshy, Blender (normal map dropped) | 2,000 | 2 @512 | 172 KB | 1 (podium, finish only) |
| Start/finish gate, rose beds ×2, arched bridge, Kokaido hall, library, tower (STATION Ai-inspired, no logos), item box ×6 | `Assets/GeneratedMeshes/*.glb` | Lens Studio SPECS text-to-3D (first build) | ~1,930–2,000 each | 1024 + 512 | 1.3–1.6 MB each | 13 |
| Asphalt / grass / paving / stone PBR sets | `Assets/Textures/*_{Color,Normal,ORM}.jpg` | ambientCG CC0 (Asphalt026C, Grass004, PavingStones130, Rock030), downscaled to 512, AO+roughness packed to ORM | — | 12 @512 | 1.8 MB total | road, base, plazas, plinth, podium |
| Road, markings, kerbs, barriers, base, pond, plazas, podium steps, table, FX | `Assets/Scripts/EbifryGPCourseBuilder.ts` etc. | Built from code at runtime (MeshBuilder) | — | — | — | — |

## Kept in the project but no longer in the scene
| Asset | Why kept |
|---|---|
| `Assets/Imported/Ebifry.glb` | The creator's original racer (fallback; one-line switch in `EbifryGPSceneContracts.ts`) |
| `Assets/GeneratedMeshes/{FountainTower,SogakudoBandstand,SakuraTree,Podium}.glb` | Old SPECS meshes, replaced. Their scene objects were deleted, so they are not in the Lens bundle |

## Before → after per replaced model
| Model | Before tris / tex / size | After tris / tex / size | Meshy source tris / size |
|---|---|---|---|
| Ebi-fry | 1,992 / 512 / 466 KB | 3,500 / 3×1024 / 802 KB | 20,000 / 12.1 MB |
| Fountain | 1,990 / 1024+512 / 1,407 KB | 5,000 / 3×1024 / 957 KB | 30,000 / 13.7 MB |
| Sogakudo | 1,998 / 1024+512 / 1,404 KB | 6,000 / 3×1024 / 1,162 KB | 30,000 / 14.0 MB |
| Sakura | 1,947 / 1024+512 / 1,698 KB | 4,000 / 3×512 / 645 KB | 14,996 / 16.3 MB |
| Podium | 1,998 / 1024+512 / 1,452 KB | code-built steps + trophy 2,000 / 2×512 / 172 KB | trophy 9,723 / 6.4 MB |

Sakura stays at 4,000 tris (target 500–1,500): at 1,500 the blossom clusters broke into loose shards (render check), so the higher count was kept as a deliberate quality trade-off.
