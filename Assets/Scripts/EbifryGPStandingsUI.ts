// EbifryGPStandingsUI.ts — passive standings panel (P1..P4 rows ordered by race position).
// Renders what Main pushes (setRows / setSelected / flashRow / setVisible) and reports
// pinch intent via onRowSelected. Holds no domain state beyond what is needed to render.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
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
  setLabelText,
  createLightButton,
  LightButton,
  delay,
  TextAlignment,
  FlexDirection,
  FlexJustify,
  FlexAlign
} from "./UIKitHelpers"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"

const TAG = "[EBIFRY][UI]"
const PANEL_W = 8
const PANEL_H = 7
const ROW_W = 7.4
const ROW_H = 1.25
const HEADER_H = 0.8
const ROW_COUNT = 4
const FLASH_SEC = 0.6
const DEFAULT_NAMES = ["RED", "BLUE", "YELLOW", "GREEN"]
const FLASH_PLATE = new vec4(1.0, 0.86, 0.42, 0.6)
const FLASH_HOVER = new vec4(1.0, 0.9, 0.55, 0.75)

export type StandingsRow = {
  racerIndex: number
  position: number
  label: string
  colorName: string
  colorHex: string
  lap: number
  totalLaps: number
}

type RowView = {
  button: LightButton
  dot: RoundedRectangle
  racerIndex: number
  colorHex: string
  colorKey: string
}

@component
export class EbifryGPStandingsUI extends BaseScriptComponent {
  @input
  @allowUndefined
  standingsPanel: SceneObject

  private _onRowSelected = new Event<{racerIndex: number}>()
  public readonly onRowSelected: PublicApi<{racerIndex: number}> = this._onRowSelected

  private built = false
  private host: SceneObject | null = null
  private flex: FlexLayout | null = null
  private header: ElementContent | null = null
  private rows: RowView[] = []
  private selected = -1
  private visible = true
  private flashing: {[racerIndex: number]: DelayedCallbackEvent} = {}

  onAwake(): void {
    this.ensureBuilt()
  }

  // ─── Public API (verbatim contract) ───

  setRows(rows: {
    racerIndex: number
    position: number
    label: string
    colorName: string
    colorHex: string
    lap: number
    totalLaps: number
  }[]): void {
    this.ensureBuilt()
    if (this.rows.length === 0 || !rows) return
    const sorted = rows.slice().sort((a, b) => a.position - b.position)
    for (let k = 0; k < this.rows.length; k++) {
      const view = this.rows[k]
      // Row k shows the entry with position k+1; fall back to sorted order.
      let entry: StandingsRow | null = null
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].position === k + 1) {
          entry = sorted[i]
          break
        }
      }
      if (!entry && k < sorted.length) entry = sorted[k]
      if (!entry) {
        view.racerIndex = -1
        setLabelText(view.button.content, "-")
        this.setDot(view, "#ffffff")
        continue
      }
      view.racerIndex = entry.racerIndex
      setLabelText(view.button.content, this.formatRow(entry, k + 1))
      this.setDot(view, entry.colorHex)
    }
    this.applyRowColors()
  }

  flashRow(racerIndex: number): void {
    this.ensureBuilt()
    if (racerIndex < 0) return
    const existing = this.flashing[racerIndex]
    if (existing) {
      existing.reset(FLASH_SEC)
    } else {
      this.flashing[racerIndex] = delay(this, FLASH_SEC, () => {
        delete this.flashing[racerIndex]
        this.applyRowColors()
      })
    }
    this.applyRowColors()
  }

  setSelected(racerIndex: number): void {
    this.ensureBuilt()
    this.selected = racerIndex >= 0 ? racerIndex : -1
    this.applyRowColors()
  }

  setVisible(visible: boolean): void {
    this.ensureBuilt()
    this.visible = visible
    if (this.host) this.host.enabled = visible
  }

  // ─── Build ───

  private ensureBuilt(): void {
    if (this.built) return
    this.built = true
    const root = this.standingsPanel
    if (!root) {
      print(TAG + " EbifryGPStandingsUI: missing root standingsPanel")
      return
    }
    try {
      ensureCanvas(root, new vec2(PANEL_W, PANEL_H), TAG)

      // One host carries backing + content so visibility is a single toggle (rule 7).
      const host = child("StandingsHost", root)
      this.host = host

      createPlate(host, "Backing", new vec2(PANEL_W, PANEL_H), UI_THEME.plate, {
        cornerRadius: 0.5,
        borderColor: UI_THEME.plateBorder,
        borderSize: 0.12,
        z: 0
      })

      const content = child("Content", host)
      setLocalZ(content, Z_LAYER)
      this.flex = createFlex(content, {
        direction: FlexDirection.Column,
        width: PANEL_W,
        height: PANEL_H,
        justify: FlexJustify.Center,
        align: FlexAlign.Center,
        gap: 0.15,
        padding: 0.25
      })

      this.header = createLabel(content, "Header", "STANDINGS", {
        size: new vec2(ROW_W, HEADER_H),
        textSize: 40,
        color: UI_THEME.textAccent,
        align: TextAlignment.Center
      })

      for (let k = 0; k < ROW_COUNT; k++) {
        const rowIdx = k
        const hex = RACER_HEX[k] || "#ffffff"
        const button = createLightButton(content, "Row" + (k + 1), {
          size: new vec2(ROW_W, ROW_H),
          text: (k + 1) + "  P" + (k + 1) + "  " + DEFAULT_NAMES[k] + "  LAP 1",
          textSize: 23,
          textColor: UI_THEME.text,
          onTrigger: () => this.onRowPinched(rowIdx)
        })
        // Racer colour dot at the row's left edge, lifted with the button layer.
        const dot = createPlate(button.root, "Dot", new vec2(0.5, 0.5), hexToColor(hex), {
          cornerRadius: 0.25,
          z: Z_LAYER
        })
        dot.getSceneObject().getTransform().setLocalPosition(new vec3(-ROW_W / 2 + 0.55, 0, Z_LAYER))
        this.rows.push({button, dot, racerIndex: k, colorHex: hex, colorKey: ""})
      }

      this.flex.refreshChildren()
      host.enabled = this.visible
      this.applyRowColors()
      print(TAG + " EbifryGPStandingsUI built")
    } catch (e) {
      print(TAG + " EbifryGPStandingsUI build failed: " + e)
    }
  }

  // ─── Internals ───

  private onRowPinched(rowIdx: number): void {
    const view = this.rows[rowIdx]
    if (!view || view.racerIndex < 0) return
    this._onRowSelected.invoke({racerIndex: view.racerIndex})
  }

  private formatRow(e: StandingsRow, fallbackPos: number): string {
    const pos = e.position > 0 ? e.position : fallbackPos
    const name = (e.colorName || "").toUpperCase()
    const lap = e.totalLaps > 0 ? "LAP " + e.lap + "/" + e.totalLaps : "LAP " + e.lap
    return pos + "  " + (e.label || "") + "  " + name + "  " + lap
  }

  private setDot(view: RowView, hex: string): void {
    if (view.colorHex === hex) return
    view.colorHex = hex
    view.dot.backgroundColor = hexToColor(hex)
  }

  /** Flash > selected > default. Only touches the plate when the state actually changes. */
  private applyRowColors(): void {
    for (let k = 0; k < this.rows.length; k++) {
      const view = this.rows[k]
      let key: string
      let base: vec4
      let hover: vec4
      if (view.racerIndex >= 0 && this.flashing[view.racerIndex]) {
        key = "flash"
        base = FLASH_PLATE
        hover = FLASH_HOVER
      } else if (view.racerIndex >= 0 && view.racerIndex === this.selected) {
        key = "sel:" + view.colorHex
        const c = hexToColor(view.colorHex)
        base = lighten(c, 0.5, 0.45)
        hover = lighten(c, 0.65, 0.65)
      } else {
        key = "base"
        base = UI_THEME.buttonPlate
        hover = UI_THEME.buttonHover
      }
      if (view.colorKey === key) continue
      view.colorKey = key
      view.button.setBaseColor(base, hover)
    }
  }
}
