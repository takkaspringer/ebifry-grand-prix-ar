# EbifryGP UI shared doctrine (read FIRST; written by step-ui)

Project: E:/game/mirai undokai/Learn_AR_with_SPECS/Learn_AR_with_SPECS
Installed: UIKit 4.0.0, InteractionKit 4.0.0, Motion 4.0.0, Icons 4.0.0. Lens Studio 5.25.1.26112106.
Contract: specs-build-ui references/uikit-4.0.md (UIKit 4.0). Package sources (read-only) under
Cache/TypeScript/Src/Packages/<Pkg>.lspkg/ — confirm any symbol not listed here there before using it.

## Helper decision
The checked-in UIKitHelpers snapshot FAILED the exact-version gate (header stamps "LS 5.25", not the
active build) and was NOT copied. Instead step-ui wrote a project-local helper that already compiles:
`Assets/Scripts/UIKitHelpers.ts` (import as `./UIKitHelpers`). USE IT; do NOT edit it (shared file,
owned by step-ui). Exports:
- `UI_THEME` (light palette: text, textMuted, textAccent, plate, plateStrong, plateBorder, buttonPlate,
  buttonHover, buttonDisabled, startPlate, startHover), `RACER_HEX`, `Z_LAYER` (=0.08 cm)
- `hexToColor(hex, alpha=1): vec4`, `lighten(c, t, alpha?)`
- `child(name, parent)` (createChildSceneObjectWithParentLayer — rule 8), `setLocalZ(obj, z)`
- `ensureCanvas(root, size: vec2, tag): CanvasController | null`
- `createPlate(parent, name, size: vec2, color: vec4, {cornerRadius?, borderColor?, borderSize?, z?}): RoundedRectangle`
  (NOT a FlexItem; layout ignores it — use as backing)
- `createFlex(obj, {direction, width, height, justify?, align?, gap?, padding?}): FlexLayout`
- `addFlexItem(obj, {width?, height?, grow?, shrink?}): FlexItem`
- `createLabel(parent, name, text, {size: vec2, textSize, color?, align?: TextAlignment, flexItem?=true}): ElementContent`
- `setLabelColor(content, color)`, `setLabelText(content|null, text)` (no-op when unchanged — use for per-frame updates)
- `createLightButton(parent, name, {size: vec2, text?, icon?: Texture|null, iconLayout?, textSize?, textColor?,
   baseColor?, hoverColor?, colliderSize?: vec3, flexItem?=true, onTrigger}): LightButton`
   LightButton = {root, button: Button, plate, content, setEnabled(b), setHighlighted(b), setBaseColor(base, hover?)}
   (light plate + UIKit Ghost Button at +Z_LAYER; hover brightens plate; onTriggerUp → onTrigger; works
   with hand, mouse in Interactive Preview, and LEAF)
- `billboard(obj, cameraWorldPos, yawOnly=true)` (+Z faces camera), `delay(script, sec, cb): DelayedCallbackEvent`
- re-exports `TextAlignment, FlexDirection, FlexJustify, FlexAlign`
Need a primitive the helper lacks? Import it directly from UIKit in YOUR module; never edit the helper.
Need something module-specific for IK? `InteractionKit.lspkg/...` (e.g. `InteractionKit.lspkg/Utils/Event`).

## Events (cross-module contract)
`import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"`
Pattern: `private _onX = new Event<T>(); public readonly onX: PublicApi<T> = this._onX` ... `this._onX.invoke(arg)`.
For void: `new Event<void>()`, `invoke()`. Declare as public readonly fields (scripts step subscribes with `.add`).

## Module structure (all four modules)
- `@component export class <Name> extends BaseScriptComponent`. Roots are typed `@input` SceneObjects named
  exactly as in ui_api.roots (e.g. `@input titlePanel: SceneObject`), each `@allowUndefined`; a missing root
  logs `print("[EBIFRY][UI] <Name>: missing root <x>")` and that part is skipped (fail closed, no find-or-create).
  The bootstrap step creates the roots (children of DioramaRoot, posed per plan.spatial_layout) and wires these
  inputs by the camelCase names you choose — REPORT the exact @input names in your fragment.
- NEVER set the roots' transforms (pose/scale belong to bootstrap/DioramaController); only children you create,
  except explicit billboard/world-position methods in the API.
- Build lazily: `private ensureBuilt()` — idempotent; called from `onAwake()` AND at the top of every public
  method (Main may call methods before this component's onAwake, since Main is higher in the hierarchy). All
  public methods must be safe before build, after build, and when a root is missing.
- Load icons only inside ensureBuilt (never module top level), via exact literal paths from Assets/Scripts:
  `requireAsset("../Icons/play_arrow.png") as Texture` etc. Wrap in try/catch → text-only fallback.
- Layout: Flex only (rule 1). Each panel: Canvas on the screen host (`ensureCanvas`), backing plate at z=0,
  then ONE content node at `+Z_LAYER` carrying the FlexLayout and all labels/buttons (rule 2). A button's
  internal plate/Button lift is already handled by createLightButton. Do not stagger Z per nesting level.
- Cross-axis fill needs `FlexAlign.Stretch` or explicit FlexItem width/height (rule 6) — the helper's
  createLabel/createLightButton add FlexItems with explicit width/height, so prefer those sizes.
  Call `flex.refreshChildren()` after adding/enabling/disabling children (disabled children are skipped).
- Hide/show by toggling ONE host (`sceneObject.enabled`) that carries backing + content (rule 7).
- Text size is a font number, not cm (rule 5). Starting values (viewing distance ~55–60 cm; tune by
  ratio, ~36 font units ≈ 1 cm of line height is a rough starting assumption — visual check pending):
  big banner 120–160, panel title 56–64, subheader 36–44, body/rows 26–32, small tags 20–24.
  Always give labels a sizeOverride box big enough for the text (wrap allowed in long instructions).
- Additive display: light text (UI_THEME.text / textAccent), light translucent plates; never black/dark
  panels. Racer colours: P1 red #e8322f, P2 blue #2f6fe8, P3 yellow #f2c919, P4 green #2fbf4a
  (use `lighten(hexToColor(hex), 0.35)` for text on plates so it stays bright).
- Theme: System3 only (helper sets Ghost style). Button styles allowed: Primary/Secondary/Ghost/Prism/PrismGhost.
- Logs: prefix `[EBIFRY][UI]`, sparse (build complete, errors). No per-frame prints.
- English UI text.
- Discovery of peers is NOT your job (Main subscribes to you). Do not touch other files.

## Icons (from .clad/steps/icon.json; all on disk)
- play_arrow → `../Icons/play_arrow.png` (START)
- add_circle → `../Icons/add_circle.png` (+ scale up)
- remove → `../Icons/remove.png` (− scale down)
- restart_alt → `../Icons/restart_alt.png` (RESET)
- replay → `../Icons/replay.png` (RETRY)
- open_with → `../Icons/open_with.png` (MOVE handle)

## Verification each module agent must do
- Ensure your file has no TS errors (you cannot run Lens Studio's compiler: re-read your code against the
  helper signatures + the UIKit declarations you used). step-ui will recompile all modules together.
- Return a fragment: {path, class_name, inputs[] (name:type), public_methods[] (exact signatures, declared +
  any added), events[], icons_used[], text_only_fallbacks[], notes/deviations[]}.
