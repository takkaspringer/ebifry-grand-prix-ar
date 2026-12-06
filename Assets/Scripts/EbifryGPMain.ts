/**
 * EbifryGPMain.ts — entry orchestrator for EBIFRY GRAND PRIX AR (component on "EbifryGP").
 *
 * Owns: phase state machine (PreRace / Countdown / Racing / Finished), selection, timeScale,
 *       the LEAF public API + [EBIFRY] logs, per-frame tick (RaceSim -> Items -> events -> audio/UI/visuals).
 * @input: audio + diorama controllers, 4 UI modules, DioramaRoot, vertex-colour material,
 *         optional VirtualTable root / camera, balance + item + visual knobs.
 * Size reason: ~45 Inspector knobs (balance/items/colours) plus the full LEAF public API live here by plan.
 * Must not: build geometry itself (CourseBuilder / RacerVisuals do), create text/UIKit
 *           (UI modules do), call sibling ScriptComponents from onAwake (OnStartEvent only).
 */
import { COURSE_POINTS, COURSE_LAPS } from "./Data/CourseData";
import {
    log,
    SCENE,
    RACER_COUNT,
    RACER_LABELS,
    RACER_COLOR_NAMES,
    RACER_COLOR_HEX,
    ITEM_LABELS,
    ITEM_COLOR_HEX,
    ITEM_IDS,
    RacePhase,
    SfxName,
    SimConfig,
    ItemConfig,
    VisualConfig,
    SimEvent,
    ItemEvent,
    TrackPath,
    formatTime,
    findOrCreateChild,
    findRootByName,
    findCameraObject,
} from "./EbifryGPSceneContracts";
import { RaceSim } from "./EbifryGPRaceSim";
import { ItemSystem } from "./EbifryGPItems";
import { buildCourse, buildPodiumSteps } from "./EbifryGPCourseBuilder";
import { RacerVisuals } from "./EbifryGPRacerVisuals";
import { EbifryGPAudioController } from "./EbifryGPAudioController";
import { EbifryGPDioramaController } from "./EbifryGPDioramaController";
import { EbifryGPBoardsUI } from "./EbifryGPBoardsUI";
import { EbifryGPStandingsUI } from "./EbifryGPStandingsUI";
import { EbifryGPControlsUI } from "./EbifryGPControlsUI";
import { EbifryGPRacerTagsUI } from "./EbifryGPRacerTagsUI";

const COUNTDOWN_TEXTS = ["3", "2", "1", "GO"];
const ITEM_SFX: { [id: string]: SfxName } = {
    boost: "BoostWhoosh",
    barrier: "BarrierShimmer",
    lemon: "LemonZap",
    tartar: "TartarSplat",
    giant: "GiantBoing",
    frozen: "FreezeCrackle",
};

@component
export class EbifryGPMain extends BaseScriptComponent {
    // ---- Debug ----
    @input
    debugColliders: boolean = false;

    // ---- Controllers + UI (wired by bootstrap) ----
    @input
    audio: EbifryGPAudioController;
    @input
    diorama: EbifryGPDioramaController;
    @input
    boardsUI: EbifryGPBoardsUI;
    @input
    standingsUI: EbifryGPStandingsUI;
    @input
    controlsUI: EbifryGPControlsUI;
    @input
    racerTagsUI: EbifryGPRacerTagsUI;

    // ---- Scene refs ----
    @input
    dioramaRoot: SceneObject;
    @input
    @hint("SimpleVertexBaseColor vertexBaseColorMaterial — used by every code-built mesh")
    vertexColorMaterial: Material;
    @input
    @allowUndefined
    virtualTableRoot: SceneObject;
    @input
    @allowUndefined
    cameraObject: SceneObject;

    // ---- Race settings ----
    @input
    laps: number = 3;
    @input
    countdownStepSec: number = 1.0;
    @input
    finishCutoffSec: number = 15;
    @input
    initialTimeScale: number = 1;
    @input
    racerScale: number = 0.022;
    @input
    racerLengthCm: number = 2.6;
    @input
    markerHeightCm: number = 1.3;
    @input
    infoCardHeightCm: number = 4.4;

    // ---- Course colours ----
    @input
    @widget(new ColorWidget())
    roadColor: vec4 = new vec4(0.86, 0.83, 0.76, 1);
    @input
    @widget(new ColorWidget())
    grassColor: vec4 = new vec4(0.55, 0.82, 0.42, 1);
    @input
    @widget(new ColorWidget())
    kerbRedColor: vec4 = new vec4(0.93, 0.3, 0.27, 1);
    @input
    @widget(new ColorWidget())
    kerbWhiteColor: vec4 = new vec4(1, 1, 1, 1);
    @input
    @widget(new ColorWidget())
    racerColor1: vec4 = new vec4(0.91, 0.196, 0.184, 1);
    @input
    @widget(new ColorWidget())
    racerColor2: vec4 = new vec4(0.184, 0.435, 0.91, 1);
    @input
    @widget(new ColorWidget())
    racerColor3: vec4 = new vec4(0.949, 0.788, 0.098, 1);
    @input
    @widget(new ColorWidget())
    racerColor4: vec4 = new vec4(0.184, 0.749, 0.29, 1);

    // ---- Race balance ----
    @ui.group_start("Race Balance")
    @input
    baseSpeedCmS: number = 3.0;
    @input
    topSpeedVariation: number = 0.06;
    @input
    cornerSlowdown: number = 0.35;
    @input
    driftCurvatureThreshold: number = 0.45;
    @input
    driftYawDeg: number = 15;
    @input
    formNoise: number = 0.04;
    @input
    rubberBand: number = 0.05;
    @input
    overtakeLateralSpeed: number = 1.2;
    @input
    laneMaxOffsetCm: number = 0.8;
    @ui.group_end

    // ---- Items ----
    @ui.group_start("Items")
    @input
    itemBoxRespawnSec: number = 3;
    @input
    weightBoost: number = 14;
    @input
    weightBarrier: number = 9;
    @input
    weightLemon: number = 9;
    @input
    weightTartar: number = 8;
    @input
    weightGiant: number = 7;
    @input
    weightFrozen: number = 7;
    @input
    boostMul: number = 1.45;
    @input
    boostSec: number = 1.6;
    @input
    barrierSec: number = 8;
    @input
    lemonRadiusCm: number = 6;
    @input
    lemonMul: number = 0.6;
    @input
    lemonSec: number = 2;
    @input
    trapLifeSec: number = 10;
    @input
    trapSpinSec: number = 0.9;
    @input
    giantScale: number = 2;
    @input
    giantSec: number = 6;
    @input
    bumpPushCm: number = 2.5;
    @input
    frozenMul: number = 0.6;
    @input
    frozenSec: number = 1.8;
    @ui.group_end

    // ---- Visual FX ----
    @ui.group_start("Visual FX")
    @input
    sparkCount: number = 12;
    @input
    trailLength: number = 40;
    @input
    ringGlow: number = 0.3;
    @input
    confettiCount: number = 60;
    @ui.group_end

    // ================= Public state (LEAF) =================
    state: RacePhase = "PreRace";
    selectedIndex: number = -1;
    scaleStep: number = 1.0;
    finishOrder: number[] = [];
    finishTimes: number[] = [-1, -1, -1, -1];
    finishEstimated: boolean[] = [false, false, false, false];
    lastItemEvents: { t: number; racer: number; item: string; target: number; blocked: boolean }[] = [];
    finalLapShown: boolean = false;
    raceTime: number = 0;
    timeScale: number = 1;

    // ================= Internals =================
    private path: TrackPath;
    private sim: RaceSim;
    private items: ItemSystem;
    private visuals: RacerVisuals;
    private started = false;
    private ready = false;
    private countdownIndex = 0;
    private countdownT = 0;
    private goBannerT = -1;
    private finalLapBannerT = -1;
    private standingsT = 0;
    private lapBoardT = 0;
    private lastRankKey = "";
    private camObj: SceneObject | null = null;
    private sfxThisFrame: { [name: string]: boolean } = {};

    onAwake(): void {
        (global as any).EbifryGP = this;
        this.timeScale = this.clampTimeScale(this.initialTimeScale);

        const missing: string[] = [];
        if (!this.audio) missing.push("audio");
        if (!this.diorama) missing.push("diorama");
        if (!this.boardsUI) missing.push("boardsUI");
        if (!this.standingsUI) missing.push("standingsUI");
        if (!this.controlsUI) missing.push("controlsUI");
        if (!this.racerTagsUI) missing.push("racerTagsUI");
        if (!this.vertexColorMaterial) missing.push("vertexColorMaterial");
        if (!this.dioramaRoot) {
            this.dioramaRoot = findRootByName(SCENE.diorama);
            if (!this.dioramaRoot) missing.push("dioramaRoot");
        }
        if (missing.length > 0) {
            log("ERROR required @input not wired: " + missing.join(", ") + " (check bootstrap Phase B)");
        }
        if (!this.dioramaRoot) {
            log("ERROR no DioramaRoot — race cannot be built");
            return;
        }

        this.buildScene();
        this.ready = true;

        if (this.debugColliders) {
            this.setColliderDebugAll(this.dioramaRoot, true);
        }
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    // ---------------------------------------------------------------- build
    private buildScene(): void {
        const root = this.dioramaRoot;
        const trackRoot = findOrCreateChild(root, SCENE.track);
        const propsRoot = findOrCreateChild(root, SCENE.props);
        const racersRoot = findOrCreateChild(root, SCENE.racers);
        const boxesRoot = findOrCreateChild(root, SCENE.itemBoxes);
        const trapsRoot = findOrCreateChild(root, SCENE.traps);
        const fxRoot = findOrCreateChild(root, SCENE.fx);
        const podiumRoot = findOrCreateChild(root, SCENE.podium);

        let tableRoot = this.virtualTableRoot;
        if (!tableRoot) tableRoot = findRootByName(SCENE.table);
        if (!tableRoot) tableRoot = global.scene.createSceneObject(SCENE.table);

        this.path = new TrackPath(COURSE_POINTS);
        buildCourse({
            dioramaRoot: root,
            tableRoot: tableRoot,
            trackRoot: trackRoot,
            propsRoot: propsRoot,
            material: this.vertexColorMaterial,
            path: this.path,
            colors: {
                road: this.roadColor,
                grass: this.grassColor,
                kerbRed: this.kerbRedColor,
                kerbWhite: this.kerbWhiteColor,
            },
        });

        this.sim = new RaceSim(this.path, this.makeSimConfig());
        this.items = new ItemSystem(this.sim, this.makeItemConfig());
        this.visuals = new RacerVisuals({
            racersRoot: racersRoot,
            itemBoxesRoot: boxesRoot,
            trapsRoot: trapsRoot,
            fxRoot: fxRoot,
            podiumRoot: podiumRoot,
            material: this.vertexColorMaterial,
            cfg: this.makeVisualConfig(),
        });
        this.visuals.build(this.sim, this.items);
        buildPodiumSteps(podiumRoot, this.vertexColorMaterial);
    }

    private makeSimConfig(): SimConfig {
        return {
            laps: Math.max(1, Math.round(this.laps || COURSE_LAPS)),
            baseSpeedCmS: this.baseSpeedCmS,
            topSpeedVariation: this.topSpeedVariation,
            cornerSlowdown: this.cornerSlowdown,
            driftCurvatureThreshold: this.driftCurvatureThreshold,
            driftYawDeg: this.driftYawDeg,
            formNoise: this.formNoise,
            rubberBand: this.rubberBand,
            overtakeLateralSpeed: this.overtakeLateralSpeed,
            laneMaxOffsetCm: this.laneMaxOffsetCm,
            finishCutoffSec: this.finishCutoffSec,
        };
    }

    private makeItemConfig(): ItemConfig {
        return {
            respawnSec: this.itemBoxRespawnSec,
            weights: [
                this.weightBoost,
                this.weightBarrier,
                this.weightLemon,
                this.weightTartar,
                this.weightGiant,
                this.weightFrozen,
            ],
            pickupRadiusCm: 0.7,
            boostMul: this.boostMul,
            boostSec: this.boostSec,
            barrierSec: this.barrierSec,
            lemonRadiusCm: this.lemonRadiusCm,
            lemonMul: this.lemonMul,
            lemonSec: this.lemonSec,
            trapLifeSec: this.trapLifeSec,
            trapSpinSec: this.trapSpinSec,
            giantScale: this.giantScale,
            giantSec: this.giantSec,
            giantSpeedMul: 1.05,
            bumpPushCm: this.bumpPushCm,
            frozenMul: this.frozenMul,
            frozenSec: this.frozenSec,
        };
    }

    private makeVisualConfig(): VisualConfig {
        return {
            racerScale: this.racerScale,
            racerLengthCm: this.racerLengthCm,
            sparkCount: this.sparkCount,
            trailLength: this.trailLength,
            confettiCount: this.confettiCount,
            ringGlow: this.ringGlow,
            racerColors: [this.racerColor1, this.racerColor2, this.racerColor3, this.racerColor4],
        };
    }

    // ---------------------------------------------------------------- start (cross-component wiring)
    private onStart(): void {
        if (!this.ready) return;
        this.camObj = this.cameraObject ? this.cameraObject : findCameraObject();

        if (this.controlsUI) {
            this.controlsUI.onStart.add(() => this.startRace());
            this.controlsUI.onScaleUp.add(() => this.scaleUp());
            this.controlsUI.onScaleDown.add(() => this.scaleDown());
            this.controlsUI.onReset.add(() => this.resetDiorama());
            this.controlsUI.onRetry.add(() => this.retry());
            this.controlsUI.onMoveDragStart.add((e: { worldPoint: vec3 }) => this.onMoveDragStart(e.worldPoint));
            this.controlsUI.onMoveDrag.add((e: { worldPoint: vec3 }) => this.onMoveDrag(e.worldPoint));
            this.controlsUI.onMoveDragEnd.add(() => this.onMoveDragEnd());
        }
        if (this.standingsUI) {
            this.standingsUI.onRowSelected.add((e: { racerIndex: number }) => this.selectRacer(e.racerIndex));
        }
        if (this.racerTagsUI) {
            this.racerTagsUI.onMarkerSelected.add((e: { racerIndex: number }) => this.selectRacer(e.racerIndex));
            const cfg: { label: string; colorHex: string }[] = [];
            for (let i = 0; i < RACER_COUNT; i++) cfg.push({ label: RACER_LABELS[i], colorHex: RACER_COLOR_HEX[i] });
            this.racerTagsUI.configureRacers(cfg);
        }
        if (this.boardsUI) this.boardsUI.setTableLabel("VIRTUAL TABLE (preview stand-in)");

        this.started = true;
        this.enterPreRace();

        // Heading sanity check: local +Z (nose) must follow the driving tangent.
        const pose = this.sim.getPose(0);
        const rot = quat.fromEulerAngles(0, pose.yaw, 0);
        const fwd = rot.multiplyVec3(vec3.forward());
        const dot = fwd.dot(new vec3(pose.tx, 0, pose.tz));
        log("heading check P1 dot=" + dot.toFixed(3));
    }

    // ---------------------------------------------------------------- phases
    private setState(s: RacePhase): void {
        this.state = s;
        log("state=" + s);
        const editable = s === "PreRace" || s === "Finished";
        if (this.diorama) this.diorama.setEditable(editable);
        if (this.controlsUI) {
            this.controlsUI.setMode(s);
            this.controlsUI.setMoveEnabled(editable);
        }
        this.refreshScaleUI();
    }

    private enterPreRace(): void {
        this.sim.setConfig(this.makeSimConfig());
        this.items.setConfig(this.makeItemConfig());
        this.sim.reset();
        this.items.reset();
        this.visuals.resetAll(this.sim, this.items);
        this.raceTime = 0;
        this.finishOrder = [];
        this.finishTimes = [-1, -1, -1, -1];
        this.finishEstimated = [false, false, false, false];
        this.lastItemEvents = [];
        this.finalLapShown = false;
        this.countdownIndex = 0;
        this.countdownT = 0;
        this.goBannerT = -1;
        this.finalLapBannerT = -1;
        this.lastRankKey = "";

        if (this.boardsUI) {
            this.boardsUI.showTitle(
                "EBIFRY GRAND PRIX AR",
                "Tsuruma Park Table Race",
                "Pinch START to race. Pinch a racer or a row to follow it. - / + scales, drag the handle to move."
            );
            this.boardsUI.setLapTimeVisible(false);
            this.boardsUI.hideCountdown();
            this.boardsUI.hideFinalLap();
            this.boardsUI.hideResults();
        }
        if (this.standingsUI) {
            this.standingsUI.setVisible(true);
            this.standingsUI.setSelected(this.selectedIndex);
        }
        if (this.racerTagsUI) {
            this.racerTagsUI.setMarkersVisible(true);
            this.racerTagsUI.hideAllPopups();
            for (let i = 0; i < RACER_COUNT; i++) this.racerTagsUI.setMarkerSelected(i, i === this.selectedIndex);
            if (this.selectedIndex < 0) this.racerTagsUI.hideInfoCard();
        }
        this.pushStandings(true);
        if (this.audio) this.audio.playRaceMusic();
        this.setState("PreRace");
    }

    private finishRace(): void {
        if (this.state === "Finished") return;
        this.finishOrder = this.sim.finishOrder.slice();
        for (let i = 0; i < RACER_COUNT; i++) {
            const r = this.sim.racers[i];
            this.finishTimes[i] = r.finishTime;
            this.finishEstimated[i] = r.finishEstimated;
        }
        const order = this.finishOrder.length === RACER_COUNT ? this.finishOrder : this.sim.rankOrder();
        log("results " + order.map((i) => RACER_LABELS[i]).join(","));

        if (this.boardsUI) {
            const rows = order.map((idx, k) => ({
                position: k + 1,
                label: RACER_LABELS[idx],
                colorHex: RACER_COLOR_HEX[idx],
                timeText: formatTime(this.finishTimes[idx]),
                estimated: this.finishEstimated[idx],
            }));
            this.boardsUI.hideFinalLap();
            this.boardsUI.hideCountdown();
            this.boardsUI.showResults(RACER_LABELS[order[0]] + " WINS!", rows);
            this.boardsUI.setLapTime(this.sim.cfg.laps, this.sim.cfg.laps, formatTime(this.finishTimes[order[0]]));
            this.boardsUI.setLapTimeVisible(false); // results panel replaces the lap board
        }
        if (this.racerTagsUI) {
            this.racerTagsUI.hideInfoCard();
            this.racerTagsUI.hideAllPopups();
        }
        this.visuals.showPodium(order);
        if (this.audio) {
            this.audio.stopMusic();
            this.audio.playVictoryFanfare();
        }
        this.pushStandings(true);
        this.setState("Finished");
    }

    // ---------------------------------------------------------------- per frame
    private onUpdate(): void {
        if (!this.started) return;
        const realDt = Math.min(getDeltaTime(), 0.1);
        const dt = realDt * this.timeScale;
        this.sfxThisFrame = {};

        if (this.state === "Countdown") {
            this.tickCountdown(dt);
        } else if (this.state === "Racing") {
            this.tickRace(dt);
        }

        if (this.goBannerT > 0) {
            this.goBannerT -= dt;
            if (this.goBannerT <= 0 && this.boardsUI) this.boardsUI.hideCountdown();
        }
        if (this.finalLapBannerT > 0) {
            this.finalLapBannerT -= dt;
            if (this.finalLapBannerT <= 0 && this.boardsUI) this.boardsUI.hideFinalLap();
        }

        this.visuals.update(dt, realDt, this.sim, this.items, this.state, this.selectedIndex);
        this.scaleStep = this.diorama ? this.diorama.getScaleStep() : 1;
        this.updateTagsAndBoards(realDt);
    }

    private tickCountdown(dt: number): void {
        this.countdownT += dt;
        if (this.countdownT < this.countdownStepSec) return;
        this.countdownT -= this.countdownStepSec;
        this.countdownIndex++;
        const text = COUNTDOWN_TEXTS[Math.min(this.countdownIndex, 3)];
        if (this.boardsUI) this.boardsUI.showCountdown(text);
        log("countdown " + text);
        if (this.countdownIndex >= 3) {
            this.playSfx("GoHorn");
            this.goBannerT = 0.8;
            this.setState("Racing");
        } else {
            this.playSfx("CountdownBeep");
        }
    }

    private tickRace(dt: number): void {
        let remaining = dt;
        while (remaining > 1e-6 && this.state === "Racing") {
            const h = Math.min(remaining, 1 / 30);
            remaining -= h;
            const simEvents = this.sim.step(h);
            const itemEvents = this.items.step(h);
            this.raceTime = this.sim.raceTime;
            this.handleItemEvents(itemEvents);
            this.handleSimEvents(simEvents);
        }
    }

    private handleSimEvents(events: SimEvent[]): void {
        let allDone = false;
        for (const ev of events) {
            const label = ev.racer >= 0 ? RACER_LABELS[ev.racer] : "";
            switch (ev.type) {
                case "overtake":
                    log("overtake " + label + " -> pos " + ev.value);
                    if (this.standingsUI) this.standingsUI.flashRow(ev.racer);
                    this.playSfx("OvertakeBlip", ev.racer);
                    break;
                case "leadChange":
                    log("lead " + label);
                    if (this.standingsUI) this.standingsUI.flashRow(ev.racer);
                    this.playSfx("LeadChangeChime", ev.racer);
                    break;
                case "lap":
                    log("lap " + label + " " + ev.value + "/" + this.sim.cfg.laps);
                    break;
                case "finalLap":
                    if (!this.finalLapShown) {
                        this.finalLapShown = true;
                        log("finallap");
                        if (this.boardsUI) this.boardsUI.showFinalLap();
                        this.finalLapBannerT = 2.5;
                        this.playSfx("FinalLapSting");
                        if (this.audio) this.audio.switchToFinalLap();
                    }
                    break;
                case "finish":
                    this.finishTimes[ev.racer] = ev.value;
                    this.finishEstimated[ev.racer] = ev.estimated;
                    if (this.finishOrder.indexOf(ev.racer) < 0) this.finishOrder.push(ev.racer);
                    log("finish " + label + " " + formatTime(ev.value) + (ev.estimated ? " est" : ""));
                    if (!ev.estimated) this.playSfx("FinishWhistle", ev.racer);
                    break;
                case "allFinished":
                    allDone = true;
                    break;
            }
        }
        if (events.length > 0) this.pushStandings(false);
        if (allDone || this.sim.isFinished()) this.finishRace();
    }

    private handleItemEvents(events: ItemEvent[]): void {
        for (const ev of events) {
            this.lastItemEvents.push({ t: ev.t, racer: ev.racer, item: ev.item, target: ev.target, blocked: ev.blocked });
            if (this.lastItemEvents.length > 20) this.lastItemEvents.shift();

            const who = RACER_LABELS[ev.racer];
            let line = "item " + who + " " + ev.item;
            if (ev.target >= 0) line += " -> " + RACER_LABELS[ev.target];
            if (ev.blocked) line += " blocked";
            log(line);

            const color = ITEM_COLOR_HEX[ev.item] || "#ffffff";
            if (ev.kind === "use") {
                if (!this.sfxThisFrame["use" + ev.racer]) {
                    this.sfxThisFrame["use" + ev.racer] = true;
                    if (this.racerTagsUI) this.racerTagsUI.showItemPopup(ev.racer, ITEM_LABELS[ev.item] || ev.item, color, 1.8);
                    this.visuals.burst(ev.racer, color);
                    this.playSfx("ItemPickup", ev.racer);
                    const s = ITEM_SFX[ev.item];
                    if (s) this.playSfx(s, ev.racer);
                }
            } else {
                this.playSfx(ev.kind === "trapHit" ? "TartarSplat" : "GiantBoing", ev.target);
            }
            if (ev.target >= 0 && ev.target !== ev.racer && this.racerTagsUI) {
                const hitText = ev.blocked ? "BLOCKED" : ev.item === "tartar" ? "SPIN!" : ev.item === "frozen" ? "FROZEN!" : ev.item === "giant" ? "BUMP!" : "SLOWED!";
                this.racerTagsUI.showItemPopup(ev.target, hitText, ev.blocked ? ITEM_COLOR_HEX["barrier"] : color, 1.2);
            }
            if (ev.blocked) this.playSfx("BarrierShimmer", ev.target);
        }
    }

    private updateTagsAndBoards(realDt: number): void {
        const camPos = this.camObj ? this.camObj.getTransform().getWorldPosition() : vec3.zero();
        if (this.racerTagsUI) {
            for (let i = 0; i < RACER_COUNT; i++) {
                this.racerTagsUI.setMarkerWorldPosition(i, this.visuals.getRacerWorldPoint(i, this.markerHeightCm));
            }
            const sel = this.selectedIndex;
            if (sel >= 0 && this.state !== "Finished") {
                const r = this.sim.racers[sel];
                this.racerTagsUI.showInfoCard(
                    {
                        label: RACER_LABELS[sel],
                        rank: r.rank,
                        speedKmh: this.sim.speedKmh(sel),
                        itemText: r.activeItem ? ITEM_LABELS[r.activeItem] || r.activeItem : "NONE",
                    },
                    this.visuals.getRacerWorldPoint(sel, this.infoCardHeightCm)
                );
            }
            this.racerTagsUI.faceCamera(camPos);
        }
        if (this.boardsUI) {
            this.boardsUI.faceCamera(camPos);
            if (this.state === "Racing") {
                this.lapBoardT -= realDt;
                if (this.lapBoardT <= 0) {
                    this.lapBoardT = 0.1;
                    const leader = this.sim.leaderIndex();
                    this.boardsUI.setLapTime(this.sim.currentLapOf(leader), this.sim.cfg.laps, formatTime(this.raceTime));
                }
            }
        }
        this.standingsT -= realDt;
        if (this.standingsT <= 0) {
            this.standingsT = 0.25;
            this.pushStandings(false);
        }
    }

    private pushStandings(force: boolean): void {
        if (!this.standingsUI) return;
        const order = this.sim.rankOrder();
        const key = order.join(",") + "|" + order.map((i) => this.sim.currentLapOf(i)).join(",");
        if (!force && key === this.lastRankKey) return;
        this.lastRankKey = key;
        this.standingsUI.setRows(
            order.map((idx, k) => ({
                racerIndex: idx,
                position: k + 1,
                label: RACER_LABELS[idx],
                colorName: RACER_COLOR_NAMES[idx],
                colorHex: RACER_COLOR_HEX[idx],
                lap: this.sim.currentLapOf(idx),
                totalLaps: this.sim.cfg.laps,
            }))
        );
    }

    private playSfx(name: SfxName, racer: number = -1): void {
        if (!this.audio || this.sfxThisFrame[name]) return;
        this.sfxThisFrame[name] = true;
        if (racer >= 0) this.audio.playSfx(name, this.visuals.getRacerWorldPoint(racer, 0.5));
        else this.audio.playSfx(name);
    }

    private refreshScaleUI(): void {
        if (!this.diorama || !this.controlsUI) return;
        this.scaleStep = this.diorama.getScaleStep();
        this.controlsUI.setScaleLabel(this.scaleStep.toFixed(2) + "x");
        this.controlsUI.setScaleButtonsEnabled(this.diorama.canScaleDown(), this.diorama.canScaleUp());
    }

    // ---------------------------------------------------------------- UI intents
    private onMoveDragStart(p: vec3): void {
        if (this.diorama && this.diorama.isEditable()) this.diorama.beginDrag(p);
    }

    private onMoveDrag(p: vec3): void {
        if (this.diorama && this.diorama.isEditable()) this.diorama.dragTo(p);
    }

    private onMoveDragEnd(): void {
        if (!this.diorama) return;
        const wasDragging = this.diorama.isDragging();
        this.diorama.endDrag();
        if (wasDragging) {
            const pos = this.diorama.getPose().position;
            log("move " + pos.x.toFixed(1) + "," + pos.z.toFixed(1));
        }
    }

    // ================= Public API (LEAF) =================
    getRacerStates(): {
        index: number;
        label: string;
        lap: number;
        fraction: number;
        progress: number;
        rank: number;
        speedKmh: number;
        lateral: number;
        finished: boolean;
        finishTime: number;
        activeItem: string;
        shielded: boolean;
        drifting: boolean;
        worldPosition: vec3;
        yawDeg: number;
    }[] {
        const L = this.path.length;
        return this.sim.racers.map((r, i) => ({
            index: i,
            label: RACER_LABELS[i],
            lap: this.sim.currentLapOf(i),
            fraction: r.s / L,
            progress: r.progress,
            rank: r.rank,
            speedKmh: this.sim.speedKmh(i),
            lateral: r.lateral,
            finished: r.finished,
            finishTime: r.finishTime,
            activeItem: r.activeItem,
            shielded: r.shieldT > 0,
            drifting: r.drifting,
            worldPosition: this.visuals.getRacerWorldPoint(i, 0),
            yawDeg: this.visuals.getRacerYawDeg(i),
        }));
    }

    getState(): string {
        return this.state;
    }

    setTimeScale(scale: number): void {
        this.timeScale = this.clampTimeScale(scale);
        log("timescale " + this.timeScale);
    }

    startRace(): void {
        if (!this.started || this.state !== "PreRace") return;
        this.playSfx("UiClick");
        if (this.boardsUI) {
            this.boardsUI.hideTitle();
            this.boardsUI.setLapTimeVisible(true);
            this.boardsUI.setLapTime(1, this.sim.cfg.laps, formatTime(0));
            this.boardsUI.showCountdown(COUNTDOWN_TEXTS[0]);
        }
        this.countdownIndex = 0;
        this.countdownT = 0;
        this.setState("Countdown");
        log("countdown " + COUNTDOWN_TEXTS[0]);
        this.playSfx("CountdownBeep");
    }

    retry(): void {
        if (!this.started) return;
        log("retry");
        this.playSfx("UiClick");
        this.enterPreRace();
    }

    resetDiorama(): void {
        if (!this.started || !this.diorama) return;
        if (this.state === "Countdown" || this.state === "Racing") return;
        this.diorama.reset();
        log("reset");
        this.playSfx("UiClick");
        this.refreshScaleUI();
    }

    scaleUp(): void {
        if (!this.started || !this.diorama) return;
        if (this.diorama.scaleUp()) {
            this.playSfx("UiClick");
            this.refreshScaleUI();
            log("scale " + this.scaleStep);
        }
    }

    scaleDown(): void {
        if (!this.started || !this.diorama) return;
        if (this.diorama.scaleDown()) {
            this.playSfx("UiClick");
            this.refreshScaleUI();
            log("scale " + this.scaleStep);
        }
    }

    selectRacer(index: number): void {
        if (!this.started) return;
        let next = index >= 0 && index < RACER_COUNT ? index : -1;
        if (next === this.selectedIndex) next = -1;
        this.selectedIndex = next;
        log("select " + (next >= 0 ? RACER_LABELS[next] : "none"));
        this.playSfx("UiClick");
        if (this.standingsUI) this.standingsUI.setSelected(next);
        if (this.racerTagsUI) {
            for (let i = 0; i < RACER_COUNT; i++) this.racerTagsUI.setMarkerSelected(i, i === next);
            if (next < 0) this.racerTagsUI.hideInfoCard();
        }
    }

    debugGiveItem(racerIndex: number, itemId: string): void {
        if (!this.started || racerIndex < 0 || racerIndex >= RACER_COUNT) return;
        if (ITEM_IDS.indexOf(itemId) < 0) {
            log("debugGiveItem unknown item " + itemId);
            return;
        }
        this.handleItemEvents(this.items.forceItem(racerIndex, itemId));
    }

    getDioramaPose(): { position: vec3; scale: number } {
        if (!this.diorama) return { position: this.dioramaRoot.getTransform().getWorldPosition(), scale: 1 };
        return this.diorama.getPose();
    }

    // ---------------------------------------------------------------- helpers
    private clampTimeScale(s: number): number {
        if (!(s > 0)) s = 1;
        return Math.max(0.1, Math.min(16, s));
    }

    // Toggles debugDrawEnabled on every collider/body under `obj` (Hard Rule 6.7).
    private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
        const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent;
        if (c) c.debugDrawEnabled = enable;
        const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent;
        if (b) b.debugDrawEnabled = enable;
        for (let i = 0; i < obj.getChildrenCount(); i++) {
            this.setColliderDebugAll(obj.getChild(i), enable);
        }
    }
}
