// EbifryGPBoardsUI.ts — passive-view boards for Ebifry Grand Prix AR:
// TitlePanel, LapTimeBoard, CountdownBanner, FinalLapBanner, ResultsPanel, VirtualTableLabel.
//
// Renders only what Main pushes; holds no race/domain state and emits no events.
// Each root gets ONE runtime "Host" child (Canvas + backing plate at z 0 + one Content node at
// +Z_LAYER with the FlexLayout). Visibility toggles that Host only; root transforms are never
// touched except rotation in faceCamera().

import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {
  UI_THEME,
  Z_LAYER,
  hexToColor,
  lighten,
  child,
  setLocalZ,
  ensureCanvas,
  createPlate,
  createFlex,
  addFlexItem,
  createLabel,
  setLabelColor,
  setLabelText,
  billboard,
  TextAlignment,
  FlexDirection,
  FlexJustify,
  FlexAlign
} from "./UIKitHelpers"

const TAG = "[EBIFRY][UI] EbifryGPBoardsUI:"
const RESULT_ROWS = 4
const DEFAULT_TABLE_LABEL = "VIRTUAL TABLE (preview stand-in)"

type ResultRowView = {
  obj: SceneObject
  pos: ElementContent
  dot: RoundedRectangle
  name: ElementContent
  time: ElementContent
}

export type ResultRowData = {
  position: number
  label: string
  colorHex: string
  timeText: string
  estimated: boolean
}

@component
export class EbifryGPBoardsUI extends BaseScriptComponent {
  @input
  @allowUndefined
  titlePanel: SceneObject

  @input
  @allowUndefined
  lapTimeBoard: SceneObject

  @input
  @allowUndefined
  countdownBanner: SceneObject

  @input
  @allowUndefined
  finalLapBanner: SceneObject

  @input
  @allowUndefined
  resultsPanel: SceneObject

  @input
  @allowUndefined
  virtualTableLabel: SceneObject

  private built = false

  // Hosts (the single toggled node per root)
  private titleHost: SceneObject | null = null
  private lapHost: SceneObject | null = null
  private countdownHost: SceneObject | null = null
  private finalLapHost: SceneObject | null = null
  private resultsHost: SceneObject | null = null
  private tableHost: SceneObject | null = null

  // Labels
  private titleLabel: ElementContent | null = null
  private subtitleLabel: ElementContent | null = null
  private creditLabel: ElementContent | null = null
  private instructionsLabel: ElementContent | null = null
  private lapLabel: ElementContent | null = null
  private lapTimeLabel: ElementContent | null = null
  private countdownLabel: ElementContent | null = null
  private finalLapLabel: ElementContent | null = null
  private resultsHeader: ElementContent | null = null
  private winnerLabel: ElementContent | null = null
  private tableLabel: ElementContent | null = null

  private resultsFlex: FlexLayout | null = null
  private resultRows: ResultRowView[] = []

  onAwake(): void {
    this.ensureBuilt()
  }

  // ─── Build ───────────────────────────────────────────────────────────

  private ensureBuilt(): void {
    if (this.built) return
    this.built = true
    this.safeBuild("titlePanel", this.titlePanel, (r) => this.buildTitle(r))
    this.safeBuild("lapTimeBoard", this.lapTimeBoard, (r) => this.buildLapTime(r))
    this.safeBuild("countdownBanner", this.countdownBanner, (r) => this.buildCountdown(r))
    this.safeBuild("finalLapBanner", this.finalLapBanner, (r) => this.buildFinalLap(r))
    this.safeBuild("resultsPanel", this.resultsPanel, (r) => this.buildResults(r))
    this.safeBuild("virtualTableLabel", this.virtualTableLabel, (r) => this.buildTableLabel(r))

    // Initial visibility: everything hidden (Main drives it) except the table label.
    this.setHost(this.titleHost, false)
    this.setHost(this.lapHost, false)
    this.setHost(this.countdownHost, false)
    this.setHost(this.finalLapHost, false)
    this.setHost(this.resultsHost, false)
    this.setHost(this.tableHost, true)
    print(TAG + " build complete")
  }

  private safeBuild(name: string, root: SceneObject, build: (root: SceneObject) => void): void {
    if (!root || isNull(root)) {
      print("[EBIFRY][UI] EbifryGPBoardsUI: missing root " + name)
      return
    }
    try {
      build(root)
    } catch (e) {
      print(TAG + " build failed for " + name + ": " + e)
    }
  }

  /** Host under root: Canvas, optional backing plate at z 0, Content (+Z_LAYER) carrying the FlexLayout. */
  private makeHost(
    root: SceneObject,
    size: vec2,
    plateColor: vec4 | null,
    border: boolean,
    direction: FlexDirection,
    gap: number,
    padding: number
  ): {host: SceneObject; content: SceneObject; flex: FlexLayout} {
    const host = child("Host", root)
    ensureCanvas(host, size, TAG)
    if (plateColor) {
      createPlate(host, "Backing", size, plateColor, {
        cornerRadius: Math.min(size.x, size.y) * 0.2,
        borderColor: border ? UI_THEME.plateBorder : null,
        borderSize: 0.12,
        z: 0
      })
    }
    const content = child("Content", host)
    setLocalZ(content, Z_LAYER)
    const flex = createFlex(content, {
      direction: direction,
      width: size.x,
      height: size.y,
      justify: FlexJustify.Center,
      align: FlexAlign.Center,
      gap: gap,
      padding: padding
    })
    return {host, content, flex}
  }

  private buildTitle(root: SceneObject): void {
    const size = new vec2(19, 7)
    const h = this.makeHost(root, size, UI_THEME.plate, true, FlexDirection.Column, 0.15, 0.4)
    this.titleHost = h.host
    const w = size.x - 1.2
    this.titleLabel = createLabel(h.content, "Title", "EBIFRY GRAND PRIX AR", {
      size: new vec2(w, 1.5),
      textSize: 50,
      color: UI_THEME.textAccent
    })
    this.subtitleLabel = createLabel(h.content, "Subtitle", "Tsuruma Park Table Race", {
      size: new vec2(w, 0.9),
      textSize: 34,
      color: UI_THEME.text
    })
    this.creditLabel = createLabel(h.content, "Credit", "Created by Kato / 果糖", {
      size: new vec2(w, 0.7),
      textSize: 22,
      color: UI_THEME.textMuted
    })
    this.instructionsLabel = createLabel(
      h.content,
      "Instructions",
      "Pinch START to race. Pinch a marker or a standings row to follow a racer. +/- to resize, drag the handle to move.",
      {size: new vec2(w, 2.4), textSize: 20, color: UI_THEME.textMuted}
    )
    h.flex.refreshChildren()
  }

  private buildLapTime(root: SceneObject): void {
    const size = new vec2(12, 3)
    const h = this.makeHost(root, size, UI_THEME.plate, true, FlexDirection.Row, 0.4, 0.3)
    this.lapHost = h.host
    this.lapLabel = createLabel(h.content, "Lap", "LAP 1/3", {
      size: new vec2(5.4, 2.2),
      textSize: 42,
      color: UI_THEME.textAccent
    })
    this.lapTimeLabel = createLabel(h.content, "Time", "0:00.0", {
      size: new vec2(5.4, 2.2),
      textSize: 42,
      color: UI_THEME.text
    })
    h.flex.refreshChildren()
  }

  private buildCountdown(root: SceneObject): void {
    const size = new vec2(8, 5)
    // Light/no plate: no backing, just one huge label on the content layer.
    const h = this.makeHost(root, size, null, false, FlexDirection.Column, 0, 0.2)
    this.countdownHost = h.host
    this.countdownLabel = createLabel(h.content, "Count", "3", {
      size: new vec2(7.6, 4.6),
      textSize: 150,
      color: UI_THEME.textAccent
    })
    h.flex.refreshChildren()
  }

  private buildFinalLap(root: SceneObject): void {
    const size = new vec2(12, 3)
    const h = this.makeHost(root, size, UI_THEME.plate, true, FlexDirection.Column, 0, 0.3)
    this.finalLapHost = h.host
    this.finalLapLabel = createLabel(h.content, "FinalLap", "FINAL LAP!", {
      size: new vec2(11.4, 2.4),
      textSize: 84,
      color: UI_THEME.textAccent
    })
    h.flex.refreshChildren()
  }

  private buildResults(root: SceneObject): void {
    const size = new vec2(16, 10)
    const h = this.makeHost(root, size, UI_THEME.plateStrong, true, FlexDirection.Column, 0.15, 0.4)
    this.resultsHost = h.host
    this.resultsFlex = h.flex
    const w = size.x - 1.0
    this.resultsHeader = createLabel(h.content, "Header", "FINISH!", {
      size: new vec2(w, 1.4),
      textSize: 60,
      color: UI_THEME.textAccent
    })
    this.winnerLabel = createLabel(h.content, "Winner", "WINNER: -", {
      size: new vec2(w, 1.1),
      textSize: 40,
      color: UI_THEME.text
    })
    this.resultRows = []
    for (let i = 0; i < RESULT_ROWS; i++) {
      const rowObj = child("Row" + (i + 1), h.content)
      addFlexItem(rowObj, {width: w, height: 1.2})
      const rowFlex = createFlex(rowObj, {
        direction: FlexDirection.Row,
        width: w,
        height: 1.2,
        justify: FlexJustify.Center,
        align: FlexAlign.Center,
        gap: 0.3
      })
      const pos = createLabel(rowObj, "Pos", "", {
        size: new vec2(1.6, 1.1),
        textSize: 30,
        color: UI_THEME.text
      })
      const dotObj = child("DotHolder", rowObj)
      addFlexItem(dotObj, {width: 0.7, height: 0.7})
      const dot = createPlate(dotObj, "Dot", new vec2(0.6, 0.6), new vec4(1, 1, 1, 0.9), {cornerRadius: 0.3, z: 0})
      const name = createLabel(rowObj, "Name", "", {
        size: new vec2(6.6, 1.1),
        textSize: 30,
        color: UI_THEME.text,
        align: TextAlignment.Left
      })
      const time = createLabel(rowObj, "Time", "", {
        size: new vec2(5.2, 1.1),
        textSize: 30,
        color: UI_THEME.text,
        align: TextAlignment.Right
      })
      rowFlex.refreshChildren()
      this.resultRows.push({obj: rowObj, pos, dot, name, time})
    }
    h.flex.refreshChildren()
  }

  private buildTableLabel(root: SceneObject): void {
    const size = new vec2(22, 1.6)
    // Plain label, very faint plate (no border).
    const h = this.makeHost(root, size, new vec4(1.0, 0.95, 0.86, 0.06), false, FlexDirection.Column, 0, 0.1)
    this.tableHost = h.host
    this.tableLabel = createLabel(h.content, "Label", DEFAULT_TABLE_LABEL, {
      size: new vec2(21.6, 1.4),
      textSize: 36,
      color: UI_THEME.textMuted
    })
    h.flex.refreshChildren()
  }

  private setHost(host: SceneObject | null, visible: boolean): void {
    if (host && !isNull(host)) host.enabled = visible
  }

  private static ordinal(n: number): string {
    const v = Math.floor(n)
    const m100 = v % 100
    if (m100 >= 11 && m100 <= 13) return v + "th"
    switch (v % 10) {
      case 1:
        return v + "st"
      case 2:
        return v + "nd"
      case 3:
        return v + "rd"
      default:
        return v + "th"
    }
  }

  // ─── Public API ──────────────────────────────────────────────────────

  public showTitle(title: string, subtitle: string, instructions: string): void {
    this.ensureBuilt()
    setLabelText(this.titleLabel, title)
    setLabelText(this.subtitleLabel, subtitle)
    setLabelText(this.instructionsLabel, instructions)
    this.setHost(this.titleHost, true)
  }

  public hideTitle(): void {
    this.ensureBuilt()
    this.setHost(this.titleHost, false)
  }

  /** Per-frame safe: only re-sets text when it changed. Does not change visibility. */
  public setLapTime(lap: number, totalLaps: number, timeText: string): void {
    this.ensureBuilt()
    setLabelText(this.lapLabel, "LAP " + lap + "/" + totalLaps)
    setLabelText(this.lapTimeLabel, timeText)
  }

  public setLapTimeVisible(visible: boolean): void {
    this.ensureBuilt()
    this.setHost(this.lapHost, visible)
  }

  public showCountdown(text: string): void {
    this.ensureBuilt()
    setLabelText(this.countdownLabel, text)
    this.setHost(this.countdownHost, true)
  }

  public hideCountdown(): void {
    this.ensureBuilt()
    this.setHost(this.countdownHost, false)
  }

  public showFinalLap(): void {
    this.ensureBuilt()
    this.setHost(this.finalLapHost, true)
  }

  public hideFinalLap(): void {
    this.ensureBuilt()
    this.setHost(this.finalLapHost, false)
  }

  public showResults(
    winnerText: string,
    rows: {position: number; label: string; colorHex: string; timeText: string; estimated: boolean}[]
  ): void {
    this.ensureBuilt()
    setLabelText(this.winnerLabel, winnerText)
    const data = rows || []
    for (let i = 0; i < this.resultRows.length; i++) {
      const view = this.resultRows[i]
      const r = data[i]
      if (!r) {
        view.obj.enabled = false
        continue
      }
      view.obj.enabled = true
      const base = hexToColor(r.colorHex)
      const tint = lighten(base, 0.35, 1)
      setLabelText(view.pos, EbifryGPBoardsUI.ordinal(r.position))
      setLabelText(view.name, r.label)
      setLabelColor(view.name, tint)
      setLabelText(view.time, r.timeText + (r.estimated ? " (est.)" : ""))
      setLabelColor(view.time, r.estimated ? UI_THEME.textMuted : UI_THEME.text)
      view.dot.backgroundColor = lighten(base, 0.15, 0.95)
    }
    if (this.resultsFlex) this.resultsFlex.refreshChildren()
    this.setHost(this.resultsHost, true)
  }

  public hideResults(): void {
    this.ensureBuilt()
    this.setHost(this.resultsHost, false)
  }

  public setTableLabel(text: string): void {
    this.ensureBuilt()
    setLabelText(this.tableLabel, text)
  }

  /** Yaw-only billboard of CountdownBanner, FinalLapBanner, ResultsPanel roots (rotation only). */
  public faceCamera(cameraWorldPos: vec3): void {
    this.ensureBuilt()
    if (!cameraWorldPos) return
    if (this.countdownBanner && !isNull(this.countdownBanner)) billboard(this.countdownBanner, cameraWorldPos, true)
    if (this.finalLapBanner && !isNull(this.finalLapBanner)) billboard(this.finalLapBanner, cameraWorldPos, true)
    if (this.resultsPanel && !isNull(this.resultsPanel)) billboard(this.resultsPanel, cameraWorldPos, true)
  }
}
