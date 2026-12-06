/**
 * EbifryGPRaceSim.ts — pure race simulation for EBIFRY GRAND PRIX AR.
 *
 * Owns: motion fields of RacerState (dist, s, lap, checkpoints, progress, lateral, speed,
 *       drift, rank, finish), lap/finish/overtake/leadChange event emission.
 * Reads (never decrements) item fields written by the item system: itemSpeedMul, boostT, spinT;
 * integrates + decays pushVel.
 * @input: none (plain module). No SceneObject access, no printing.
 */
import {
    TrackPath,
    RacerState,
    RacerPose,
    SimConfig,
    SimEvent,
    GRID_SLOTS,
    RACER_COUNT,
    RACER_LABELS,
} from "./EbifryGPSceneContracts";
import { CHECKPOINT_FRACTIONS } from "./Data/CourseData";

export { TrackPath } from "./EbifryGPSceneContracts";

export const DEFAULT_SIM_CONFIG: SimConfig = {
    laps: 3,
    baseSpeedCmS: 3.0,
    topSpeedVariation: 0.06,
    cornerSlowdown: 0.35,
    // Track |turnRate| p80 ~0.39, p90 ~0.55 rad/cm: 0.45 keeps drifting to the hairpins / esses.
    driftCurvatureThreshold: 0.45,
    driftYawDeg: 15,
    formNoise: 0.04,
    rubberBand: 0.05,
    overtakeLateralSpeed: 1.2,
    laneMaxOffsetCm: 0.8,
    finishCutoffSec: 15,
};

const ACCEL = 4.0;
const DECEL = 8.0;
const BOOST_ACCEL_MUL = 2.2;
const CORNER_LOOKAHEAD = 1.0;
const CORNER_NORM = 0.6; // |turnRate| at which corner slowdown is full
const BLOCK_ARC = 1.6;
const BLOCK_LAT = 0.9;
const DRIFT_TAU = 0.15;
const EVENT_GRACE_SEC = 0.5;
const COOLDOWN_SPEED_FRAC = 0.55;

function clamp(v: number, lo: number, hi: number): number {
    return v < lo ? lo : v > hi ? hi : v;
}

function ev(type: SimEvent["type"], racer: number, value: number = 0, estimated: boolean = false): SimEvent {
    return { type: type, racer: racer, value: value, estimated: estimated };
}

export class RaceSim {
    readonly path: TrackPath;
    cfg: SimConfig;
    racers: RacerState[] = [];
    raceTime: number = 0;
    finishOrder: number[] = [];
    finalLapShown: boolean = false;

    private prevRanks: number[] = [];
    private prevLeader: number = 0;
    private firstFinishTime: number = -1;
    private allFinishedEmitted: boolean = false;
    private passT: number[] = [];
    private targetSpeed: number[] = [];

    constructor(path: TrackPath, cfg: SimConfig) {
        this.path = path;
        this.cfg = cfg;
        this.reset();
    }

    setConfig(cfg: SimConfig): void {
        this.cfg = cfg;
    }

    reset(): void {
        const c = this.cfg;
        this.racers = [];
        this.passT = [];
        this.targetSpeed = [];
        for (let i = 0; i < RACER_COUNT; i++) {
            const slot = GRID_SLOTS[i % GRID_SLOTS.length];
            const s = this.path.wrapS(slot.arc);
            this.racers.push({
                index: i,
                label: RACER_LABELS[i],
                dist: slot.arc,
                s: s,
                lap: 0,
                nextCheckpoint: 1,
                progress: slot.arc / this.path.length,
                lateral: slot.lat,
                targetLateral: slot.lat,
                speed: 0,
                topSpeedMul: 1 + (Math.random() * 2 - 1) * c.topSpeedVariation,
                cornerSkill: 0.8 + Math.random() * 0.4,
                formPhase: Math.random() * Math.PI * 2,
                drifting: false,
                driftYaw: 0,
                rank: i + 1,
                finished: false,
                finishTime: -1,
                finishEstimated: false,
                itemSpeedMul: 1,
                boostT: 0,
                shieldT: 0,
                slowT: 0,
                slowMul: 1,
                spinT: 0,
                giantT: 0,
                frozenT: 0,
                scaleMul: 1,
                pushVel: 0,
                activeItem: "",
                activeItemT: 0,
            });
            this.passT.push(0);
            this.targetSpeed.push(0);
        }
        this.raceTime = 0;
        this.finishOrder = [];
        this.finalLapShown = false;
        this.firstFinishTime = -1;
        this.allFinishedEmitted = false;
        const order = this.rankOrder();
        this.prevRanks = [];
        for (let i = 0; i < RACER_COUNT; i++) this.prevRanks.push(0);
        for (let k = 0; k < order.length; k++) {
            this.racers[order[k]].rank = k + 1;
            this.prevRanks[order[k]] = k + 1;
        }
        this.prevLeader = order[0];
    }

    step(dt: number): SimEvent[] {
        const events: SimEvent[] = [];
        if (!(dt > 0)) return events;
        const c = this.cfg;
        const L = this.path.length;
        const t0 = this.raceTime;
        this.raceTime += dt;
        const n = this.racers.length;

        // 1. Target speeds.
        for (let i = 0; i < n; i++) {
            const r = this.racers[i];
            if (r.finished) {
                this.targetSpeed[i] = c.baseSpeedCmS * COOLDOWN_SPEED_FRAC;
                continue;
            }
            const tr = Math.abs(this.path.turnRate(r.s + CORNER_LOOKAHEAD));
            const cornerFactor = Math.max(0.45, 1 - (c.cornerSlowdown * clamp(tr / CORNER_NORM, 0, 1)) / r.cornerSkill);
            const formFactor =
                1 +
                c.formNoise * Math.sin(this.raceTime * 0.7 + r.formPhase) +
                c.formNoise * 0.35 * Math.sin(this.raceTime * 1.9 + r.formPhase * 2.3);
            const rubberFactor = r.rank === 1 ? 1 - c.rubberBand * 0.3 : 1 + (c.rubberBand * (r.rank - 1)) / 3;
            this.targetSpeed[i] = c.baseSpeedCmS * r.topSpeedMul * cornerFactor * formFactor * rubberFactor * r.itemSpeedMul;
        }

        // 2. Lanes / overtakes (uses target speeds vs. current speed of the car ahead).
        const off = c.laneMaxOffsetCm * 0.8;
        for (let i = 0; i < n; i++) {
            const r = this.racers[i];
            this.passT[i] = Math.max(0, this.passT[i] - dt);
            let blocker = -1;
            let bestDs = BLOCK_ARC;
            for (let j = 0; j < n; j++) {
                if (j === i) continue;
                const o = this.racers[j];
                let ds = this.path.wrapS(o.s - r.s);
                if (ds > L * 0.5) ds -= L;
                if (ds > 0 && ds < bestDs && Math.abs(o.lateral - r.lateral) < BLOCK_LAT) {
                    bestDs = ds;
                    blocker = j;
                }
            }
            if (blocker >= 0 && !r.finished && this.targetSpeed[i] > this.racers[blocker].speed) {
                const o = this.racers[blocker];
                const dPlus = Math.abs(off - o.lateral);
                const dMinus = Math.abs(-off - o.lateral);
                let side: number;
                if (Math.abs(dPlus - dMinus) < 0.05) side = Math.random() < 0.5 ? 1 : -1;
                else side = dPlus > dMinus ? 1 : -1;
                // Commit to a side once; keep it while the pass is in progress.
                if (this.passT[i] <= 0) r.targetLateral = side * off;
                this.passT[i] = 1.2;
                this.targetSpeed[i] = Math.min(this.targetSpeed[i], o.speed + 0.05);
            } else if (this.passT[i] <= 0) {
                const trAhead = this.path.turnRate(r.s + 1.5);
                const pref = -clamp(trAhead / 0.15, -1, 1) * 0.4;
                r.targetLateral += (pref - r.targetLateral) * Math.min(1, dt * 0.6);
            }
        }

        // 3. Integrate motion, checkpoints, laps, finishes.
        for (let i = 0; i < n; i++) {
            const r = this.racers[i];
            const target = this.targetSpeed[i];
            const accel = r.boostT > 0 ? ACCEL * BOOST_ACCEL_MUL : ACCEL;
            if (r.speed < target) r.speed = Math.min(target, r.speed + accel * dt);
            else r.speed = Math.max(target, r.speed - DECEL * dt);
            if (r.spinT > 0) r.speed = Math.min(r.speed, target * 0.3);
            if (r.speed < 0) r.speed = 0;

            const prevDist = r.dist;
            r.dist += r.speed * dt;
            r.s = this.path.wrapS(r.dist);
            r.progress = r.dist / L;

            // Lateral.
            const dl = r.targetLateral - r.lateral;
            const maxStep = c.overtakeLateralSpeed * dt;
            r.lateral += clamp(dl, -maxStep, maxStep);
            r.lateral += r.pushVel * dt;
            r.pushVel *= Math.exp(-4 * dt);
            r.lateral = clamp(r.lateral, -c.laneMaxOffsetCm, c.laneMaxOffsetCm);
            r.targetLateral = clamp(r.targetLateral, -c.laneMaxOffsetCm, c.laneMaxOffsetCm);

            // Drift.
            const trNow = this.path.turnRate(r.s);
            r.drifting = Math.abs(trNow) > c.driftCurvatureThreshold && r.speed > 0.6 * c.baseSpeedCmS && r.spinT <= 0;
            const yawTarget = r.drifting ? Math.sign(trNow) * c.driftYawDeg * (Math.PI / 180) : 0;
            r.driftYaw += (yawTarget - r.driftYaw) * (1 - Math.exp(-dt / DRIFT_TAU));

            if (r.finished) continue;

            // Checkpoints (line = cp 0; only counted once past the line, dist >= 0).
            const ncp = CHECKPOINT_FRACTIONS.length;
            while (r.nextCheckpoint < ncp && r.dist >= (r.lap + CHECKPOINT_FRACTIONS[r.nextCheckpoint]) * L) {
                r.nextCheckpoint++;
            }
            // Lap: cross the line at (lap+1)*L with all checkpoints passed.
            const lineDist = (r.lap + 1) * L;
            if (r.nextCheckpoint >= ncp && r.dist >= lineDist && prevDist < lineDist) {
                r.lap++;
                r.nextCheckpoint = 1;
                if (r.lap < c.laps) {
                    events.push(ev("lap", i, r.lap + 1));
                    if (!this.finalLapShown && r.lap === c.laps - 1) {
                        this.finalLapShown = true;
                        events.push(ev("finalLap", i));
                    }
                } else {
                    const span = r.dist - prevDist;
                    const frac = span > 1e-6 ? (lineDist - prevDist) / span : 1;
                    r.finished = true;
                    r.finishEstimated = false;
                    r.finishTime = t0 + dt * clamp(frac, 0, 1);
                    this.finishOrder.push(i);
                    if (this.firstFinishTime < 0) this.firstFinishTime = r.finishTime;
                    events.push(ev("finish", i, r.finishTime, false));
                }
            }
        }

        // Single-lap races: the final lap starts at GO.
        if (!this.finalLapShown && c.laps <= 1) {
            this.finalLapShown = true;
            events.push(ev("finalLap", this.rankOrder()[0]));
        }

        // 4. Finish cutoff / all finished.
        if (!this.allFinishedEmitted) {
            let unfinished: number[] = [];
            for (let i = 0; i < n; i++) if (!this.racers[i].finished) unfinished.push(i);
            if (unfinished.length > 0 && this.firstFinishTime >= 0 && this.raceTime > this.firstFinishTime + c.finishCutoffSec) {
                unfinished.sort((a, b) => this.racers[b].progress - this.racers[a].progress);
                let prevT = this.raceTime;
                for (const i of unfinished) {
                    const r = this.racers[i];
                    const avg = Math.max(r.dist / Math.max(this.raceTime, 1e-3), 0.5);
                    const remaining = Math.max(0, c.laps * L - r.dist);
                    let ft = this.raceTime + remaining / avg;
                    if (ft <= prevT) ft = prevT + 0.01;
                    prevT = ft;
                    r.finished = true;
                    r.finishEstimated = true;
                    r.finishTime = ft;
                    this.finishOrder.push(i);
                    events.push(ev("finish", i, ft, true));
                }
                unfinished = [];
            }
            if (unfinished.length === 0) {
                this.allFinishedEmitted = true;
                events.push(ev("allFinished", -1));
            }
        }

        // 5. Ranks, overtakes, lead changes.
        const order = this.rankOrder();
        const live = this.raceTime > EVENT_GRACE_SEC;
        for (let k = 0; k < order.length; k++) {
            const i = order[k];
            const r = this.racers[i];
            const newRank = k + 1;
            if (live && !r.finished && newRank < this.prevRanks[i]) {
                events.push(ev("overtake", i, newRank));
            }
            r.rank = newRank;
            this.prevRanks[i] = newRank;
        }
        if (order[0] !== this.prevLeader) {
            if (live) events.push(ev("leadChange", order[0]));
            this.prevLeader = order[0];
        }
        return events;
    }

    getPose(i: number): RacerPose {
        const r = this.racers[i];
        const p = this.path.pointAt(r.s, r.lateral);
        const t = this.path.sample(r.s);
        let yaw = Math.atan2(t.tx, t.tz) + r.driftYaw;
        if (r.spinT > 0) yaw += r.spinT * Math.PI * 4; // spins while timer runs, ends square
        return { x: p.x, z: p.z, yaw: yaw, tx: t.tx, tz: t.tz };
    }

    rankOrder(): number[] {
        const idx: number[] = [];
        for (let i = 0; i < this.racers.length; i++) idx.push(i);
        idx.sort((a, b) => {
            const ra = this.racers[a];
            const rb = this.racers[b];
            if (ra.finished && rb.finished) return ra.finishTime - rb.finishTime;
            if (ra.finished) return -1;
            if (rb.finished) return 1;
            if (rb.progress !== ra.progress) return rb.progress - ra.progress;
            return a - b;
        });
        return idx;
    }

    leaderIndex(): number {
        return this.rankOrder()[0];
    }

    isFinished(): boolean {
        return this.allFinishedEmitted;
    }

    currentLapOf(i: number): number {
        const r = this.racers[i];
        if (!r) return 1;
        return Math.max(1, Math.min(this.cfg.laps, r.lap + 1));
    }

    speedKmh(i: number): number {
        const r = this.racers[i];
        if (!r) return 0;
        return Math.round(r.speed * 12);
    }
}
