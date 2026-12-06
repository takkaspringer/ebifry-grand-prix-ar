/**
 * EbifryGPItems.ts — item boxes, item roll, item effects, tartar traps, giant bumps.
 *
 * Owns: pure item logic over RaceSim state (the item fields of RacerState, ItemBoxState[], TrapState[]).
 * @input: none (plain module, no SceneObject access, no print).
 * Must not: move racers (RaceSim integrates speed/pushVel/spinT), touch scene objects.
 */
import { ItemBoxState, ItemConfig, ItemEvent, ITEM_IDS, RacerState, TrapState } from "./EbifryGPSceneContracts";
import { ITEMS, ITEM_BOX_FRACTIONS } from "./Data/CourseData";
import { RaceSim } from "./EbifryGPRaceSim";

export const DEFAULT_ITEM_CONFIG: ItemConfig = {
    respawnSec: 3,
    weights: ITEMS.map((it) => it.weight), // [14, 9, 9, 8, 7, 7] in ITEM_IDS order
    pickupRadiusCm: 0.7,
    boostMul: 1.45,
    boostSec: 1.6,
    barrierSec: 8,
    lemonRadiusCm: 6,
    lemonMul: 0.6,
    lemonSec: 2,
    trapLifeSec: 10,
    trapSpinSec: 0.9,
    giantScale: 2,
    giantSec: 6,
    giantSpeedMul: 1.05,
    bumpPushCm: 2.5,
    frozenMul: 0.6,
    frozenSec: 1.8,
};

const TRAP_POOL_MAX = 8;
const TRAP_BEHIND_CM = 0.8;
const TRAP_ARM_SEC = 1.0;
const TRAP_HIT_DS = 0.6;
const TRAP_HIT_LAT = 0.9;
const PICKUP_LAT = 1.3;
const GIANT_HIT_DS = 1.4;
const GIANT_HIT_LAT = 1.1;
const BUMP_COOLDOWN = 1.0;
const BUMP_SLOW_SEC = 0.6;
const BUMP_SLOW_MUL = 0.7;
const DISPLAY_SEC = 1.5;

export class ItemSystem {
    boxes: ItemBoxState[] = [];
    traps: TrapState[] = [];
    cfg: ItemConfig;

    private sim: RaceSim;
    private nextTrapId = 0;
    private bumpCooldown: number[] = []; // [giant * N + victim] seconds left

    constructor(sim: RaceSim, cfg: ItemConfig) {
        this.sim = sim;
        this.cfg = cfg;
        this.reset();
    }

    setConfig(cfg: ItemConfig): void {
        this.cfg = cfg;
    }

    reset(): void {
        const path = this.sim.path;
        this.boxes = [];
        for (let k = 0; k < ITEM_BOX_FRACTIONS.length; k++) {
            const s = path.fractionToS(ITEM_BOX_FRACTIONS[k]);
            const p = path.pointAt(s, 0);
            this.boxes.push({ index: k, s: s, x: p.x, z: p.z, available: true, respawnT: 0 });
        }
        for (let i = 0; i < this.traps.length; i++) this.traps[i].active = false;
        const n = this.sim.racers.length;
        this.bumpCooldown = [];
        for (let i = 0; i < n * n; i++) this.bumpCooldown.push(0);
        for (let i = 0; i < n; i++) {
            const r = this.sim.racers[i];
            r.itemSpeedMul = 1;
            r.boostT = 0;
            r.shieldT = 0;
            r.slowT = 0;
            r.slowMul = 1;
            r.spinT = 0;
            r.giantT = 0;
            r.frozenT = 0;
            r.scaleMul = 1;
            r.pushVel = 0;
            r.activeItem = "";
            r.activeItemT = 0;
        }
    }

    step(dt: number): ItemEvent[] {
        const events: ItemEvent[] = [];
        if (!(dt > 0)) {
            this.updateSpeedMuls();
            return events;
        }
        const racers = this.sim.racers;
        const cfg = this.cfg;

        // 1. Timers
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            r.boostT = Math.max(0, r.boostT - dt);
            r.shieldT = Math.max(0, r.shieldT - dt);
            r.slowT = Math.max(0, r.slowT - dt);
            if (r.slowT <= 0) r.slowMul = 1;
            r.spinT = Math.max(0, r.spinT - dt);
            r.giantT = Math.max(0, r.giantT - dt);
            if (r.giantT <= 0) r.scaleMul = 1;
            r.frozenT = Math.max(0, r.frozenT - dt);
            if (r.activeItemT > 0) {
                r.activeItemT = Math.max(0, r.activeItemT - dt);
                if (r.activeItemT <= 0) r.activeItem = "";
            }
        }
        for (let k = 0; k < this.bumpCooldown.length; k++) {
            if (this.bumpCooldown[k] > 0) this.bumpCooldown[k] = Math.max(0, this.bumpCooldown[k] - dt);
        }
        for (let k = 0; k < this.boxes.length; k++) {
            const b = this.boxes[k];
            if (!b.available) {
                b.respawnT -= dt;
                if (b.respawnT <= 0) {
                    b.respawnT = 0;
                    b.available = true;
                }
            }
        }

        // Traps: age, expire, trigger
        for (let t = 0; t < this.traps.length; t++) {
            const trap = this.traps[t];
            if (!trap.active) continue;
            trap.life -= dt;
            trap.armT = Math.max(0, trap.armT - dt);
            if (trap.life <= 0) {
                trap.active = false;
                continue;
            }
            for (let j = 0; j < racers.length; j++) {
                const v = racers[j];
                if (v.finished) continue;
                if (j === trap.owner && trap.armT > 0) continue;
                if (Math.abs(this.wrappedDs(v.s, trap.s)) >= TRAP_HIT_DS) continue;
                if (Math.abs(v.lateral - trap.lateral) >= TRAP_HIT_LAT) continue;
                trap.active = false;
                if (v.shieldT > 0) {
                    this.consumeShield(v);
                    events.push(this.ev(trap.owner, "tartar", j, true, "trapHit"));
                } else {
                    v.spinT = cfg.trapSpinSec;
                    events.push(this.ev(trap.owner, "tartar", j, false, "trapHit"));
                }
                break;
            }
        }

        // 2. Pickups
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            if (r.finished) continue;
            if (Math.abs(r.lateral) >= PICKUP_LAT) continue;
            for (let k = 0; k < this.boxes.length; k++) {
                const b = this.boxes[k];
                if (!b.available) continue;
                if (Math.abs(this.wrappedDs(r.s, b.s)) >= cfg.pickupRadiusCm) continue;
                b.available = false;
                b.respawnT = cfg.respawnSec;
                const id = this.rollItem(i);
                const evs = this.applyItem(i, id);
                for (let e = 0; e < evs.length; e++) events.push(evs[e]);
                break; // one pickup per racer per step
            }
        }

        // Giant bumps
        const n = racers.length;
        for (let g = 0; g < n; g++) {
            const gr = racers[g];
            if (gr.giantT <= 0 || gr.finished) continue;
            for (let j = 0; j < n; j++) {
                if (j === g) continue;
                const v = racers[j];
                if (v.finished) continue;
                const key = g * n + j;
                if (this.bumpCooldown[key] > 0) continue;
                if (Math.abs(this.wrappedDs(v.s, gr.s)) >= GIANT_HIT_DS) continue;
                const dLat = v.lateral - gr.lateral;
                if (Math.abs(dLat) >= GIANT_HIT_LAT) continue;
                this.bumpCooldown[key] = BUMP_COOLDOWN;
                if (v.shieldT > 0) {
                    this.consumeShield(v);
                    events.push(this.ev(g, "giant", j, true, "bump"));
                } else {
                    v.slowT = Math.max(v.slowT, BUMP_SLOW_SEC);
                    v.slowMul = Math.min(v.slowMul, BUMP_SLOW_MUL);
                    let sign = Math.sign(dLat);
                    if (sign === 0) sign = Math.random() < 0.5 ? -1 : 1;
                    v.pushVel = sign * cfg.bumpPushCm * 2;
                    events.push(this.ev(g, "giant", j, false, "bump"));
                }
            }
        }

        // 4. Speed multipliers
        this.updateSpeedMuls();
        return events;
    }

    forceItem(racerIndex: number, itemId: string): ItemEvent[] {
        if (racerIndex < 0 || racerIndex >= this.sim.racers.length) return [];
        if (ITEM_IDS.indexOf(itemId) < 0) return [];
        const evs = this.applyItem(racerIndex, itemId);
        this.updateSpeedMuls();
        return evs;
    }

    rollItem(racerIndex: number): string {
        const w: number[] = [];
        for (let k = 0; k < ITEM_IDS.length; k++) {
            const v = this.cfg.weights && k < this.cfg.weights.length ? this.cfg.weights[k] : 0;
            w.push(Math.max(0, v || 0));
        }
        const order = this.sim.rankOrder();
        let bias = 1;
        if (order.length > 1) {
            if (order[order.length - 1] === racerIndex) bias = 1.3;
            else if (order[0] === racerIndex) bias = 0.7;
        }
        const iBoost = ITEM_IDS.indexOf("boost");
        const iGiant = ITEM_IDS.indexOf("giant");
        if (iBoost >= 0) w[iBoost] *= bias;
        if (iGiant >= 0) w[iGiant] *= bias;
        let total = 0;
        for (let k = 0; k < w.length; k++) total += w[k];
        if (total <= 0) return ITEM_IDS[0];
        let roll = Math.random() * total;
        for (let k = 0; k < w.length; k++) {
            roll -= w[k];
            if (roll < 0) return ITEM_IDS[k];
        }
        return ITEM_IDS[ITEM_IDS.length - 1];
    }

    // ------------------------------------------------------------------
    private applyItem(i: number, id: string): ItemEvent[] {
        const racers = this.sim.racers;
        const r = racers[i];
        const cfg = this.cfg;
        const out: ItemEvent[] = [];
        switch (id) {
            case "boost":
                r.boostT = cfg.boostSec;
                this.setActive(r, id, cfg.boostSec);
                out.push(this.ev(i, id, -1, false, "use"));
                break;
            case "barrier":
                r.shieldT = cfg.barrierSec;
                this.setActive(r, id, cfg.barrierSec);
                out.push(this.ev(i, id, -1, false, "use"));
                break;
            case "lemon": {
                const L = this.sim.path.length;
                this.setActive(r, id, DISPLAY_SEC);
                for (let j = 0; j < racers.length; j++) {
                    if (j === i) continue;
                    const v = racers[j];
                    if (v.finished) continue;
                    if (Math.abs(v.progress - r.progress) * L > cfg.lemonRadiusCm) continue;
                    if (v.shieldT > 0) {
                        this.consumeShield(v);
                        out.push(this.ev(i, id, j, true, "use"));
                    } else {
                        v.slowT = Math.max(v.slowT, cfg.lemonSec);
                        v.slowMul = cfg.lemonMul;
                        out.push(this.ev(i, id, j, false, "use"));
                    }
                }
                if (out.length === 0) out.push(this.ev(i, id, -1, false, "use"));
                break;
            }
            case "tartar": {
                const trap = this.allocTrap();
                const s = this.sim.path.wrapS(r.s - TRAP_BEHIND_CM);
                const p = this.sim.path.pointAt(s, r.lateral);
                trap.id = this.nextTrapId++;
                trap.owner = i;
                trap.s = s;
                trap.lateral = r.lateral;
                trap.x = p.x;
                trap.z = p.z;
                trap.life = cfg.trapLifeSec;
                trap.armT = TRAP_ARM_SEC;
                trap.active = true;
                this.setActive(r, id, DISPLAY_SEC);
                out.push(this.ev(i, id, -1, false, "use"));
                break;
            }
            case "giant":
                r.giantT = cfg.giantSec;
                r.scaleMul = cfg.giantScale;
                this.setActive(r, id, cfg.giantSec);
                out.push(this.ev(i, id, -1, false, "use"));
                break;
            case "frozen": {
                const order = this.sim.rankOrder();
                const pos = order.indexOf(i);
                const target = pos > 0 ? order[pos - 1] : i; // leader backfires on itself
                const t = racers[target];
                this.setActive(r, id, DISPLAY_SEC);
                if (target !== i && t.shieldT > 0) {
                    this.consumeShield(t);
                    out.push(this.ev(i, id, target, true, "use"));
                } else {
                    t.frozenT = cfg.frozenSec;
                    out.push(this.ev(i, id, target, false, "use"));
                }
                break;
            }
            default:
                return [];
        }
        return out;
    }

    private allocTrap(): TrapState {
        for (let t = 0; t < this.traps.length; t++) {
            if (!this.traps[t].active) return this.traps[t];
        }
        if (this.traps.length < TRAP_POOL_MAX) {
            const trap: TrapState = { id: -1, owner: -1, s: 0, lateral: 0, x: 0, z: 0, life: 0, armT: 0, active: false };
            this.traps.push(trap);
            return trap;
        }
        // Pool full: recycle the trap closest to expiring.
        let best = this.traps[0];
        for (let t = 1; t < this.traps.length; t++) {
            if (this.traps[t].life < best.life) best = this.traps[t];
        }
        return best;
    }

    private consumeShield(r: RacerState): void {
        r.shieldT = 0;
        if (r.activeItem === "barrier") {
            r.activeItem = "";
            r.activeItemT = 0;
        }
    }

    private setActive(r: RacerState, id: string, sec: number): void {
        r.activeItem = id;
        r.activeItemT = sec;
    }

    private updateSpeedMuls(): void {
        const cfg = this.cfg;
        const racers = this.sim.racers;
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            r.itemSpeedMul =
                (r.boostT > 0 ? cfg.boostMul : 1) *
                (r.slowT > 0 ? r.slowMul : 1) *
                (r.frozenT > 0 ? cfg.frozenMul : 1) *
                (r.giantT > 0 ? cfg.giantSpeedMul : 1);
        }
    }

    /** Signed shortest arc difference a - b on the closed loop. */
    private wrappedDs(a: number, b: number): number {
        const L = this.sim.path.length;
        let d = this.sim.path.wrapS(a - b);
        if (d > L / 2) d -= L;
        return d;
    }

    private ev(racer: number, item: string, target: number, blocked: boolean, kind: "use" | "trapHit" | "bump"): ItemEvent {
        return { t: this.sim.raceTime, racer: racer, item: item, target: target, blocked: blocked, kind: kind };
    }
}
