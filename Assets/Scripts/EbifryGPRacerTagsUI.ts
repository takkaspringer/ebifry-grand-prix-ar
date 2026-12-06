// EbifryGPRacerTagsUI.ts — passive racer tags: pinchable P1..P4 markers, a racer info card,
// and pooled item popups. Renders what Main pushes; reports marker pinches via onMarkerSelected.
// Holds no domain state (only presentation state: positions, visibility, popup timers).

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {
  UI_THEME,
  RACER_HEX,
  Z_LAYER,
  hexToColor,
  lighten,
  child,
  setLocalZ,
  ensureCanvas,
  createPlate,
  createFlex,
  createLabel,
  setLabelColor,
  setLabelText,
  createLightButton,
  LightButton,
  billboard,
  FlexDirection,
  FlexJustify,
  FlexAlign,
  TextAlignment
} from "./UIKitHelpers"

const TAG = "[EBIFRY][UI]"
const RACER_COUNT = 4
const MARKER_SIZE = new vec2(0.9, 0.6)
const MARKER_COLLIDER = new vec3(2.0, 1.6, 1.0)
const MARKER_ALPHA = 0.75
const SELECTED_SCALE = 1.3
const CARD_SIZE = new vec2(6, 2.5)
const POPUP_SIZE = new vec2(5, 1.2)
const POPUP_UP_OFFSET_CM = 1.1

type Popup = {
  host: SceneObject
  label: ElementContent
  timer: DelayedCallbackEvent
}

@component
export class EbifryGPRacerTagsUI extends BaseScriptComponent {
  @input
  @allowUndefined
  racerTags: SceneObject

  private _onMarkerSelected = new Event<{racerIndex: number}>()
  public readonly onMarkerSelected: PublicApi<{racerIndex: number}> = this._onMarkerSelected

  private built = false
  private markerHosts: SceneObject[] = []
  private markerButtons: LightButton[] = []
  private markerPositioned: boolean[] = []
  private markerHasPos: boolean[] = []
  private markerPos: vec3[] = []
  private markerSelected: boolean[] = []
  private markersVisibleFlag: boolean | null = null // null = auto (show once positioned)
  private racerHex: string[] = RACER_HEX.slice()

  private cardHost: SceneObject | null = null
  private cardLines: ElementContent[] = []

  private popups: Popup[] = []

  onAwake(): void {
    this.ensureBuilt()
  }

  // ─── Build ───────────────────────────────────────────────────────────────

  private ensureBuilt(): boolean {
    if (this.built) return this.markerHosts.length > 0
    this.built = true
    if (!this.racerTags) {
      print(TAG + " EbifryGPRacerTagsUI: missing root racerTags")
      return false
    }
    try {
      for (let i = 0; i < RACER_COUNT; i++) this.buildMarker(i)
      this.buildInfoCard()
      for (let i = 0; i < RACER_COUNT; i++) this.buildPopup(i)
      print(TAG + " EbifryGPRacerTagsUI built (4 markers, info card, 4 popups)")
    } catch (e) {
      print(TAG + " EbifryGPRacerTagsUI build failed: " + e)
    }
    return this.markerHosts.length > 0
  }

  private buildMarker(i: number): void {
    const host = child("RacerMarker_P" + (i + 1), this.racerTags)
    ensureCanvas(host, MARKER_SIZE, TAG)
    const base = hexToColor(this.racerHex[i], MARKER_ALPHA)
    const btn = createLightButton(host, "Pill", {
      size: MARKER_SIZE,
      text: "P" + (i + 1),
      textSize: 22,
      textColor: UI_THEME.text,
      baseColor: base,
      hoverColor: lighten(base, 0.35, 0.92),
      colliderSize: MARKER_COLLIDER,
      flexItem: false,
      onTrigger: () => this.triggerMarker(i)
    })
    host.enabled = false
    this.markerHosts.push(host)
    this.markerButtons.push(btn)
    this.markerPositioned.push(false)
    this.markerHasPos.push(false)
    this.markerPos.push(vec3.zero())
    this.markerSelected.push(false)
  }

  private buildInfoCard(): void {
    const host = child("RacerInfoCard", this.racerTags)
    ensureCanvas(host, CARD_SIZE, TAG)
    createPlate(host, "Backing", CARD_SIZE, UI_THEME.plateStrong, {
      cornerRadius: 0.35,
      borderColor: UI_THEME.plateBorder,
      borderSize: 0.1,
      z: 0
    })
    const content = child("Content", host)
    setLocalZ(content, Z_LAYER)
    const flex = createFlex(content, {
      direction: FlexDirection.Column,
      width: CARD_SIZE.x,
      height: CARD_SIZE.y,
      justify: FlexJustify.Center,
      align: FlexAlign.Center,
      gap: 0.05,
      padding: 0.2
    })
    const lineSize = new vec2(5.6, 0.66)
    this.cardLines = [
      createLabel(content, "Header", "P1  RANK 1", {
        size: lineSize,
        textSize: 28,
        color: UI_THEME.textAccent,
        align: TextAlignment.Center
      }),
      createLabel(content, "Speed", "0 km/h", {
        size: lineSize,
        textSize: 26,
        color: UI_THEME.text,
        align: TextAlignment.Center
      }),
      createLabel(content, "Item", "ITEM: -", {
        size: lineSize,
        textSize: 22,
        color: UI_THEME.textMuted,
        align: TextAlignment.Center
      })
    ]
    flex.refreshChildren()
    host.enabled = false
    this.cardHost = host
  }

  private buildPopup(i: number): void {
    const host = child("ItemPopup_P" + (i + 1), this.racerTags)
    ensureCanvas(host, POPUP_SIZE, TAG)
    createPlate(host, "Backing", POPUP_SIZE, UI_THEME.plate, {cornerRadius: 0.3, z: 0})
    const content = child("Content", host)
    setLocalZ(content, Z_LAYER)
    const flex = createFlex(content, {
      direction: FlexDirection.Row,
      width: POPUP_SIZE.x,
      height: POPUP_SIZE.y,
      justify: FlexJustify.Center,
      align: FlexAlign.Center,
      padding: 0.1
    })
    const label = createLabel(content, "Label", "", {
      size: new vec2(4.8, 1.0),
      textSize: 24,
      color: lighten(hexToColor(this.racerHex[i]), 0.35),
      align: TextAlignment.Center
    })
    flex.refreshChildren()
    const timer = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    timer.bind(() => {
      host.enabled = false
    })
    host.enabled = false
    this.popups.push({host, label, timer})
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────

  private validIndex(i: number): boolean {
    return typeof i === "number" && i >= 0 && i < this.markerHosts.length
  }

  private applyMarkerVisibility(i: number): void {
    const show =
      this.markersVisibleFlag === true || (this.markersVisibleFlag !== false && this.markerPositioned[i])
    if (this.markerHosts[i].enabled !== show) this.markerHosts[i].enabled = show
  }

  private rootScaleY(): number {
    if (!this.racerTags) return 1
    const s = this.racerTags.getTransform().getWorldScale().y
    return s > 1e-4 ? s : 1
  }

  private placePopup(i: number): void {
    const p = this.popups[i]
    if (!p || !this.markerHasPos[i]) return
    const up = POPUP_UP_OFFSET_CM * this.rootScaleY()
    const m = this.markerPos[i]
    p.host.getTransform().setWorldPosition(new vec3(m.x, m.y + up, m.z))
  }

  // ─── Public API ──────────────────────────────────────────────────────────

  configureRacers(racers: {label: string; colorHex: string}[]): void {
    if (!this.ensureBuilt() || !racers) return
    for (let i = 0; i < this.markerButtons.length && i < racers.length; i++) {
      const r = racers[i]
      if (!r) continue
      if (r.colorHex) this.racerHex[i] = r.colorHex
      const base = hexToColor(this.racerHex[i], MARKER_ALPHA)
      this.markerButtons[i].setBaseColor(base, lighten(base, 0.35, 0.92))
      if (r.label !== undefined && r.label !== null) setLabelText(this.markerButtons[i].content, r.label)
    }
  }

  setMarkerWorldPosition(racerIndex: number, worldPos: vec3): void {
    if (!this.ensureBuilt() || !this.validIndex(racerIndex) || !worldPos) return
    this.markerHosts[racerIndex].getTransform().setWorldPosition(worldPos)
    this.markerPos[racerIndex] = worldPos
    this.markerHasPos[racerIndex] = true
    if (!this.markerPositioned[racerIndex]) {
      this.markerPositioned[racerIndex] = true
      this.applyMarkerVisibility(racerIndex)
    }
    if (this.popups[racerIndex] && this.popups[racerIndex].host.enabled) this.placePopup(racerIndex)
  }

  setMarkerSelected(racerIndex: number, selected: boolean): void {
    if (!this.ensureBuilt() || !this.validIndex(racerIndex)) return
    const sel = !!selected
    if (this.markerSelected[racerIndex] === sel) return
    this.markerSelected[racerIndex] = sel
    this.markerButtons[racerIndex].setHighlighted(sel)
    const s = sel ? SELECTED_SCALE : 1
    this.markerHosts[racerIndex].getTransform().setLocalScale(new vec3(s, s, s))
  }

  setMarkersVisible(visible: boolean): void {
    if (!this.ensureBuilt()) return
    this.markersVisibleFlag = !!visible
    for (let i = 0; i < this.markerHosts.length; i++) this.applyMarkerVisibility(i)
  }

  showInfoCard(info: {label: string; rank: number; speedKmh: number; itemText: string}, worldPos: vec3): void {
    if (!this.ensureBuilt() || !this.cardHost || !info) return
    const speed = isFinite(info.speedKmh) ? Math.round(info.speedKmh) : 0
    setLabelText(this.cardLines[0], (info.label || "") + "  RANK " + info.rank)
    setLabelText(this.cardLines[1], speed + " km/h")
    setLabelText(this.cardLines[2], "ITEM: " + (info.itemText ? info.itemText : "-"))
    if (worldPos) this.cardHost.getTransform().setWorldPosition(worldPos)
    if (!this.cardHost.enabled) this.cardHost.enabled = true
  }

  hideInfoCard(): void {
    if (!this.ensureBuilt() || !this.cardHost) return
    if (this.cardHost.enabled) this.cardHost.enabled = false
  }

  showItemPopup(racerIndex: number, text: string, colorHex: string, durationSec: number): void {
    if (!this.ensureBuilt() || racerIndex < 0 || racerIndex >= this.popups.length) return
    const p = this.popups[racerIndex]
    setLabelText(p.label, text || "")
    const hex = colorHex || this.racerHex[racerIndex]
    setLabelColor(p.label, lighten(hexToColor(hex), 0.35))
    this.placePopup(racerIndex)
    p.host.enabled = true
    const dur = typeof durationSec === "number" && durationSec > 0 ? durationSec : 1.5
    p.timer.reset(dur) // re-show resets the timer
  }

  hideAllPopups(): void {
    if (!this.ensureBuilt()) return
    for (const p of this.popups) {
      p.timer.cancel()
      p.host.enabled = false
    }
  }

  faceCamera(cameraWorldPos: vec3): void {
    if (!this.ensureBuilt() || !cameraWorldPos) return
    for (const h of this.markerHosts) if (h.enabled) billboard(h, cameraWorldPos, true)
    for (const p of this.popups) if (p.host.enabled) billboard(p.host, cameraWorldPos, true)
    if (this.cardHost && this.cardHost.enabled) billboard(this.cardHost, cameraWorldPos, true)
  }

  /** LEAF hook: same path as a pinch on marker `racerIndex`. */
  triggerMarker(racerIndex: number): void {
    if (typeof racerIndex !== "number" || racerIndex < 0 || racerIndex >= RACER_COUNT) return
    this._onMarkerSelected.invoke({racerIndex: racerIndex})
  }
}
