# Submission checklist — Learn AR with SPECS (deadline 2026-12-08 07:00 JST)

The official pages returned 403 to automated fetches, so check every item against https://learn-specs.devpost.com/rules yourself.

| Requirement | Status |
|---|---|
| New Specs Lens made during the hackathon | ✅ Built 2026-12-06 in this project |
| Planned with the Devpost Learn skill (plan-lens) → `devpost/design-brief.md` | ✅ approved brief, unchanged |
| Built with CLAD + Lens Studio MCP | ✅ `.clad/steps/*.json` records every build step |
| Runs in Lens Studio Preview | ✅ checked (Interactive, SPECS) |
| LEAF tests for the done criteria | ✅ 5/5 PASS (`devpost/LEAF_RESULTS.md`) |
| Preview screenshots | ✅ `devpost/media/*.png` + before/after in `devpost/media/before_after/` |
| Photoreal polish docs | ✅ `BEFORE_AFTER.md`, `ASSET_MANIFEST.md`, `PERFORMANCE_REPORT.md`, `MESHY_CREDIT_LOG.md` |
| Lens size within the Specs limit | ⚠️ **not measured** (the source assets are about 16 MB after the audio cut in rc2). Check it in Lens Studio's Publish panel; see `PERFORMANCE_REPORT.md` |
| English description | ✅ `devpost/DESCRIPTION_EN.md` (paste into Devpost) |
| README / tech overview | ✅ `README.md` |
| Asset licenses + pre-existing work / AI disclosure | ✅ `devpost/ASSETS_AND_LICENSES.md` (check against the rules) |
| Git repository with the Lens Studio project + `devpost/` | ⚠️ local repo committed; **you push it** (see below) |
| Demo video under 3 min, **public** on YouTube | ❌ **you record it** (`devpost/DEMO_VIDEO_SCRIPT.md`) |
| Devpost form + final submission | ❌ **you do it** |

## Your remaining steps
1. **Record the video** (about 2:30) in Lens Studio Preview 1 following `devpost/DEMO_VIDEO_SCRIPT.md` (Win+Alt+R, or OBS). Upload it to YouTube as **Public**.
2. **Push the repo**: create an empty GitHub repo (public, or private and shared with the judges if the rules allow), then:
   ```
   cd "E:\game\mirai undokai\Learn_AR_with_SPECS\Learn_AR_with_SPECS"
   git remote add origin https://github.com/<you>/ebifry-grand-prix-ar.git
   git push -u origin main --tags
   ```
   `.gitignore` already excludes `.mcp.json`, `.claude/`, `.codex/`, `.cursor/`, `.vscode/`, `Cache/`, `Workspaces/` and reference images.
   If git says "dubious ownership", run once: `git config --global --add safe.directory "E:/game/mirai undokai/Learn_AR_with_SPECS/Learn_AR_with_SPECS"`.
3. **Devpost form**: paste `DESCRIPTION_EN.md`, add the YouTube URL, repo URL and screenshots, and fill in the AI-use and existing-work disclosures from `ASSETS_AND_LICENSES.md`.
4. Accept the rules and submit before **2026-12-08 07:00 JST**.

## Honest limitations (keep these out of the video and description claims)
- No real table or surface detection. The preview uses a labelled virtual table.
- Not tested on a Specs device. Comfort, hand tracking and readability on real glasses are unproven.
- Spatial audio is off (regular SFX). There is no Japanese UI toggle.
- No Unity or phone live sync. Feasibility notes are in `design-brief.md` → "Post-build addendum".
- Meshy model ownership: confirm against Meshy's current terms (paid plan).
