/**
 * EbifryGPRacerVisuals.ts — racer SceneObjects + all race FX for EBIFRY GRAND PRIX AR.
 *
 * Owns: Racer_P1..P4 (Ebifry.glb instances, scale/tint/ring/shield), item box instances,
 *       trap blobs, trail ribbon, sparks / panko crumbs / confetti / golden sparkle meshes,
 *       podium placement.
 * Plain class (no @component, no @input) created by Main; build() runs from Main.onAwake and
 * touches only scene objects it creates/adopts. Holds NO race state — reads sim/items each frame.
 * Must not: create UI or text, play audio, or call sibling ScriptComponents.
 * Size reason: one cohesive FX owner (racers, rings, trail, 3 pooled particle meshes, podium/confetti); splitting would duplicate the per-frame pose cache.
 */
import { RaceSim } from "./EbifryGPRaceSim";
import { ItemSystem } from "./EbifryGPItems";
import {
    EBIFRY_PREFAB,
    ITEM_BOX_PREFAB,
    MeshKit,
    createMeshObject,
    makeAdditive,
    findOrCreateChild,
    VisualConfig,
    RacePhase,
    RACER_COUNT,
    RACER_LABELS,
    RACER_Y,
    ROAD_Y,
    ITEM_BOX_CENTER_Y,
    ITEM_BOX_SIZE,
    PODIUM_SPOTS,
    hexToVec4,
} from "./EbifryGPSceneContracts";

export interface RacerVisualsOptions {
    racersRoot: SceneObject;
    itemBoxesRoot: SceneObject;
    trapsRoot: SceneObject;
    fxRoot: SceneObject;
    podiumRoot: SceneObject;
    material: Material; // vertex-colour material, MeshKit layout
    cfg: VisualConfig;
}

const TRAP_POOL = 8;
const ICY = new vec4(0.7, 0.9, 1, 1);
const GOLD = new vec4(1, 0.82, 0.2, 1);
const CONFETTI_LOOP_SEC = 6;
const DEG2RAD = Math.PI / 180;

/** Fixed-capacity particle pool (parallel arrays, no per-frame allocation of slots). */
class Particles {
    readonly cap: number;
    x: number[] = [];
    y: number[] = [];
    z: number[] = [];
    vx: number[] = [];
    vy: number[] = [];
    vz: number[] = [];
    life: number[] = [];
    max: number[] = [];
    r: number[] = [];
    g: number[] = [];
    b: number[] = [];
    owner: number[] = [];
    alive = 0;
    private cursor = 0;

    constructor(cap: number) {
        this.cap = Math.max(1, cap);
        for (let i = 0; i < this.cap; i++) {
            this.x.push(0); this.y.push(0); this.z.push(0);
            this.vx.push(0); this.vy.push(0); this.vz.push(0);
            this.life.push(0); this.max.push(1);
            this.r.push(1); this.g.push(1); this.b.push(1);
            this.owner.push(-1);
        }
    }

    spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number,
          r: number, g: number, b: number, owner: number): boolean {
        for (let k = 0; k < this.cap; k++) {
            const i = (this.cursor + k) % this.cap;
            if (this.life[i] > 0) continue;
            this.x[i] = x; this.y[i] = y; this.z[i] = z;
            this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
            this.life[i] = life; this.max[i] = life;
            this.r[i] = r; this.g[i] = g; this.b[i] = b;
            this.owner[i] = owner;
            this.cursor = i + 1;
            this.alive++;
            return true;
        }
        return false;
    }

    clear(): void {
        for (let i = 0; i < this.cap; i++) this.life[i] = 0;
        this.alive = 0;
    }
}

/** A dynamic MeshKit-backed mesh object that is disabled while empty. */
class DynMesh {
    readonly obj: SceneObject;
    readonly builder: MeshBuilder;
    readonly kit = new MeshKit();
    private shown = false;

    constructor(parent: SceneObject, name: string, material: Material) {
        this.builder = MeshKit.createBuilder();
        // Seed with a degenerate black triangle so the RenderMesh is valid before first use.
        this.kit.addTri([0, 0, 0], [0.001, 0, 0], [0, 0, 0.001], [0, 1, 0], new vec4(0, 0, 0, 0));
        this.kit.writeTo(this.builder);
        this.kit.clear();
        this.obj = createMeshObject(parent, name, this.builder.getMesh(), material);
        this.obj.enabled = false;
    }

    /** Push kit contents (or hide when empty). Kit is cleared afterwards. */
    commit(): void {
        if (this.kit.vertexCount() > 0) {
            this.kit.writeTo(this.builder);
            if (!this.shown) { this.obj.enabled = true; this.shown = true; }
        } else if (this.shown) {
            this.obj.enabled = false;
            this.shown = false;
        }
        this.kit.clear();
    }

    hide(): void {
        this.kit.clear();
        this.obj.enabled = false;
        this.shown = false;
    }
}

export class RacerVisuals {
    private opts: RacerVisualsOptions;
    private cfg: VisualConfig;
    private addMat: Material;

    // Racers
    private racerObjs: SceneObject[] = [];
    private visualObjs: SceneObject[] = [];
    private ringObjs: SceneObject[] = [];
    private shieldObjs: SceneObject[] = [];
    private tintPasses: Pass[][] = [];
    private tintBase: vec4[][] = [];
    private tintAmt: number[] = [];
    private tintApplied: number[] = [];
    private smScale: number[] = [];
    private posX: number[] = [];
    private posY: number[] = [];
    private posZ: number[] = [];
    private yawRad: number[] = [];
    private sparkAcc: number[] = [];
    private crumbAcc: number[] = [];
    private ownerCount: number[] = [];

    // Item boxes / traps
    private boxObjs: SceneObject[] = [];
    private boxWasAvail: boolean[] = [];
    private boxPopT: number[] = [];
    private boxAngle = 0;
    private trapObjs: SceneObject[] = [];

    // FX
    private trail: DynMesh;
    private sparksMesh: DynMesh;
    private crumbsMesh: DynMesh;
    private confettiMesh: DynMesh;
    private sparks: Particles;
    private crumbs: Particles;
    private trailX: number[] = [];
    private trailZ: number[] = [];
    private trailOwner = -1;
    private trailDirty = false;

    // Podium / confetti
    private podiumActive = false;
    private podiumSlot: number[] = [];
    private podiumWinner = -1;
    private confettiT = 0;
    private confettiOn = false;
    private cX: number[] = [];
    private cY: number[] = [];
    private cZ: number[] = [];
    private cVy: number[] = [];
    private cPh: number[] = [];
    private cCol: number[] = [];
    private cAlive: boolean[] = [];

    constructor(opts: RacerVisualsOptions) {
        this.opts = opts;
        this.cfg = opts.cfg;
    }

    // -----------------------------------------------------------------------
    build(sim: RaceSim, items: ItemSystem): void {
        const o = this.opts;
        this.addMat = makeAdditive(o.material);

        // Shared static meshes
        const shieldKit = new MeshKit();
        shieldKit.addSphere(0, 0, 0, 1.0, 8, 14, new vec4(0.35, 0.75, 0.85, 1));
        const shieldMesh = shieldKit.build();

        for (let i = 0; i < RACER_COUNT; i++) {
            const racer = findOrCreateChild(o.racersRoot, "Racer_" + RACER_LABELS[i]);
            const visual = findOrCreateChild(racer, "Visual");
            if (visual.getChildrenCount() === 0) EBIFRY_PREFAB.instantiate(visual);
            this.racerObjs.push(racer);
            this.visualObjs.push(visual);
            this.cloneTintMaterials(i, visual);

            const col = this.cfg.racerColors[i] || new vec4(1, 1, 1, 1);
            const glow = this.cfg.ringGlow;
            const ringCol = new vec4(
                col.r + (1 - col.r) * glow, col.g + (1 - col.g) * glow, col.b + (1 - col.b) * glow, 1);
            const ringKit = new MeshKit();
            ringKit.addRing(0, 0, 0, 1.0, 1.35, 32, ringCol);
            const ring = createMeshObject(racer, "SelectRing", ringKit.build(), this.addMat);
            ring.getTransform().setLocalPosition(new vec3(0, 0.03, 0));
            ring.enabled = false;
            this.ringObjs.push(ring);

            const shield = createMeshObject(racer, "Shield", shieldMesh, this.addMat);
            shield.getTransform().setLocalPosition(new vec3(0, 0.4, 0));
            shield.enabled = false;
            this.shieldObjs.push(shield);

            this.tintAmt.push(0);
            this.tintApplied.push(0);
            this.smScale.push(1);
            this.posX.push(0); this.posY.push(RACER_Y); this.posZ.push(0);
            this.yawRad.push(0);
            this.sparkAcc.push(0);
            this.crumbAcc.push(0);
            this.ownerCount.push(0);
            this.podiumSlot.push(-1);
        }

        // Item boxes
        for (let k = 0; k < items.boxes.length; k++) {
            const w = findOrCreateChild(o.itemBoxesRoot, "ItemBox_" + k);
            if (w.getChildrenCount() === 0) ITEM_BOX_PREFAB.instantiate(w);
            this.boxObjs.push(w);
            this.boxWasAvail.push(items.boxes[k].available);
            this.boxPopT.push(0);
        }

        // Trap pool (tartar sauce blob)
        const trapKit = new MeshKit();
        const cream = new vec4(0.96, 0.94, 0.86, 1);
        trapKit.addDisk(0, 0, 0, 0.45, 18, cream);
        trapKit.addSphere(0.15, 0.02, 0.08, 0.13, 4, 8, cream);
        trapKit.addSphere(-0.14, 0.02, 0.12, 0.11, 4, 8, cream);
        trapKit.addSphere(0.0, 0.02, -0.17, 0.12, 4, 8, cream);
        const trapMesh = trapKit.build();
        for (let k = 0; k < TRAP_POOL; k++) {
            const t = createMeshObject(o.trapsRoot, "Trap_" + k, trapMesh, o.material);
            t.enabled = false;
            this.trapObjs.push(t);
        }

        // Dynamic FX meshes
        this.trail = new DynMesh(o.fxRoot, "Trail", this.addMat);
        this.sparksMesh = new DynMesh(o.fxRoot, "Sparks", this.addMat);
        this.crumbsMesh = new DynMesh(o.fxRoot, "Crumbs", o.material);
        this.confettiMesh = new DynMesh(o.fxRoot, "Confetti", this.addMat);
        const sc = Math.max(1, this.cfg.sparkCount);
        this.sparks = new Particles(sc * RACER_COUNT + 48);
        this.crumbs = new Particles(sc * RACER_COUNT);
        for (let k = 0; k < this.cfg.confettiCount; k++) {
            this.cX.push(0); this.cY.push(0); this.cZ.push(0);
            this.cVy.push(0); this.cPh.push(0); this.cCol.push(0); this.cAlive.push(false);
        }

        o.podiumRoot.enabled = false;
        this.resetAll(sim, items);
    }

    private cloneTintMaterials(i: number, visual: SceneObject): void {
        const passes: Pass[] = [];
        const bases: vec4[] = [];
        const rmvs: RenderMeshVisual[] = [];
        const walk = (so: SceneObject): void => {
            const found = so.getComponents("Component.RenderMeshVisual") as RenderMeshVisual[];
            for (let k = 0; k < found.length; k++) rmvs.push(found[k]);
            for (let c = 0; c < so.getChildrenCount(); c++) walk(so.getChild(c));
        };
        walk(visual);
        for (let r = 0; r < rmvs.length; r++) {
            try {
                const rmv = rmvs[r];
                const n = rmv.getMaterialsCount();
                const clones: Material[] = [];
                for (let m = 0; m < n; m++) {
                    const src = rmv.getMaterial(m);
                    clones.push(src ? src.clone() : src);
                }
                rmv.clearMaterials();
                for (let m = 0; m < clones.length; m++) {
                    if (!clones[m]) continue;
                    rmv.addMaterial(clones[m]);
                    try {
                        const pass = clones[m].mainPass;
                        // glTF PBR materials (photoreal racer) expose baseColorFactor; legacy ones baseColor.
                        let bc = (pass as any).baseColorFactor as vec4;
                        if (!bc || bc.r === undefined) bc = (pass as any).baseColor as vec4;
                        if (bc && bc.r !== undefined) {
                            passes.push(pass);
                            bases.push(new vec4(bc.r, bc.g, bc.b, bc.a));
                        }
                    } catch (e) {
                        // no baseColor on this shader — leave untinted
                    }
                }
            } catch (e) {
                // material cloning unsupported on this visual — leave natural colours
            }
        }
        this.tintPasses[i] = passes;
        this.tintBase[i] = bases;
    }

    private applyTint(i: number, amt: number): void {
        const passes = this.tintPasses[i];
        const bases = this.tintBase[i];
        if (!passes) return;
        for (let k = 0; k < passes.length; k++) {
            try {
                const b = bases[k];
                const c = new vec4(
                    b.r + (b.r * ICY.r - b.r) * amt,
                    b.g + (b.g * ICY.g - b.g) * amt,
                    b.b + (b.b * ICY.b - b.b) * amt,
                    b.a);
                const ps = passes[k] as any;
                if (ps.baseColorFactor !== undefined) ps.baseColorFactor = c;
                else ps.baseColor = c;
            } catch (e) {
                // ignore
            }
        }
        this.tintApplied[i] = amt;
    }

    // -----------------------------------------------------------------------
    update(dt: number, realDt: number, sim: RaceSim, items: ItemSystem, phase: RacePhase, selectedIndex: number): void {
        if (this.racerObjs.length === 0) return;
        const t = getTime();
        const k = Math.min(1, realDt * 6);
        const emit = (phase === "Racing" || phase === "Finished") && dt > 0;

        for (let i = 0; i < RACER_COUNT; i++) {
            const rs = sim.racers[i];
            if (!rs) continue;
            const onPodium = this.podiumActive && this.podiumSlot[i] >= 0;
            const target = onPodium ? 1 : rs.scaleMul > 0 ? rs.scaleMul : 1;
            this.smScale[i] += (target - this.smScale[i]) * k;
            const sm = this.smScale[i];

            if (!onPodium) {
                const pose = sim.getPose(i);
                this.placeRacer(i, pose.x, RACER_Y, pose.z, pose.yaw);
            }
            this.applyVisualScale(i);

            // Frozen tint
            const tintTarget = !onPodium && rs.frozenT > 0 ? 1 : 0;
            this.tintAmt[i] += (tintTarget - this.tintAmt[i]) * Math.min(1, realDt * 5);
            if (Math.abs(this.tintAmt[i] - this.tintApplied[i]) > 0.01 ||
                (tintTarget === 0 && this.tintAmt[i] < 0.01 && this.tintApplied[i] !== 0)) {
                this.applyTint(i, this.tintAmt[i] < 0.01 ? 0 : this.tintAmt[i]);
            }

            // Selection ring
            const ringOn = selectedIndex === i && this.racerObjs[i].enabled;
            if (this.ringObjs[i].enabled !== ringOn) this.ringObjs[i].enabled = ringOn;
            if (ringOn) {
                const p = sm * (1 + 0.04 * (1 + Math.sin(t * 4)));
                this.ringObjs[i].getTransform().setLocalScale(new vec3(p, 1, p));
            }

            // Shield bubble
            const shieldOn = !onPodium && rs.shieldT > 0;
            if (this.shieldObjs[i].enabled !== shieldOn) this.shieldObjs[i].enabled = shieldOn;
            if (shieldOn) {
                const p = sm * (1 + 0.05 * Math.sin(t * 3 + i));
                const tr = this.shieldObjs[i].getTransform();
                tr.setLocalScale(new vec3(p, p, p));
                tr.setLocalPosition(new vec3(0, 0.4 * sm, 0));
                tr.setLocalRotation(quat.fromEulerAngles(0, t * 0.6, 0));
            }

            // Spawn sparks / crumbs
            if (emit && !onPodium && !rs.finished) {
                const rate = (rs.drifting ? 25 : 0) + (rs.boostT > 0 ? 40 : 0);
                this.sparkAcc[i] += rate * dt;
                while (this.sparkAcc[i] >= 1) {
                    this.sparkAcc[i] -= 1;
                    if (this.ownerCount[i] >= this.cfg.sparkCount) continue;
                    this.spawnTailSpark(i, rs.boostT > 0);
                }
                this.crumbAcc[i] += (rs.drifting ? 15 : 0) * dt;
                while (this.crumbAcc[i] >= 1) {
                    this.crumbAcc[i] -= 1;
                    this.spawnCrumb(i);
                }
            } else {
                this.sparkAcc[i] = 0;
                this.crumbAcc[i] = 0;
            }
        }

        this.updateTrail(selectedIndex);
        this.updateBoxes(realDt, t, items);
        this.updateTraps(items);
        this.updateParticles(dt, t);
        this.updateConfetti(realDt, t);
    }

    private placeRacer(i: number, x: number, y: number, z: number, yaw: number): void {
        const tr = this.racerObjs[i].getTransform();
        tr.setLocalPosition(new vec3(x, y, z));
        tr.setLocalRotation(quat.fromEulerAngles(0, yaw, 0));
        this.posX[i] = x;
        this.posY[i] = y;
        this.posZ[i] = z;
        this.yawRad[i] = yaw;
    }

    private applyVisualScale(i: number): void {
        const s = this.cfg.racerScale * this.smScale[i];
        const tr = this.visualObjs[i].getTransform();
        tr.setLocalScale(new vec3(s, s, s));
        // EbifryReal.glb: belly at 4.7 model units, centred on Z (old procedural model needed +9.6 on Z).
        tr.setLocalPosition(new vec3(0, -4.7 * s, 0));
    }

    private spawnTailSpark(i: number, boost: boolean): void {
        const sm = this.smScale[i];
        const yaw = this.yawRad[i];
        const sx = Math.sin(yaw), cz = Math.cos(yaw);
        const back = -1.2 * sm;
        const x = this.posX[i] + sx * back;
        const z = this.posZ[i] + cz * back;
        const y = this.posY[i] + 0.25 * sm;
        const spd = boost ? 6 : 3;
        const vx = -sx * spd * (0.5 + Math.random()) + (Math.random() - 0.5) * 3;
        const vz = -cz * spd * (0.5 + Math.random()) + (Math.random() - 0.5) * 3;
        const vy = 2 + Math.random() * 3;
        const g = boost ? 0.45 + Math.random() * 0.3 : 0.7 + Math.random() * 0.25;
        if (this.sparks.spawn(x, y, z, vx, vy, vz, 0.3 + Math.random() * 0.2, 1, g, boost ? 0.1 : 0.25, i)) {
            this.ownerCount[i]++;
        }
    }

    private spawnCrumb(i: number): void {
        const sm = this.smScale[i];
        const yaw = this.yawRad[i];
        const sx = Math.sin(yaw), cz = Math.cos(yaw);
        const x = this.posX[i] + sx * (-1.0 * sm) + (Math.random() - 0.5) * 0.6 * sm;
        const z = this.posZ[i] + cz * (-1.0 * sm) + (Math.random() - 0.5) * 0.6 * sm;
        this.crumbs.spawn(x, this.posY[i] + 0.3 * sm, z,
            (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2,
            0.8, 0.85, 0.66 + Math.random() * 0.1, 0.36, i);
    }

    // -----------------------------------------------------------------------
    private updateTrail(sel: number): void {
        if (sel !== this.trailOwner) {
            this.trailOwner = sel;
            this.trailX.length = 0;
            this.trailZ.length = 0;
            this.trailDirty = true;
        }
        const valid = sel >= 0 && sel < RACER_COUNT && !(this.podiumActive && this.podiumSlot[sel] >= 0);
        if (valid) {
            const x = this.posX[sel], z = this.posZ[sel];
            const n = this.trailX.length;
            if (n === 0) {
                this.trailX.push(x); this.trailZ.push(z);
                this.trailDirty = true;
            } else {
                const dx = x - this.trailX[0], dz = z - this.trailZ[0];
                if (dx * dx + dz * dz >= 0.15 * 0.15) {
                    if (dx * dx + dz * dz > 25) { // teleport (grid reset) — restart the trail
                        this.trailX.length = 0; this.trailZ.length = 0;
                    }
                    this.trailX.unshift(x); this.trailZ.unshift(z);
                    const max = Math.max(2, this.cfg.trailLength);
                    if (this.trailX.length > max) { this.trailX.pop(); this.trailZ.pop(); }
                    this.trailDirty = true;
                }
            }
        }
        if (!this.trailDirty) return;
        this.trailDirty = false;
        const n = this.trailX.length;
        if (!valid || n < 2) { this.trail.hide(); return; }
        const col = this.cfg.racerColors[sel] || new vec4(1, 1, 1, 1);
        const kit = this.trail.kit;
        const y = 1.6;
        for (let s = 0; s < n - 1; s++) {
            const x0 = this.trailX[s], z0 = this.trailZ[s];
            const x1 = this.trailX[s + 1], z1 = this.trailZ[s + 1];
            let dx = x1 - x0, dz = z1 - z0;
            const len = Math.sqrt(dx * dx + dz * dz);
            if (len < 1e-5) continue;
            dx /= len; dz /= len;
            const f0 = 1 - s / (n - 1);
            const f1 = 1 - (s + 1) / (n - 1);
            const h0 = 0.175 * (0.4 + 0.6 * f0);
            const h1 = 0.175 * (0.4 + 0.6 * f1);
            const f = (f0 + f1) * 0.5;
            const c = new vec4(col.r * f, col.g * f, col.b * f, f);
            kit.addQuad(
                [x0 - dz * h0, y, z0 + dx * h0],
                [x0 + dz * h0, y, z0 - dx * h0],
                [x1 + dz * h1, y, z1 - dx * h1],
                [x1 - dz * h1, y, z1 + dx * h1],
                [0, 1, 0], c);
        }
        this.trail.commit();
    }

    private updateBoxes(realDt: number, t: number, items: ItemSystem): void {
        this.boxAngle += 90 * DEG2RAD * realDt;
        const rot = quat.fromEulerAngles(0, this.boxAngle, 0);
        for (let k = 0; k < this.boxObjs.length; k++) {
            const box = items.boxes[k];
            if (!box) continue;
            const w = this.boxObjs[k];
            if (box.available && !this.boxWasAvail[k]) this.boxPopT[k] = 0.25;
            this.boxWasAvail[k] = box.available;
            if (w.enabled !== box.available) w.enabled = box.available;
            if (!box.available) continue;
            let sc = 1;
            if (this.boxPopT[k] > 0) {
                this.boxPopT[k] = Math.max(0, this.boxPopT[k] - realDt);
                sc = 0.2 + 0.8 * (1 - this.boxPopT[k] / 0.25);
            }
            const tr = w.getTransform();
            const bob = Math.sin(t * 2 + k * 1.3) * 0.1;
            tr.setLocalPosition(new vec3(box.x, ITEM_BOX_CENTER_Y - ITEM_BOX_SIZE / 2 + bob, box.z));
            tr.setLocalRotation(rot);
            tr.setLocalScale(new vec3(sc, sc, sc));
        }
    }

    private updateTraps(items: ItemSystem): void {
        for (let k = 0; k < TRAP_POOL; k++) {
            const tr = items.traps[k];
            const on = !!tr && tr.active;
            const obj = this.trapObjs[k];
            if (obj.enabled !== on) obj.enabled = on;
            if (on) obj.getTransform().setLocalPosition(new vec3(tr.x, 1.57, tr.z));
        }
    }

    private updateParticles(dt: number, t: number): void {
        // Sparks
        const sp = this.sparks;
        for (let i = 0; i < RACER_COUNT; i++) this.ownerCount[i] = 0;
        const kit = this.sparksMesh.kit;
        if (sp.alive > 0) {
            let alive = 0;
            for (let p = 0; p < sp.cap; p++) {
                if (sp.life[p] <= 0) continue;
                sp.life[p] -= dt;
                if (sp.life[p] <= 0) continue;
                sp.vy[p] -= 25 * dt;
                sp.x[p] += sp.vx[p] * dt;
                sp.y[p] += sp.vy[p] * dt;
                sp.z[p] += sp.vz[p] * dt;
                if (sp.y[p] < ROAD_Y + 0.06) { sp.y[p] = ROAD_Y + 0.06; sp.vy[p] *= -0.3; }
                alive++;
                const o = sp.owner[p];
                if (o >= 0 && o < RACER_COUNT) this.ownerCount[o]++;
                const f = sp.life[p] / sp.max[p];
                kit.addBox(sp.x[p], sp.y[p], sp.z[p], 0.12, 0.12, 0.12,
                    new vec4(sp.r[p] * f, sp.g[p] * f, sp.b[p] * f, 1));
            }
            sp.alive = alive;
        }
        // Golden sparkle above the podium winner
        if (this.podiumActive && this.podiumWinner >= 0) {
            const cx = this.posX[this.podiumWinner];
            const cy = this.posY[this.podiumWinner];
            const cz = this.posZ[this.podiumWinner];
            for (let s = 0; s < 20; s++) {
                const a = s * 2.399 + t * 0.4;
                const r = 1.2 + 0.4 * Math.sin(t * 1.3 + s);
                const tw = Math.max(0, Math.sin(t * 6 + s * 1.7));
                if (tw <= 0.02) continue;
                const sz = 0.08 + 0.1 * tw;
                kit.addBox(cx + Math.cos(a) * r, cy + 1.0 + (s % 5) * 0.45, cz + Math.sin(a) * r,
                    sz, sz, sz, new vec4(GOLD.r * tw, GOLD.g * tw, GOLD.b * tw, 1));
            }
        }
        this.sparksMesh.commit();

        // Crumbs
        const cr = this.crumbs;
        if (cr.alive > 0) {
            let alive = 0;
            const ck = this.crumbsMesh.kit;
            for (let p = 0; p < cr.cap; p++) {
                if (cr.life[p] <= 0) continue;
                cr.life[p] -= dt;
                if (cr.life[p] <= 0) continue;
                if (cr.y[p] > 1.56) {
                    cr.vy[p] -= 40 * dt;
                    cr.x[p] += cr.vx[p] * dt;
                    cr.y[p] += cr.vy[p] * dt;
                    cr.z[p] += cr.vz[p] * dt;
                    if (cr.y[p] <= 1.56) { cr.y[p] = 1.56; cr.vx[p] = 0; cr.vy[p] = 0; cr.vz[p] = 0; }
                }
                alive++;
                const s = 0.1 * Math.min(1, cr.life[p] / 0.2);
                ck.addBox(cr.x[p], cr.y[p] + s * 0.5, cr.z[p], s, s, s, new vec4(cr.r[p], cr.g[p], cr.b[p], 1));
            }
            cr.alive = alive;
            this.crumbsMesh.commit();
        } else {
            this.crumbsMesh.commit();
        }
    }

    // -----------------------------------------------------------------------
    private spawnConfetti(k: number, initial: boolean): void {
        const w = this.podiumWinner >= 0 ? this.podiumWinner : 0;
        const bx = this.posX[w], by = this.posY[w], bz = this.posZ[w];
        this.cX[k] = bx + (Math.random() - 0.5) * 6;
        this.cY[k] = initial ? by + 2 + Math.random() * 7 : by + 6 + Math.random() * 3;
        this.cZ[k] = bz + (Math.random() - 0.5) * 4;
        this.cVy[k] = 1.5 + Math.random() * 1.5;
        this.cPh[k] = Math.random() * Math.PI * 2;
        this.cCol[k] = Math.floor(Math.random() * (RACER_COUNT + 1));
        this.cAlive[k] = true;
    }

    private updateConfetti(realDt: number, t: number): void {
        if (!this.confettiOn) return;
        this.confettiT += realDt;
        const kit = this.confettiMesh.kit;
        const h = 0.09;
        let any = false;
        for (let k = 0; k < this.cX.length; k++) {
            if (!this.cAlive[k]) continue;
            this.cY[k] -= this.cVy[k] * realDt;
            this.cX[k] += Math.sin(t * 3 + this.cPh[k]) * 0.6 * realDt;
            this.cZ[k] += Math.cos(t * 2.3 + this.cPh[k]) * 0.4 * realDt;
            if (this.cY[k] < 1.6) {
                if (this.confettiT < CONFETTI_LOOP_SEC) this.spawnConfetti(k, false);
                else { this.cAlive[k] = false; continue; }
            }
            any = true;
            const a = t * 5 + this.cPh[k];
            const b = a * 0.7;
            const ux = h * Math.cos(a), uz = h * Math.sin(a);
            const vy = h * Math.cos(b), vz = h * Math.sin(b);
            const nx = 0 * vz - uz * vy, ny = uz * 0 - ux * vz, nz = ux * vy - 0;
            const ci = this.cCol[k];
            const c = ci < RACER_COUNT ? (this.cfg.racerColors[ci] || GOLD) : GOLD;
            const x = this.cX[k], y = this.cY[k], z = this.cZ[k];
            kit.addQuad(
                [x - ux, y - vy, z - uz - vz],
                [x + ux, y - vy, z + uz - vz],
                [x + ux, y + vy, z + uz + vz],
                [x - ux, y + vy, z - uz + vz],
                [nx, ny, nz], c);
        }
        this.confettiMesh.commit();
        if (!any) this.confettiOn = false;
    }

    // -----------------------------------------------------------------------
    resetAll(sim: RaceSim, items: ItemSystem): void {
        this.hidePodium();
        this.podiumActive = false;
        this.podiumWinner = -1;
        for (let i = 0; i < this.racerObjs.length; i++) {
            this.podiumSlot[i] = -1;
            const rs = sim.racers[i];
            this.smScale[i] = rs && rs.scaleMul > 0 ? rs.scaleMul : 1;
            const pose = sim.getPose(i);
            this.placeRacer(i, pose.x, RACER_Y, pose.z, pose.yaw);
            this.applyVisualScale(i);
            this.tintAmt[i] = 0;
            this.applyTint(i, 0);
            this.shieldObjs[i].enabled = false;
            this.sparkAcc[i] = 0;
            this.crumbAcc[i] = 0;
            this.ownerCount[i] = 0;
        }
        this.trailX.length = 0;
        this.trailZ.length = 0;
        this.trailOwner = -1;
        this.trail.hide();
        this.sparks.clear();
        this.crumbs.clear();
        this.sparksMesh.hide();
        this.crumbsMesh.hide();
        for (let k = 0; k < this.trapObjs.length; k++) this.trapObjs[k].enabled = false;
        for (let k = 0; k < this.boxObjs.length; k++) {
            const box = items.boxes[k];
            const w = this.boxObjs[k];
            w.enabled = true;
            this.boxWasAvail[k] = box ? box.available : true;
            this.boxPopT[k] = 0;
            const tr = w.getTransform();
            if (box) tr.setLocalPosition(new vec3(box.x, ITEM_BOX_CENTER_Y - ITEM_BOX_SIZE / 2, box.z));
            tr.setLocalScale(new vec3(1, 1, 1));
        }
    }

    showPodium(order: number[]): void {
        for (let i = 0; i < this.racerObjs.length; i++) this.podiumSlot[i] = -1;
        const n = Math.min(3, order.length, PODIUM_SPOTS.length);
        for (let p = 0; p < n; p++) {
            const i = order[p];
            if (i < 0 || i >= this.racerObjs.length) continue;
            this.podiumSlot[i] = p;
            const spot = PODIUM_SPOTS[p];
            this.placeRacer(i, spot.x, spot.y, spot.z, 0);
            this.shieldObjs[i].enabled = false;
        }
        this.podiumWinner = n > 0 ? order[0] : -1;
        this.podiumActive = true;
        this.opts.podiumRoot.enabled = true;
        this.confettiT = 0;
        this.confettiOn = this.cX.length > 0;
        for (let k = 0; k < this.cX.length; k++) this.spawnConfetti(k, true);
    }

    hidePodium(): void {
        this.opts.podiumRoot.enabled = false;
        this.confettiOn = false;
        for (let k = 0; k < this.cAlive.length; k++) this.cAlive[k] = false;
        if (this.confettiMesh) this.confettiMesh.hide();
    }

    getRacerWorldPoint(i: number, heightAboveRoadCm: number): vec3 {
        const obj = this.racerObjs[i];
        if (!obj) return new vec3(0, 0, 0);
        const h = heightAboveRoadCm * (this.smScale[i] || 1);
        return obj.getTransform().getWorldTransform().multiplyPoint(new vec3(0, h, 0));
    }

    getRacerYawDeg(i: number): number {
        return (this.yawRad[i] || 0) / DEG2RAD;
    }

    burst(i: number, colorHex: string): void {
        if (!this.sparks || i < 0 || i >= this.racerObjs.length) return;
        const c = hexToVec4(colorHex);
        const sm = this.smScale[i];
        const x = this.posX[i], y = this.posY[i] + 0.8 * sm, z = this.posZ[i];
        for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + Math.random() * 0.4;
            const sp = 3 + Math.random() * 2;
            this.sparks.spawn(x, y, z, Math.cos(a) * sp, 3 + Math.random() * 2, Math.sin(a) * sp,
                0.5, c.r, c.g, c.b, -1);
        }
    }
}
