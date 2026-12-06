# Meshy credit log — EBIFRY GRAND PRIX AR polish (2026-12-07)

## Budget (approved by the creator, 2026-12-07)
| | Credits |
|---|---|
| Starting balance (B) | **1,200** |
| Normal production budget | 400 |
| Reserve for failures / key re-tunes | 200 |
| Absolute ceiling this session | 600 |
| Minimum balance to keep | 600 |
| Ideal finishing balance | 800–900+ |

No credit purchase, plan change or Tripo AI spend.

## Prices (from `get_balance`, 2026-12-07)
| Operation | Credits |
|---|---|
| text_to_image (default model) | 9 |
| image_to_3d, textured (geometry 20 + texture 2k 10) | 30 |
| image_to_3d geometry meshy-t2 / t2.5 (+10 texture) | 5 (+10) |
| texture_model 2k / 4k / 8k | 10 / 10 / 15 |
| remesh_model | 5 |
| text_to_3d preview + refine | 20 + 10 |

Remeshing and optimization are done **locally in Blender 5.1 (free)**, not with `remesh_model`.

## Existing-model check (no credits)
- 352 models in the account. All 26 textured models and the latest 20 untextured ones were checked by title. None fit (no ebi-fry, park architecture, trees or trophy). Nothing was reused.
- The 11 landmark GLBs in `Assets/GeneratedMeshes/` came from Lens Studio SPECS text-to-3D in the first build (0 Meshy credits). Each is about 2,000 triangles with a 1024 + 512 texture.

## Plan (before any generation)
Reference pictures are made with Meshy text_to_image, because the reference photos in `References/` have unclear rights and are **not** used as AI input.

| # | Model | Why | Existing substitute? | Method | Geometry | Texture | Remesh | Image | Total | Retry reserve | Expected balance after |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Ebi-fry racer | Hero asset. The current procedural one has visibly smooth panko | Own procedural model (keep as fallback) | text_to_image → image_to_3d meshy-7.1 + texture meshy-7 (PBR) | 20 | 10 | 0 (Blender) | 9 | **39** | 31 | 1,161 |
| 2 | Fountain tower | Signature landmark | SPECS mesh (toy-like) | same | 20 | 10 | 0 | 9 | **39** | 6 | 1,122 |
| 3 | Sogakudo bandstand | Signature landmark | SPECS mesh (toy-like) | same | 20 | 10 | 0 | 9 | **39** | 6 | 1,083 |
| 4 | Sakura tree | Repeated scenery (shared mesh) | SPECS mesh (cartoon) | text_to_image → image_to_3d meshy-7.1 + meshy-7 | 20 | 10 | 0 | 9 | **39** | 21 | 1,044 |
| 5 | Modern tower (STATION Ai-inspired, no logos) | Skyline | SPECS mesh | only if 1–4 finish under budget | 20 | 10 | 0 | 9 | 39 | — | 1,005 |
| 6 | Gold trophy | Podium finale | none | only if budget allows | 20 | 10 | 0 | 9 | 39 | — | 966 |

The core plan (1–4) costs 156 credits. With 5–6 it is 234, well inside the 400 budget. Each model is finished (generate → check → Blender optimize → import) before the next is started. A failed model is retried at most once.

## Log
| Time (JST) | Task | Operation | Credits | Balance after | Result |
|---|---|---|---|---|---|
| 00:24 | 01a24bf5-3cfd-7408-b4e7-6ab4ab16fda2 | text_to_image: ebi-fry reference | 9 | 1,191 | OK: real panko, red tail, no face or limbs |
| 00:25 | 01a24bf6-24d5-7168-8c78-683d3a3a8f75 | image_to_3d meshy-7.1 + meshy-7 PBR (20k tris): ebi-fry | 30 | 1,161 | **Adopted** as `Assets/Models/EbifryReal.glb` (3,500 tris after Blender) |
| 00:26 | 01a24bf6-5279-7077-b837-04d6055aed2a | text_to_image: fountain tower reference | 9 | 1,152 | OK |
| 00:28 | 01a24bf7-e192-77a8-94cd-d44c4419b39b | image_to_3d meshy-7.1 + meshy-7 (30k tris): fountain tower | 30 | 1,122 | **Adopted** as `FountainTowerReal.glb` (5,000 tris) |
| 00:31 | 01a24bfb-598f-75c4-8367-af5bd869989a | text_to_image: Sogakudo bandstand reference | 9 | 1,113 | OK |
| 00:33 | 01a24bfe-81ba-7234-a3b5-00175b638c19 | image_to_3d meshy-7.1 + meshy-7 (30k tris): Sogakudo | 30 | **1,083** (checked with get_balance) | **Adopted** as `SogakudoReal.glb` (6,000 tris). The first Blender pass (merge-by-distance + collapse) melted the columns; fixed locally with no re-generation |
| 01:01 | 01a24c17-116a-770b-a802-68f52d37a72a | text_to_image: sakura tree reference | 9 | 1,074 | — |
| 01:02 | 01a24c17-d7a4-725b-9f3a-6d589852a99a | image_to_3d meshy-7.1 + meshy-7 (20k tris): sakura tree | 30 | 1,044 | **Adopted** as `SakuraReal.glb` (4,000 tris, 512 px; shared by all 4 trees). At 1,500 tris the blossom clusters broke into shards, so 4,000 was kept |
| 01:02 | 01a24c17-dfdd-77f1-ba3e-50d8069176c4 | text_to_image: gold trophy reference | 9 | 1,035 | OK: no text or logos |
| 01:04 | 01a24c18-c425-7223-ac9a-b76b741d1745 | image_to_3d meshy-7.1 + meshy-7 (10k tris): gold trophy | 30 | **1,005** (checked with get_balance) | **Adopted** as `TrophyGold.glb` (2,000 tris, 512 px, normal map dropped to keep the cup smooth after decimation) |

**Running total: 195 spent (1,200 → 1,005).** Within the 400 normal budget; no retries were needed.
