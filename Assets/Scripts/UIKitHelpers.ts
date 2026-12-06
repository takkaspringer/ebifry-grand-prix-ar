// UIKitHelpers.ts — project-local composition helpers for the EbifryGP UI modules.
//
// Authored for this project against the INSTALLED UIKit 4.0.0 / InteractionKit 4.0.0
// declarations (Cache/TypeScript/Src/Packages). This is NOT the checked-in specs-build-ui
// snapshot (its header stamps "LS 5.25", not the active 5.25.1.26112106 build, so the
// exact-version gate failed and it was not copied).
//
// Non-component module. Every Ebifry*UI.ts imports from here so the light (additive-display)
// palette, Z-lift constants and button/label/plate composition exist in exactly one place.

import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent, TextAlignment} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {RoundedRectBlendMode} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleTypes"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {enableDepthOcclusion} from "UIKit.lspkg/Scripts/Utility/UIKitUtilities"

export {TextAlignment, FlexDirection, FlexJustify, FlexAlign}

// ─── Palette (additive display: light text, light translucent plates, never black) ───
export const UI_THEME = {
  text: new vec4(1.0, 0.98, 0.92, 1.0), // warm white
  textMuted: new vec4(0.92, 0.9, 0.82, 1.0),
  textAccent: new vec4(1.0, 0.86, 0.42, 1.0), // fried-batter gold
  plate: new vec4(1.0, 0.95, 0.86, 0.2), // light cream, translucent
  plateStrong: new vec4(1.0, 0.95, 0.86, 0.32),
  plateBorder: new vec4(1.0, 0.84, 0.4, 0.9), // gold rim
  buttonPlate: new vec4(1.0, 0.96, 0.88, 0.3),
  buttonHover: new vec4(1.0, 0.97, 0.9, 0.55),
  buttonDisabled: new vec4(1.0, 0.96, 0.88, 0.08),
  startPlate: new vec4(0.55, 0.92, 0.55, 0.45), // spring green
  startHover: new vec4(0.7, 1.0, 0.7, 0.7)
}

export const RACER_HEX = ["#e8322f", "#2f6fe8", "#f2c919", "#2fbf4a"]

/** Absolute +Z (cm) for the node that begins each stacked coplanar layer (rule 2). */
export const Z_LAYER = 0.08

export function hexToColor(hex: string, alpha: number = 1): vec4 {
  let h = (hex || "").trim()
  if (h.charAt(0) === "#") h = h.substring(1)
  if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2)
  const n = parseInt(h, 16)
  if (h.length !== 6 || isNaN(n)) return new vec4(1, 1, 1, alpha)
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha)
}

/** Lighten a colour toward white (t = 0..1) — keeps racer colours readable on additive display. */
export function lighten(c: vec4, t: number, alpha?: number): vec4 {
  return new vec4(c.x + (1 - c.x) * t, c.y + (1 - c.y) * t, c.z + (1 - c.z) * t, alpha === undefined ? c.w : alpha)
}

export function child(name: string, parent: SceneObject): SceneObject {
  return createChildSceneObjectWithParentLayer(name, parent)
}

export function setLocalZ(obj: SceneObject, z: number): void {
  const t = obj.getTransform()
  const p = t.getLocalPosition()
  t.setLocalPosition(new vec3(p.x, p.y, z))
}

/** Canvas on a screen root (rule 2). Never throws; logs and returns null on failure. */
export function ensureCanvas(root: SceneObject, size: vec2, tag: string): CanvasController | null {
  try {
    const cc = new CanvasController(root)
    cc.ensure(size)
    return cc
  } catch (e) {
    print(tag + " ensureCanvas failed on " + root.name + ": " + e)
    return null
  }
}

export type PlateOptions = {
  cornerRadius?: number
  borderColor?: vec4 | null
  borderSize?: number
  z?: number
}

/** Light translucent backing surface (RoundedRectangle). Not a FlexItem — layout ignores it. */
export function createPlate(
  parent: SceneObject,
  name: string,
  size: vec2,
  color: vec4,
  opts: PlateOptions = {}
): RoundedRectangle {
  const obj = child(name, parent)
  setLocalZ(obj, opts.z !== undefined ? opts.z : 0)
  const rr = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
  rr.size = size
  rr.cornerRadius = opts.cornerRadius !== undefined ? opts.cornerRadius : Math.min(size.x, size.y) * 0.18
  rr.gradient = false
  rr.backgroundColor = color
  rr.blendMode = RoundedRectBlendMode.Normal
  if (opts.borderColor) {
    rr.border = true
    rr.borderSize = opts.borderSize !== undefined ? opts.borderSize : 0.12
    rr.borderColor = opts.borderColor
  }
  rr.onInitialized.add(() => enableDepthOcclusion(rr))
  return rr
}

export type FlexOptions = {
  direction: FlexDirection
  width: number
  height: number
  justify?: FlexJustify
  align?: FlexAlign
  gap?: number
  padding?: number
}

export function createFlex(obj: SceneObject, opts: FlexOptions): FlexLayout {
  const flex = obj.createComponent(FlexLayout.getTypeName()) as FlexLayout
  flex.direction = opts.direction
  flex.width = opts.width
  flex.height = opts.height
  flex.justifyContent = opts.justify !== undefined ? opts.justify : FlexJustify.Center
  flex.alignItems = opts.align !== undefined ? opts.align : FlexAlign.Center
  const gap = opts.gap !== undefined ? opts.gap : 0
  flex.rowGap = gap
  flex.columnGap = gap
  if (opts.padding !== undefined) {
    flex.paddingTop = opts.padding
    flex.paddingBottom = opts.padding
    flex.paddingLeft = opts.padding
    flex.paddingRight = opts.padding
  }
  return flex
}

export type FlexItemOptions = {width?: number; height?: number; grow?: number; shrink?: number}

export function addFlexItem(obj: SceneObject, opts: FlexItemOptions = {}): FlexItem {
  const item = obj.createComponent(FlexItem.getTypeName()) as FlexItem
  if (opts.width !== undefined) item.overrideWidth = opts.width
  if (opts.height !== undefined) item.overrideHeight = opts.height
  if (opts.grow !== undefined) item.flexGrow = opts.grow
  item.flexShrink = opts.shrink !== undefined ? opts.shrink : 0
  return item
}

export type LabelOptions = {
  size: vec2 // cm box for the label (sizeOverride + FlexItem override)
  textSize: number // font number (rule 5), not cm
  color?: vec4
  align?: TextAlignment
  flexItem?: boolean // add a FlexItem sized to `size` (default true)
}

/** Standalone ElementContent label with explicit sizeOverride and light colour override. */
export function createLabel(parent: SceneObject, name: string, text: string, opts: LabelOptions): ElementContent {
  const obj = child(name, parent)
  if (opts.flexItem !== false) addFlexItem(obj, {width: opts.size.x, height: opts.size.y})
  const content = addContentToElement(obj, {
    text: text,
    textSize: opts.textSize,
    sizeOverride: opts.size,
    textAlignment: opts.align !== undefined ? opts.align : TextAlignment.Center
  })
  setLabelColor(content, opts.color || UI_THEME.text)
  return content
}

export function setLabelColor(content: ElementContent, color: vec4): void {
  content.useTextColorOverride = true
  content.textColorOverride = color
}

/** Set text only when it changed (avoids re-measure churn on per-frame updates). */
export function setLabelText(content: ElementContent | null, text: string): void {
  if (!content) return
  if (content.text !== text) content.text = text
}

export type LightButton = {
  root: SceneObject
  button: Button
  plate: RoundedRectangle
  content: ElementContent
  setEnabled: (enabled: boolean) => void
  setHighlighted: (on: boolean) => void
  setBaseColor: (base: vec4, hover?: vec4) => void
}

export type LightButtonOptions = {
  size: vec2 // visual size in cm
  text?: string
  icon?: Texture | null
  iconLayout?: "left" | "right" | "top" | "bottom"
  textSize?: number
  textColor?: vec4
  baseColor?: vec4
  hoverColor?: vec4
  colliderSize?: vec3 // larger-than-visual collider (markers)
  flexItem?: boolean // default true
  onTrigger: () => void
}

/**
 * Pinchable button: light RoundedRectangle plate (z 0) + UIKit Ghost Button lifted +Z_LAYER
 * carrying ElementContent. Hover brightens the plate. Works with IK hand, mouse (Interactive
 * Preview) and LEAF because it is a real UIKit Button / IK Interactable.
 */
export function createLightButton(parent: SceneObject, name: string, opts: LightButtonOptions): LightButton {
  const root = child(name, parent)
  if (opts.flexItem !== false) addFlexItem(root, {width: opts.size.x, height: opts.size.y})

  let base = opts.baseColor || UI_THEME.buttonPlate
  let hover = opts.hoverColor || UI_THEME.buttonHover
  const plate = createPlate(root, "Plate", opts.size, base, {
    cornerRadius: Math.min(opts.size.x, opts.size.y) * 0.22,
    borderColor: UI_THEME.plateBorder,
    borderSize: 0.1,
    z: 0
  })

  const btnObj = child("Button", root)
  setLocalZ(btnObj, Z_LAYER)
  const button = btnObj.createComponent(Button.getTypeName()) as Button
  button.setVariant({theme: "System3", shape: "Rectangle", style: "Ghost"}) // before initialize (rule 3)
  button.size = new vec3(opts.size.x, opts.size.y, 0.6)
  if (opts.colliderSize) {
    button.colliderFitElement = false
    button.colliderSize = opts.colliderSize
  }
  button.initialize()

  const cfg: {text?: string; leadingIcon?: Texture; iconLayout?: string; textSize?: number} = {}
  if (opts.text !== undefined && opts.text !== "") cfg.text = opts.text
  if (opts.icon) {
    cfg.leadingIcon = opts.icon
    cfg.iconLayout = opts.iconLayout || "top"
  }
  if (opts.textSize !== undefined) cfg.textSize = opts.textSize
  const content = addContentToElement(btnObj, cfg)
  setLabelColor(content, opts.textColor || UI_THEME.text)

  let enabled = true
  let highlighted = false
  let hovering = false
  const refresh = () => {
    if (!enabled) plate.backgroundColor = UI_THEME.buttonDisabled
    else if (hovering || highlighted) plate.backgroundColor = hover
    else plate.backgroundColor = base
  }

  // Wire right after initialize() (rule 3) — never deferred.
  button.onHoverEnter.add(() => {
    hovering = true
    refresh()
  })
  button.onHoverExit.add(() => {
    hovering = false
    refresh()
  })
  button.onTriggerUp.add(() => {
    if (!enabled) return
    opts.onTrigger()
  })

  return {
    root,
    button,
    plate,
    content,
    setEnabled: (e: boolean) => {
      enabled = e
      button.inactive = !e
      if (!e) hovering = false
      refresh()
    },
    setHighlighted: (on: boolean) => {
      highlighted = on
      refresh()
    },
    setBaseColor: (b: vec4, h?: vec4) => {
      base = b
      if (h) hover = h
      refresh()
    }
  }
}

/** Rotate obj so its +Z faces the camera. yawOnly keeps it upright (rotation about world Y). */
export function billboard(obj: SceneObject, cameraWorldPos: vec3, yawOnly: boolean = true): void {
  if (!obj) return
  const t = obj.getTransform()
  const p = t.getWorldPosition()
  let dir = cameraWorldPos.sub(p)
  if (yawOnly) dir = new vec3(dir.x, 0, dir.z)
  if (dir.length < 1e-4) return
  t.setWorldRotation(quat.lookAt(dir.normalize(), vec3.up()))
}

/** One-shot timer owned by `script`. Returns the event so callers can cancel/reschedule. */
export function delay(script: BaseScriptComponent, seconds: number, cb: () => void): DelayedCallbackEvent {
  const ev = script.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
  ev.bind(() => cb())
  ev.reset(Math.max(0, seconds))
  return ev
}
