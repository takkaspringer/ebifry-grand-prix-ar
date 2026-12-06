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
Not measured. The Editor API has no export call that reports bundle size, and a Specs publish was not run. Estimated from the on-disk assets referenced by the scene:

| Assets | Size |
|---|---|
| SPECS meshes still used | ≈ 10.3 MB |
| Meshy models | ≈ 3.7 MB |
| ground textures | ≈ 1.8 MB |
| audio (WAV) | ≈ 12 MB |
| packages | extra |

**Check the size in Lens Studio's Publish / Project Info panel before submitting.** If it is over the Specs limit, convert the music WAVs to compressed audio first; that is the biggest item.

## Preview observations
- The Lens starts with no errors (`RunAndCollectLogs`). The only warnings are two deprecation warnings from the UIKit text package.
- A full race at 12× speed runs to the podium, and all 5 LEAF scenarios pass.
- Particles are pooled: sparks and confetti use one mesh each.
