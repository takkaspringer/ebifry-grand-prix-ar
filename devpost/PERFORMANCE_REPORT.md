# Performance report — Lens Studio Preview only

**No Specs device was available. Nothing here is a device measurement.** FPS, thermals and on-device memory are **unmeasured**.

## Scene budget (counted 2026-12-07)
| Item | Before polish | After polish | Target |
|---|---|---|---|
| GLB triangles in the scene (racers + landmarks + item boxes) | ≈ 47,500 | ≈ 68,700 | 50–100k whole scene |
| Code-built geometry (road, kerbs, barriers, base, plazas, podium) | a few thousand | a few thousand (+ podium boxes) | — |
| Enabled RenderMeshVisuals at the finish screen (incl. ~40 UIKit UI quads) | — | 70 | as low as practical |
| Distinct 3D materials (excluding UI) | ~13 | ~18 (4 ambientCG PBR + 5 Meshy glTF + SPECS + vertex-colour) | — |
| Transparent 3D materials | 0 | 0 (water and plazas are opaque) | 0 |
| New texture files | — | 9 @1024 + 8 @512 (models) + 12 @512 (ground) | 512 default, 1024 key only |

Uncompressed texture memory of the new models and ground sets is about 53 MB as RGBA8. Lens Studio compresses textures for the device, so the real figure is lower, but it has **not been measured**. If the device runs slowly, the first steps are to drop the fountain and Sogakudo textures to 512 (`tools/blender/optimize_glb.py --tex 512`) and then the SPECS item-box mesh.

## Lens size
**Measured 2026-12-08 in Lens Studio Project Settings (SPECS): 19.37 MB of the 25 MB SPECS limit.** The notes below were written before the measurement.

**(Earlier) Not measured.** The Lens Studio MCP has no Publish / Project Info panel, and the Editor API has no export call that reports the bundle size. A Specs publish was not run.

Audio was reduced on 2026-12-07 (rc2): every WAV went from 44.1 kHz stereo to 22.05 kHz mono with the same file names and asset IDs. Total audio went from 8.9 MB to **2.2 MB**. The originals are kept outside the repo in `SFX_original_44k/`.

Estimate from on-disk files that the scene, prefabs, materials or scripts actually reference (asset IDs taken from the `.meta` files):

| Assets | Size |
|---|---|
| SPECS meshes still used (Kokaido, library, tower, rose beds, bridge, gate) | ≈ 8.8 MB |
| Meshy models (racer, fountain, Sogakudo, sakura, trophy) | ≈ 3.7 MB |
| ground PBR textures | ≈ 1.1 MB |
| audio (WAV, after rc2) | ≈ 2.2 MB |
| **source total** | **≈ 16 MB** + packages |

Assets that nothing references (the old SPECS fountain, Sogakudo, sakura, podium and item-box GLBs, about 7.4 MB) are left in the project. Lens Studio normally packs only referenced assets, but this was not confirmed. Lens Studio re-encodes textures, so the real bundle can differ in either direction.

**Check the size in Lens Studio's Publish panel before submitting.** If it is still too large, the next steps are, in order:
1. Delete the unreferenced GLBs listed above.
2. Re-run the 6 remaining SPECS meshes through `tools/blender/optimize_glb.py --tex 512` (about 1.4 MB → 0.3 MB each).

## Preview observations
- The Lens starts with no errors (`RunAndCollectLogs`). The only warnings are two deprecation warnings from the UIKit text package.
- A full race at 12× speed runs to the podium, and all 5 LEAF scenarios pass.
- Particles are pooled: sparks and confetti use one mesh each.
