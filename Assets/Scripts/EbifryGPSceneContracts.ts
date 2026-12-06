/**
 * EbifryGPSceneContracts.ts — shared type surface for EBIFRY GRAND PRIX AR.
 *
 * Owns: stable SceneObject names, fixed internal asset refs (racer + item box GLBs),
 *       racer colours/labels, layout constants (diorama-local cm, from plan.spatial_layout,
 *       already shifted: DioramaRoot world (0,-15,-50)), every cross-file data type
 *       (RacerState, SimEvent, ItemEvent, configs), TrackPath (arc-length centreline),
 *       MeshKit (vertex-colour MeshBuilder helper) and small scene helpers.
 * @input: none (plain module).
 * Size reason: deliberately the single shared type surface (types + TrackPath + MeshKit) so no sibling guesses a signature.
 * Must not: create UI, hold race state, touch sibling ScriptComponents.
 */
import { COURSE_POINTS } from "./Data/CourseData";

// ---------------------------------------------------------------------------
// Logging
export const LOG_PREFIX = "[EBIFRY]";
export function log(msg: string): void {
    print(LOG_PREFIX + " " + msg);
}

// ---------------------------------------------------------------------------
// Fixed internal assets (not Inspector-swappable).
// Photoreal racer (Meshy image-to-3D, Blender-optimised 3.5k tris; nose +Z, tail -Z). Old procedural model: ../Imported/Ebifry.glb
export const EBIFRY_PREFAB = requireAsset("../Models/EbifryReal.glb") as ObjectPrefab;
export const ITEM_BOX_PREFAB = requireAsset("../GeneratedMeshes/ItemBox.glb") as ObjectPrefab;

// ---------------------------------------------------------------------------
// Scene names (authored by skeleton/bootstrap; adopted by name, created if missing).
export const SCENE = {
    root: "EbifryGP",
    diorama: "DioramaRoot",
    table: "VirtualTable",
    base: "DioramaBase",
    track: "Track",
    props: "Props",
    racers: "Racers",
    itemBoxes: "ItemBoxes",
    traps: "Traps",
    fx: "FX",
    podium: "Podium",
};

// Authored prop wrappers under DioramaRoot/Props (each has a <Name>Mesh child). r = footprint radius cm.
export const PROP_WRAPPERS: { name: string; r: number; nudge: boolean }[] = [
    { name: "StartFinishGate", r: 0, nudge: false }, // straddles the road on purpose
    { name: "FountainTower", r: 1.5, nudge: true },
    { name: "SogakudoBandstand", r: 1.4, nudge: true },
    { name: "RoseFlowerBed_0", r: 1.2, nudge: true },
    { name: "RoseFlowerBed_1", r: 1.2, nudge: true },
    { name: "ArchedBridge", r: 0, nudge: false }, // sits on the pond, never on the road
    { name: "SakuraTree_0", r: 1.3, nudge: true },
    { name: "SakuraTree_1", r: 1.3, nudge: true },
    { name: "SakuraTree_2", r: 1.3, nudge: true },
    { name: "SakuraTree_3", r: 1.3, nudge: true },
    { name: "KokaidoHall", r: 1.8, nudge: true },
    { name: "LibraryBuilding", r: 1.7, nudge: true },
    { name: "StationAiTower", r: 0, nudge: false }, // off the base
];

// ---------------------------------------------------------------------------
// Racers
export const RACER_COUNT = 4;
export const RACER_LABELS = ["P1", "P2", "P3", "P4"];
export const RACER_COLOR_NAMES = ["red", "blue", "yellow", "green"];
export const RACER_COLOR_HEX = ["#e8322f", "#2f6fe8", "#f2c919", "#2fbf4a"];

export const ITEM_IDS = ["boost", "barrier", "lemon", "tartar", "giant", "frozen"];
export const ITEM_LABELS: { [id: string]: string } = {
    boost: "BOOST",
    barrier: "BARRIER",
    lemon: "LEMON",
    tartar: "TARTAR",
    giant: "GIANT",
    frozen: "FROZEN",
};
export const ITEM_COLOR_HEX: { [id: string]: string } = {
    boost: "#ff9a2e",
    barrier: "#7fd8ff",
    lemon: "#f5e663",
    tartar: "#f4f1e6",
    giant: "#ff7aa8",
    frozen: "#a8e4ff",
};

export function hexToVec4(hex: string, alpha: number = 1): vec4 {
    const h = hex.replace("#", "");
    const r = parseInt(h.substring(0, 2), 16) / 255;
    const g = parseInt(h.substring(2, 4), 16) / 255;
    const b = parseInt(h.substring(4, 6), 16) / 255;
    return new vec4(r, g, b, alpha);
}

// ---------------------------------------------------------------------------
// Layout constants — diorama-local cm unless stated "world".
export const DIORAMA_DEFAULT_WORLD = { x: 0, y: -15, z: -50 };
export const TABLE = { topY: -15, width: 70, depth: 45, thick: 3, centerX: 0, centerZ: -50, legBottomY: -87, legSize: 3 }; // world
export const BASE = { width: 30, depth: 20, height: 1.5 };
export const GRASS_TOP_Y = 1.5;
export const ROAD_Y = 1.55;
export const KERB_Y = 1.58;
export const KERB_WIDTH = 0.3;
export const BARRIER_HEIGHT = 0.4;
export const RACER_Y = 1.58; // belly rests on the road surface (+kerb epsilon)
export const ITEM_BOX_CENTER_Y = 2.3; // ItemBox.glb pivot is base-centre: place root at y = 2.3 - 0.5
export const ITEM_BOX_SIZE = 1.0;
export const LAWN = { x: -7.6, z: -5.2, r: 1.8, y: 1.51 };
export const POND = { x: -8.4, z: -1.4, r: 1.63, y: 1.52 };
// 2x2 staggered grid behind point 0. arc = cm along the centreline (negative = behind the line), lat = +right.
export const GRID_SLOTS: { arc: number; lat: number }[] = [
    { arc: -0.8, lat: -0.55 },
    { arc: -1.6, lat: 0.55 },
    { arc: -2.4, lat: -0.55 },
    { arc: -3.2, lat: 0.55 },
];
// Podium (DioramaRoot/Podium at local (-21,0,0), Podium.glb 9 x 2 x 3.2, three 3-cm blocks:
// gold centre, silver at podium-local +X, bronze at -X). Step-top heights estimated from the 2.0 cm aabb.
export const PODIUM_LOCAL = { x: -21, y: 0, z: 0 };
export const PODIUM_SPOTS: { x: number; y: number; z: number }[] = [
    // Podium sits behind the base (DioramaRoot local -7.5, 0, -14) so it stays inside the start view.
    { x: -7.5, y: 2.0, z: -14 }, // 1st
    { x: -4.5, y: 1.5, z: -14 }, // 2nd (+X block)
    { x: -10.5, y: 1.1, z: -14 }, // 3rd (-X block)
];

// ---------------------------------------------------------------------------
// Shared types
export type RacePhase = "PreRace" | "Countdown" | "Racing" | "Finished";

export type SfxName =
    | "CountdownBeep"
    | "GoHorn"
    | "ItemPickup"
    | "BoostWhoosh"
    | "BarrierShimmer"
    | "LemonZap"
    | "TartarSplat"
    | "GiantBoing"
    | "FreezeCrackle"
    | "OvertakeBlip"
    | "LeadChangeChime"
    | "FinalLapSting"
    | "FinishWhistle"
    | "UiClick";

/** Mutable per-racer race state. RaceSim owns the motion fields, ItemSystem owns the item fields. */
export interface RacerState {
    index: number;
    label: string;
    // --- motion (RaceSim) ---
    dist: number; // total cm driven since the start line (starts negative on the grid)
    s: number; // wrapped arc position on the centreline [0, length)
    lap: number; // completed laps (0..laps)
    nextCheckpoint: number; // index into CHECKPOINT_FRACTIONS expected next
    progress: number; // rank key: completed laps + fraction of current lap (monotonic)
    lateral: number; // cm, + = right of travel direction, clamped to +/- laneMaxOffsetCm
    targetLateral: number;
    speed: number; // current cm/s
    topSpeedMul: number; // per-race form (1 +/- topSpeedVariation)
    cornerSkill: number; // per-race 0.8..1.2 (higher = less corner slowdown)
    formPhase: number; // noise phase (random per race)
    drifting: boolean;
    driftYaw: number; // radians, signed yaw offset currently applied (smoothed)
    rank: number; // 1..4
    finished: boolean;
    finishTime: number; // s, -1 if not finished
    finishEstimated: boolean;
    // --- items (ItemSystem) ---
    itemSpeedMul: number; // product of all active item speed effects (1 = none)
    boostT: number;
    shieldT: number;
    slowT: number;
    slowMul: number;
    spinT: number;
    giantT: number;
    frozenT: number;
    scaleMul: number; // target visual scale (giant = 2)
    pushVel: number; // lateral push velocity cm/s (giant bump), RaceSim integrates + decays it
    activeItem: string; // id of the most recent item effect still running, "" if none
    activeItemT: number;
}

export interface RacerPose {
    x: number; // diorama-local
    z: number;
    yaw: number; // radians, = atan2(tx, tz) + driftYaw (+ spin)
    tx: number; // unit centreline tangent
    tz: number;
}

export interface SimConfig {
    laps: number;
    baseSpeedCmS: number;
    topSpeedVariation: number;
    cornerSlowdown: number;
    driftCurvatureThreshold: number; // |turnRate| rad/cm above which a racer drifts
    driftYawDeg: number;
    formNoise: number;
    rubberBand: number;
    overtakeLateralSpeed: number; // cm/s lateral lane-change speed
    laneMaxOffsetCm: number;
    finishCutoffSec: number;
}

/** type: overtake(racer=overtaker,value=new position) | leadChange(racer=new leader) |
 *  lap(racer, value=lap number now being driven, 2..laps) | finalLap(racer=leader, once) |
 *  finish(racer, value=finish time s, estimated) | allFinished(racer=-1). */
export interface SimEvent {
    type: "overtake" | "leadChange" | "lap" | "finalLap" | "finish" | "allFinished";
    racer: number;
    value: number;
    estimated: boolean;
}

export interface ItemConfig {
    respawnSec: number;
    weights: number[]; // 6, order = ITEM_IDS
    pickupRadiusCm: number;
    boostMul: number;
    boostSec: number;
    barrierSec: number;
    lemonRadiusCm: number;
    lemonMul: number;
    lemonSec: number;
    trapLifeSec: number;
    trapSpinSec: number;
    giantScale: number;
    giantSec: number;
    giantSpeedMul: number;
    bumpPushCm: number;
    frozenMul: number;
    frozenSec: number;
}

export interface ItemBoxState {
    index: number;
    s: number; // arc position
    x: number; // diorama-local centre
    z: number;
    available: boolean;
    respawnT: number;
}

export interface TrapState {
    id: number;
    owner: number;
    s: number;
    lateral: number;
    x: number; // diorama-local
    z: number;
    life: number; // seconds left
    armT: number; // seconds until it can catch its owner
    active: boolean;
}

/** kind: use = item fired (target -1 if untargeted), trapHit = racer `target` ran over `racer`'s trap,
 *  bump = giant `racer` bumped `target`. blocked = target's barrier absorbed it. */
export interface ItemEvent {
    t: number;
    racer: number;
    item: string;
    target: number;
    blocked: boolean;
    kind: "use" | "trapHit" | "bump";
}

export interface CourseColors {
    road: vec4;
    grass: vec4;
    kerbRed: vec4;
    kerbWhite: vec4;
}

export interface VisualConfig {
    racerScale: number;
    racerLengthCm: number;
    sparkCount: number; // per racer max
    trailLength: number; // points
    confettiCount: number;
    ringGlow: number; // 0..1 brightness boost of the selection ring colour
    racerColors: vec4[]; // 4
}

// ---------------------------------------------------------------------------
// Time formatting: m:ss.s
export function formatTime(sec: number): string {
    if (sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const rest = sec - m * 60;
    let s = rest.toFixed(1);
    if (rest < 10) s = "0" + s;
    return m + ":" + s;
}

export function wrapAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
}

// ---------------------------------------------------------------------------
// TrackPath — arc-length parameterised closed centreline built from COURSE_POINTS.
export interface TrackSample {
    x: number;
    z: number;
    tx: number;
    tz: number;
}

export class TrackPath {
    readonly xs: number[] = [];
    readonly zs: number[] = [];
    readonly cum: number[] = []; // cum[i] = arc length at point i; cum[count] = length
    readonly count: number;
    readonly length: number;

    constructor(flat: number[] = COURSE_POINTS) {
        for (let i = 0; i + 1 < flat.length; i += 2) {
            this.xs.push(flat[i]);
            this.zs.push(flat[i + 1]);
        }
        this.count = this.xs.length;
        let acc = 0;
        this.cum.push(0);
        for (let i = 0; i < this.count; i++) {
            const j = (i + 1) % this.count;
            const dx = this.xs[j] - this.xs[i];
            const dz = this.zs[j] - this.zs[i];
            acc += Math.sqrt(dx * dx + dz * dz);
            this.cum.push(acc);
        }
        this.length = acc;
    }

    wrapS(s: number): number {
        const L = this.length;
        return ((s % L) + L) % L;
    }

    fractionToS(f: number): number {
        return this.wrapS(f * this.length);
    }

    /** Raw position on the polyline at arc length s. */
    position(s: number): { x: number; z: number } {
        s = this.wrapS(s);
        let lo = 0;
        let hi = this.count; // cum has count+1 entries
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (this.cum[mid] <= s) lo = mid;
            else hi = mid;
        }
        const i = lo;
        const j = (i + 1) % this.count;
        const segLen = this.cum[i + 1] - this.cum[i];
        const t = segLen > 1e-6 ? (s - this.cum[i]) / segLen : 0;
        return {
            x: this.xs[i] + (this.xs[j] - this.xs[i]) * t,
            z: this.zs[i] + (this.zs[j] - this.zs[i]) * t,
        };
    }

    /** Position + smoothed unit tangent (driving direction) at s. */
    sample(s: number): TrackSample {
        const p = this.position(s);
        const a = this.position(s - 0.2);
        const b = this.position(s + 0.2);
        let tx = b.x - a.x;
        let tz = b.z - a.z;
        const len = Math.sqrt(tx * tx + tz * tz);
        if (len > 1e-6) {
            tx /= len;
            tz /= len;
        } else {
            tx = 0;
            tz = 1;
        }
        return { x: p.x, z: p.z, tx: tx, tz: tz };
    }

    /** Heading yaw (radians) so local +Z (nose) points along the tangent: atan2(tx, tz). */
    yawAt(s: number): number {
        const t = this.sample(s);
        return Math.atan2(t.tx, t.tz);
    }

    /** Signed turn rate d(yaw)/ds in rad/cm. |value| = curvature. */
    turnRate(s: number): number {
        const h = 0.4;
        return wrapAngle(this.yawAt(s + h) - this.yawAt(s - h)) / (2 * h);
    }

    /** Point offset laterally (+ = right of travel: right = (-tz, tx)). */
    pointAt(s: number, lateral: number): { x: number; z: number } {
        const t = this.sample(s);
        return { x: t.x - t.tz * lateral, z: t.z + t.tx * lateral };
    }

    /** Nearest centreline arc position to a diorama-local point (brute force over vertices). */
    nearest(x: number, z: number): { s: number; dist: number } {
        let best = 1e9;
        let bestI = 0;
        for (let i = 0; i < this.count; i++) {
            const dx = this.xs[i] - x;
            const dz = this.zs[i] - z;
            const d = dx * dx + dz * dz;
            if (d < best) {
                best = d;
                bestI = i;
            }
        }
        return { s: this.cum[bestI], dist: Math.sqrt(best) };
    }
}

// ---------------------------------------------------------------------------
// MeshKit — vertex-coloured triangle mesh accumulator (layout: position3, normal3, color4).
// Winding is derived from the supplied normal, so callers never think about index order.
export class MeshKit {
    private verts: number[] = [];
    private idx: number[] = [];
    private n = 0;
    /** > 0: also emit texture0 UVs, planar-projected from position (cm * uvScale) for tiled PBR materials. */
    private uvScale = 0;

    constructor(uvScale: number = 0) {
        this.uvScale = uvScale;
    }

    static createBuilder(withUV: boolean = false): MeshBuilder {
        const attrs: any[] = [
            { name: "position", components: 3 },
            { name: "normal", components: 3, normalized: true },
            { name: "color", components: 4 },
        ];
        if (withUV) attrs.push({ name: "texture0", components: 2 });
        const b = new MeshBuilder(attrs);
        b.topology = MeshTopology.Triangles;
        b.indexType = MeshIndexType.UInt16;
        return b;
    }

    clear(): void {
        this.verts = [];
        this.idx = [];
        this.n = 0;
    }

    vertexCount(): number {
        return this.n;
    }

    addVertex(px: number, py: number, pz: number, nx: number, ny: number, nz: number, c: vec4): number {
        this.verts.push(px, py, pz, nx, ny, nz, c.r, c.g, c.b, c.a);
        if (this.uvScale > 0) {
            const k = this.uvScale;
            const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
            if (ay >= ax && ay >= az) this.verts.push(px * k, pz * k);
            else if (ax >= az) this.verts.push(pz * k, py * k);
            else this.verts.push(px * k, py * k);
        }
        return this.n++;
    }

    /** Quad p0..p3 (each [x,y,z], in order around the edge) facing normal n. */
    addQuad(p0: number[], p1: number[], p2: number[], p3: number[], n: number[], c: vec4): void {
        const a = this.addVertex(p0[0], p0[1], p0[2], n[0], n[1], n[2], c);
        const b = this.addVertex(p1[0], p1[1], p1[2], n[0], n[1], n[2], c);
        const d = this.addVertex(p2[0], p2[1], p2[2], n[0], n[1], n[2], c);
        const e = this.addVertex(p3[0], p3[1], p3[2], n[0], n[1], n[2], c);
        const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
        const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
        const cx = uy * vz - uz * vy;
        const cy = uz * vx - ux * vz;
        const cz = ux * vy - uy * vx;
        if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) {
            this.idx.push(a, b, d, a, d, e);
        } else {
            this.idx.push(a, d, b, a, e, d);
        }
    }

    /** Single triangle facing normal n. */
    addTri(p0: number[], p1: number[], p2: number[], n: number[], c: vec4): void {
        const a = this.addVertex(p0[0], p0[1], p0[2], n[0], n[1], n[2], c);
        const b = this.addVertex(p1[0], p1[1], p1[2], n[0], n[1], n[2], c);
        const d = this.addVertex(p2[0], p2[1], p2[2], n[0], n[1], n[2], c);
        const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
        const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
        const cx = uy * vz - uz * vy;
        const cy = uz * vx - ux * vz;
        const cz = ux * vy - uy * vx;
        if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) this.idx.push(a, b, d);
        else this.idx.push(a, d, b);
    }

    /** Axis-aligned box centred at (cx,cy,cz) with full sizes (sx,sy,sz). */
    addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, c: vec4): void {
        const x0 = cx - sx / 2, x1 = cx + sx / 2;
        const y0 = cy - sy / 2, y1 = cy + sy / 2;
        const z0 = cz - sz / 2, z1 = cz + sz / 2;
        this.addQuad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], c);
        this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c);
        this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c);
        this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], c);
        this.addQuad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], c);
        this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c);
    }

    /** Flat +Y-facing disk. */
    addDisk(cx: number, cy: number, cz: number, r: number, segments: number, c: vec4): void {
        for (let i = 0; i < segments; i++) {
            const a0 = (i / segments) * Math.PI * 2;
            const a1 = ((i + 1) / segments) * Math.PI * 2;
            this.addTri(
                [cx, cy, cz],
                [cx + Math.cos(a0) * r, cy, cz + Math.sin(a0) * r],
                [cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r],
                [0, 1, 0],
                c
            );
        }
    }

    /** Flat +Y-facing annulus. */
    addRing(cx: number, cy: number, cz: number, rIn: number, rOut: number, segments: number, c: vec4): void {
        for (let i = 0; i < segments; i++) {
            const a0 = (i / segments) * Math.PI * 2;
            const a1 = ((i + 1) / segments) * Math.PI * 2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            this.addQuad(
                [cx + c0 * rIn, cy, cz + s0 * rIn],
                [cx + c0 * rOut, cy, cz + s0 * rOut],
                [cx + c1 * rOut, cy, cz + s1 * rOut],
                [cx + c1 * rIn, cy, cz + s1 * rIn],
                [0, 1, 0],
                c
            );
        }
    }

    /** Vertical cylinder from y=cy to y=cy+h, optional top cap. */
    addCylinder(cx: number, cy: number, cz: number, r: number, h: number, segments: number, c: vec4, capTop: boolean = true): void {
        for (let i = 0; i < segments; i++) {
            const a0 = (i / segments) * Math.PI * 2;
            const a1 = ((i + 1) / segments) * Math.PI * 2;
            const am = (a0 + a1) / 2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            this.addQuad(
                [cx + c0 * r, cy, cz + s0 * r],
                [cx + c1 * r, cy, cz + s1 * r],
                [cx + c1 * r, cy + h, cz + s1 * r],
                [cx + c0 * r, cy + h, cz + s0 * r],
                [Math.cos(am), 0, Math.sin(am)],
                c
            );
        }
        if (capTop) this.addDisk(cx, cy + h, cz, r, segments, c);
    }

    /** UV sphere (flat-shaded quads with radial normals). */
    addSphere(cx: number, cy: number, cz: number, r: number, lat: number, lon: number, c: vec4): void {
        for (let i = 0; i < lat; i++) {
            const t0 = (i / lat) * Math.PI - Math.PI / 2;
            const t1 = ((i + 1) / lat) * Math.PI - Math.PI / 2;
            for (let j = 0; j < lon; j++) {
                const p0 = (j / lon) * Math.PI * 2;
                const p1 = ((j + 1) / lon) * Math.PI * 2;
                const pt = (t: number, p: number): number[] => [
                    cx + r * Math.cos(t) * Math.cos(p),
                    cy + r * Math.sin(t),
                    cz + r * Math.cos(t) * Math.sin(p),
                ];
                const tm = (t0 + t1) / 2;
                const pm = (p0 + p1) / 2;
                const nrm = [Math.cos(tm) * Math.cos(pm), Math.sin(tm), Math.cos(tm) * Math.sin(pm)];
                this.addQuad(pt(t0, p0), pt(t0, p1), pt(t1, p1), pt(t1, p0), nrm, c);
            }
        }
    }

    /** Strip between two polylines (flat arrays x,y,z,...), facing +Y. closed = join last to first. */
    addRibbon(left: number[], right: number[], c: vec4, closed: boolean): void {
        const count = Math.min(left.length, right.length) / 3;
        const segs = closed ? count : count - 1;
        for (let i = 0; i < segs; i++) {
            const j = (i + 1) % count;
            this.addQuad(
                [left[i * 3], left[i * 3 + 1], left[i * 3 + 2]],
                [right[i * 3], right[i * 3 + 1], right[i * 3 + 2]],
                [right[j * 3], right[j * 3 + 1], right[j * 3 + 2]],
                [left[j * 3], left[j * 3 + 1], left[j * 3 + 2]],
                [0, 1, 0],
                c
            );
        }
    }

    /** Write accumulated data into an existing builder (dynamic meshes). Clears the builder first. */
    writeTo(b: MeshBuilder): void {
        const vc = b.getVerticesCount();
        if (vc > 0) b.eraseVertices(0, vc);
        const ic = b.getIndicesCount();
        if (ic > 0) b.eraseIndices(0, ic);
        if (this.n > 0) {
            b.appendVerticesInterleaved(this.verts);
            b.appendIndices(this.idx);
        }
        b.updateMesh();
    }

    /** Build a static RenderMesh from the accumulated data. */
    build(): RenderMesh {
        const b = MeshKit.createBuilder(this.uvScale > 0);
        b.appendVerticesInterleaved(this.verts);
        b.appendIndices(this.idx);
        b.updateMesh();
        return b.getMesh();
    }
}

/** Create a child SceneObject with a RenderMeshVisual. */
export function createMeshObject(parent: SceneObject, name: string, mesh: RenderMesh, material: Material): SceneObject {
    const so = global.scene.createSceneObject(name);
    if (parent) so.setParent(parent);
    const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = mesh;
    if (material) rmv.mainMaterial = material;
    return so;
}

/** Additive (light-only) clone of a material — glows on Specs' additive display; dark = transparent. */
export function makeAdditive(material: Material): Material {
    const m = material.clone();
    m.mainPass.blendMode = BlendMode.Add;
    m.mainPass.depthWrite = false;
    m.mainPass.twoSided = true;
    return m;
}

// ---------------------------------------------------------------------------
// Scene helpers
export function findChildByName(parent: SceneObject, name: string): SceneObject | null {
    if (!parent) return null;
    for (let i = 0; i < parent.getChildrenCount(); i++) {
        const c = parent.getChild(i);
        if (c.name === name) return c;
    }
    return null;
}

export function findRootByName(name: string): SceneObject | null {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
        const o = global.scene.getRootObject(i);
        if (o.name === name) return o;
    }
    return null;
}

/** Adopt an authored child by name, or create it (local identity) if missing. */
export function findOrCreateChild(parent: SceneObject, name: string): SceneObject {
    const found = findChildByName(parent, name);
    if (found) return found;
    const so = global.scene.createSceneObject(name);
    so.setParent(parent);
    return so;
}

/** First SceneObject in the scene that carries a Camera component (depth-first). */
export function findCameraObject(): SceneObject | null {
    const visit = (o: SceneObject): SceneObject | null => {
        if (o.getComponent("Component.Camera")) return o;
        for (let i = 0; i < o.getChildrenCount(); i++) {
            const r = visit(o.getChild(i));
            if (r) return r;
        }
        return null;
    };
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
        const r = visit(global.scene.getRootObject(i));
        if (r) return r;
    }
    return null;
}
