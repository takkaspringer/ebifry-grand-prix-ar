// EbifryGPControlsUI.ts — passive view for the diorama base controls:
//   PreRaceControls row (START, −, scale readout, +, RESET), PostRaceControls row (RETRY, RESET)
//   and the MoveHandle grab bar (reports drag world points on the handle's horizontal plane).
// Holds no domain state: renders what is pushed, reports intent via events.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {InteractorEvent} from "InteractionKit.lspkg/Core/Interactor/InteractorEvent"
import {Interactor} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {
  UI_THEME,
  Z_LAYER,
  child,
  setLocalZ,
  ensureCanvas,
  createPlate,
  createFlex,
  addFlexItem,
  createLabel,
  setLabelText,
  createLightButton,
  LightButton,
  FlexDirection,
  FlexJustify,
  FlexAlign,
  TextAlignment
} from "./UIKitHelpers"

const TAG = "[EBIFRY][UI]"

type ControlsMode = "PreRace" | "Countdown" | "Racing" | "Finished"

@component
export class EbifryGPControlsUI extends BaseScriptComponent {
  @input
  @allowUndefined
  preRaceControls: SceneObject

  @input
  @allowUndefined
  postRaceControls: SceneObject

  @input
  @allowUndefined
  moveHandle: SceneObject

  // ─── Events ───
  private _onStart = new Event<void>()
  public readonly onStart: PublicApi<void> = this._onStart
  private _onScaleDown = new Event<void>()
  public readonly onScaleDown: PublicApi<void> = this._onScaleDown
  private _onScaleUp = new Event<void>()
  public readonly onScaleUp: PublicApi<void> = this._onScaleUp
  private _onReset = new Event<void>()
  public readonly onReset: PublicApi<void> = this._onReset
  private _onRetry = new Event<void>()
  public readonly onRetry: PublicApi<void> = this._onRetry
  private _onMoveDragStart = new Event<{worldPoint: vec3}>()
  public readonly onMoveDragStart: PublicApi<{worldPoint: vec3}> = this._onMoveDragStart
  private _onMoveDrag = new Event<{worldPoint: vec3}>()
  public readonly onMoveDrag: PublicApi<{worldPoint: vec3}> = this._onMoveDrag
  private _onMoveDragEnd = new Event<void>()
  public readonly onMoveDragEnd: PublicApi<void> = this._onMoveDragEnd

  // ─── View state ───
  private built = false
  private mode: ControlsMode = "PreRace"
  private scaleText = "x1.00"
  private canScaleDown = true
  private canScaleUp = true
  private moveEnabled = true

  private preHost: SceneObject | null = null
  private preFlex: FlexLayout | null = null
  private startBtn: LightButton | null = null
  private downBtn: LightButton | null = null
  private upBtn: LightButton | null = null
  private preResetBtn: LightButton | null = null
  private scaleLabelHost: SceneObject | null = null
  private scaleLabel: ElementContent | null = null

  private postHost: SceneObject | null = null
  private postFlex: FlexLayout | null = null

  private moveBtn: LightButton | null = null

  // Drag tracking
  private dragActive = false // trigger held on the handle
  private dragStarted = false // onMoveDragStart emitted
  private dragInteractor: Interactor | null = null
  private dragPlaneY = 0

  onAwake(): void {
    this.ensureBuilt()
  }

  // ─── Public API (verbatim) ───

  public setMode(mode: "PreRace" | "Countdown" | "Racing" | "Finished"): void {
    this.ensureBuilt()
    this.mode = mode
    this.applyMode()
  }

  public setScaleLabel(text: string): void {
    this.ensureBuilt()
    this.scaleText = text
    setLabelText(this.scaleLabel, text)
  }

  public setScaleButtonsEnabled(canScaleDown: boolean, canScaleUp: boolean): void {
    this.ensureBuilt()
    this.canScaleDown = canScaleDown
    this.canScaleUp = canScaleUp
    if (this.downBtn) this.downBtn.setEnabled(canScaleDown)
    if (this.upBtn) this.upBtn.setEnabled(canScaleUp)
  }

  public setMoveEnabled(enabled: boolean): void {
    this.ensureBuilt()
    this.moveEnabled = enabled
    if (this.moveBtn) this.moveBtn.setEnabled(enabled)
    if (!enabled) this.finishDrag()
  }

  // ─── Added LEAF / test hooks ───

  public triggerStart(): void {
    this._onStart.invoke()
  }

  public triggerScaleDown(): void {
    this._onScaleDown.invoke()
  }

  public triggerScaleUp(): void {
    this._onScaleUp.invoke()
  }

  public triggerReset(): void {
    this._onReset.invoke()
  }

  public triggerRetry(): void {
    this._onRetry.invoke()
  }

  /** Emits onMoveDragStart(first) / onMoveDrag(each) / onMoveDragEnd. No-op when move is disabled. */
  public simulateMoveDrag(worldPoints: vec3[]): void {
    this.ensureBuilt()
    if (!this.moveEnabled || !worldPoints || worldPoints.length === 0) return
    this._onMoveDragStart.invoke({worldPoint: worldPoints[0]})
    for (let i = 0; i < worldPoints.length; i++) {
      this._onMoveDrag.invoke({worldPoint: worldPoints[i]})
    }
    this._onMoveDragEnd.invoke()
  }

  // ─── Build ───

  private loadIcon(path: string): Texture | null {
    // Exact literal paths only (switch keeps requireAsset arguments literal).
    try {
      switch (path) {
        case "play_arrow":
          return requireAsset("../Icons/play_arrow.png") as Texture
        case "remove":
          return requireAsset("../Icons/remove.png") as Texture
        case "add_circle":
          return requireAsset("../Icons/add_circle.png") as Texture
        case "restart_alt":
          return requireAsset("../Icons/restart_alt.png") as Texture
        case "replay":
          return requireAsset("../Icons/replay.png") as Texture
        case "open_with":
          return requireAsset("../Icons/open_with.png") as Texture
      }
    } catch (e) {
      print(TAG + " EbifryGPControlsUI: icon " + path + " failed, text-only fallback: " + e)
    }
    return null
  }

  private ensureBuilt(): void {
    if (this.built) return
    this.built = true
    try {
      this.buildPreRace()
    } catch (e) {
      print(TAG + " EbifryGPControlsUI: PreRace build failed: " + e)
    }
    try {
      this.buildPostRace()
    } catch (e) {
      print(TAG + " EbifryGPControlsUI: PostRace build failed: " + e)
    }
    try {
      this.buildMoveHandle()
    } catch (e) {
      print(TAG + " EbifryGPControlsUI: MoveHandle build failed: " + e)
    }
    this.applyMode()
    print(TAG + " EbifryGPControlsUI: build complete")
  }

  private buildPreRace(): void {
    const root = this.preRaceControls
    if (!root) {
      print(TAG + " EbifryGPControlsUI: missing root preRaceControls")
      return
    }
    const size = new vec2(22, 5)
    ensureCanvas(root, size, TAG)
    const host = child("PreRaceHost", root)
    this.preHost = host
    createPlate(host, "Backing", size, UI_THEME.plate, {borderColor: UI_THEME.plateBorder, borderSize: 0.1, z: 0})

    const row = child("Row", host)
    setLocalZ(row, Z_LAYER)
    this.preFlex = createFlex(row, {
      direction: FlexDirection.Row,
      width: size.x,
      height: size.y,
      justify: FlexJustify.Center,
      align: FlexAlign.Center,
      gap: 0.5
    })

    const btnSize = new vec2(4, 4)
    const playIcon = this.loadIcon("play_arrow")
    this.startBtn = createLightButton(row, "StartButton", {
      size: btnSize,
      text: "START",
      icon: playIcon,
      iconLayout: "top",
      textSize: 24,
      baseColor: UI_THEME.startPlate,
      hoverColor: UI_THEME.startHover,
      onTrigger: () => this._onStart.invoke()
    })

    const removeIcon = this.loadIcon("remove")
    this.downBtn = createLightButton(row, "ScaleDownButton", {
      size: btnSize,
      text: removeIcon ? "" : "−",
      icon: removeIcon,
      iconLayout: "top",
      textSize: removeIcon ? 24 : 56,
      onTrigger: () => this._onScaleDown.invoke()
    })

    const labelHost = child("ScaleReadout", row)
    addFlexItem(labelHost, {width: 3, height: 4})
    this.scaleLabelHost = labelHost
    this.scaleLabel = createLabel(labelHost, "Text", this.scaleText, {
      size: new vec2(3, 4),
      textSize: 32,
      color: UI_THEME.textAccent,
      align: TextAlignment.Center,
      flexItem: false
    })

    const addIcon = this.loadIcon("add_circle")
    this.upBtn = createLightButton(row, "ScaleUpButton", {
      size: btnSize,
      text: addIcon ? "" : "+",
      icon: addIcon,
      iconLayout: "top",
      textSize: addIcon ? 24 : 56,
      onTrigger: () => this._onScaleUp.invoke()
    })

    this.preResetBtn = createLightButton(row, "ResetButton", {
      size: btnSize,
      text: "RESET",
      icon: this.loadIcon("restart_alt"),
      iconLayout: "top",
      textSize: 24,
      onTrigger: () => this._onReset.invoke()
    })

    this.downBtn.setEnabled(this.canScaleDown)
    this.upBtn.setEnabled(this.canScaleUp)
    this.preFlex.refreshChildren()
  }

  private buildPostRace(): void {
    const root = this.postRaceControls
    if (!root) {
      print(TAG + " EbifryGPControlsUI: missing root postRaceControls")
      return
    }
    const size = new vec2(22, 5)
    ensureCanvas(root, size, TAG)
    const host = child("PostRaceHost", root)
    this.postHost = host
    createPlate(host, "Backing", size, UI_THEME.plate, {borderColor: UI_THEME.plateBorder, borderSize: 0.1, z: 0})

    const row = child("Row", host)
    setLocalZ(row, Z_LAYER)
    this.postFlex = createFlex(row, {
      direction: FlexDirection.Row,
      width: size.x,
      height: size.y,
      justify: FlexJustify.Center,
      align: FlexAlign.Center,
      gap: 0.5
    })

    const btnSize = new vec2(4, 4)
    createLightButton(row, "RetryButton", {
      size: btnSize,
      text: "RETRY",
      icon: this.loadIcon("replay"),
      iconLayout: "top",
      textSize: 24,
      baseColor: UI_THEME.startPlate,
      hoverColor: UI_THEME.startHover,
      onTrigger: () => this._onRetry.invoke()
    })
    createLightButton(row, "ResetButton", {
      size: btnSize,
      text: "RESET",
      icon: this.loadIcon("restart_alt"),
      iconLayout: "top",
      textSize: 24,
      onTrigger: () => this._onReset.invoke()
    })
    this.postFlex.refreshChildren()
  }

  private buildMoveHandle(): void {
    const root = this.moveHandle
    if (!root) {
      print(TAG + " EbifryGPControlsUI: missing root moveHandle")
      return
    }
    const size = new vec2(5, 1.2)
    ensureCanvas(root, size, TAG)
    this.moveBtn = createLightButton(root, "MoveGrab", {
      size: size,
      text: "MOVE",
      icon: this.loadIcon("open_with"),
      iconLayout: "left",
      textSize: 22,
      colliderSize: new vec3(5.6, 2, 1.5),
      flexItem: false,
      onTrigger: () => {} // drag is reported via the Interactable trigger events below
    })
    this.moveBtn.setEnabled(this.moveEnabled)

    const interactable = this.moveBtn.button.interactable
    if (!interactable) {
      print(TAG + " EbifryGPControlsUI: MoveHandle interactable unavailable; drag disabled (simulateMoveDrag still works)")
      return
    }
    interactable.onTriggerStart.add((e: InteractorEvent) => this.handleDragStart(e))
    interactable.onTriggerUpdate.add((e: InteractorEvent) => this.handleDragUpdate(e))
    interactable.onTriggerEnd.add((e: InteractorEvent) => this.handleDragEnd(e))
    interactable.onTriggerEndOutside.add((e: InteractorEvent) => this.handleDragEnd(e))
    interactable.onTriggerCanceled.add((e: InteractorEvent) => this.handleDragEnd(e))
  }

  // ─── Mode ───

  private applyMode(): void {
    const finished = this.mode === "Finished"
    if (this.preHost) this.preHost.enabled = this.mode === "PreRace" // hide the whole row during countdown/race so it never covers the track
    if (this.postHost) this.postHost.enabled = finished

    const full = this.mode === "PreRace"
    if (this.startBtn) this.startBtn.root.enabled = full
    if (this.downBtn) this.downBtn.root.enabled = full
    if (this.scaleLabelHost) this.scaleLabelHost.enabled = full
    if (this.upBtn) this.upBtn.root.enabled = full
    if (this.preResetBtn) this.preResetBtn.root.enabled = true
    if (this.preFlex) this.preFlex.refreshChildren()
    if (this.postFlex && finished) this.postFlex.refreshChildren()
  }

  // ─── Drag ───

  private handleDragStart(e: InteractorEvent): void {
    if (!this.moveEnabled || this.dragActive) return
    this.dragActive = true
    this.dragStarted = false
    this.dragInteractor = e.interactor
    this.dragPlaneY = this.moveHandle ? this.moveHandle.getTransform().getWorldPosition().y : 0
    const p = this.computeWorldPoint(e)
    if (p) {
      this.dragStarted = true
      this._onMoveDragStart.invoke({worldPoint: p})
    }
  }

  private handleDragUpdate(e: InteractorEvent): void {
    if (!this.dragActive || !this.moveEnabled) return
    if (this.dragInteractor && e.interactor !== this.dragInteractor) return
    const p = this.computeWorldPoint(e)
    if (!p) return
    if (!this.dragStarted) {
      this.dragStarted = true
      this._onMoveDragStart.invoke({worldPoint: p})
    }
    this._onMoveDrag.invoke({worldPoint: p})
  }

  private handleDragEnd(e: InteractorEvent): void {
    if (!this.dragActive) return
    if (this.dragInteractor && e.interactor !== this.dragInteractor) return
    this.finishDrag()
  }

  /** Ends the current drag; emits onMoveDragEnd exactly once if a start was emitted. */
  private finishDrag(): void {
    const emit = this.dragActive && this.dragStarted
    this.dragActive = false
    this.dragStarted = false
    this.dragInteractor = null
    if (emit) this._onMoveDragEnd.invoke()
  }

  private computeWorldPoint(e: InteractorEvent): vec3 | null {
    const it = e && e.interactor
    if (!it) return null
    const s = it.startPoint
    const d = it.direction
    if (s && d && Math.abs(d.y) > 1e-4) {
      const t = (this.dragPlaneY - s.y) / d.y
      if (t > 0) return s.add(d.uniformScale(t))
    }
    if (it.planecastPoint) return it.planecastPoint
    if (it.targetHitPosition) return it.targetHitPosition
    return null
  }
}
