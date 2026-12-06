/**
 * EbifryGPCourseBuilder.ts — code geometry for the EBIFRY GRAND PRIX diorama.
 *
 * Owns: virtual table mesh, diorama base (grass top, lawn, pond + rim), road ribbon,
 *       kerbs, start/finish checks, corner barriers, and nudging authored props off the road.
 * Plain module (no @component, no @input). Called once by Main from onAwake.
 * Must not: create UI, instantiate prop GLBs, touch ScriptComponents.
 */
import {
    TrackPath,
    MeshKit,
    CourseColors,
    createMeshObject,
    findChildByName,
    findOrCreateChild,
    hexToVec4,
    TABLE,
    BASE,
    GRASS_TOP_Y,
    ROAD_Y,
    KERB_Y,
    KERB_WIDTH,
    BARRIER_HEIGHT,
    LAWN,
    POND,
    PROP_WRAPPERS,
    SCENE,
    log,
} from "./EbifryGPSceneContracts";
import { TRACK_WIDTH_CM } from "./Data/CourseData";

// Photoreal surface materials (glTF PBR, CC0 ambientCG textures, 512 px). Planar UVs come from MeshKit(uvScale).
const ROAD_MAT = requireAsset("../Materials/M_Asphalt.mat") as Material;
const GRASS_MAT = requireAsset("../Materials/M_Grass.mat") as Material;
const STONE_MAT = requireAsset("../Materials/M_Stone.mat") as Material;
const PAVING_MAT = requireAsset("../Materials/M_Paving.mat") as Material;
const ROAD_UV = 1 / 3.0; // one asphalt tile per 3 cm of road
const GRASS_UV = 1 / 4.0;
const STONE_UV = 1 / 2.5;
const PAVING_UV = 1 / 1.6;

export interface CourseBuildOptions {
    dioramaRoot: SceneObject; // DioramaRoot, world (0,-15,-50); geometry in its LOCAL cm frame (grass top y=1.5)
    tableRoot: SceneObject; // "VirtualTable" world root (pose unknown — TableMesh world pose is forced)
    trackRoot: SceneObject; // DioramaRoot/Track (local identity)
    propsRoot: SceneObject; // DioramaRoot/Props (local identity) — authored wrappers <Name> with child <Name>Mesh
    material: Material; // vertex-colour material (shared by every mesh built here)
    path: TrackPath;
    colors: CourseColors; // road, grass, kerbRed, kerbWhite
}

export interface CourseBuildResult {
    tableObject: SceneObject;
    baseObject: SceneObject;
    roadObject: SceneObject;
    nudged: string[];
}

const MAX_VERTS = 60000;
const ROAD_STEP = 0.25;
const KERB_BLOCK = 0.6;
const BARRIER_STEP = 0.5;
const BARRIER_THICK = 0.2;
const CORNER_TURN = 0.3;
const BARRIER_BLUE = new vec4(0.12, 0.33, 0.78, 1); // blue/white race barriers (kerbs stay red/white)

/** Box with a distinct top colour (top face) and side colour (4 sides + bottom). */
function addTwoToneBox(
    kit: MeshKit,
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    top: vec4, side: vec4
): void {
    const x0 = cx - sx / 2, x1 = cx + sx / 2;
    const y0 = cy - sy / 2, y1 = cy + sy / 2;
    const z0 = cz - sz / 2, z1 = cz + sz / 2;
    kit.addQuad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], top);
    kit.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], side);
    kit.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], side);
    kit.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], side);
    kit.addQuad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], side);
    kit.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], side);
}

function buildMesh(parent: SceneObject, name: string, kit: MeshKit, material: Material): SceneObject {
    if (kit.vertexCount() >= MAX_VERTS) {
        log("warn mesh " + name + " has " + kit.vertexCount() + " verts (UInt16 limit)");
    }
    return createMeshObject(parent, name, kit.build(), material);
}

// ---------------------------------------------------------------------------
// 1. Table (world-pose forced; geometry relative to tabletop top centre)
function buildTable(tableRoot: SceneObject, material: Material): SceneObject {
    const kit = new MeshKit();
    const topCol = hexToVec4("#4a3424");
    const edgeCol = hexToVec4("#3a281b");
    const legCol = hexToVec4("#33231a");
    const t = TABLE.thick;
    addTwoToneBox(kit, 0, -t / 2, 0, TABLE.width, t, TABLE.depth, topCol, edgeCol);

    const legBottom = TABLE.legBottomY - TABLE.topY; // -72
    const legTop = -t;
    const legH = legTop - legBottom;
    const ls = TABLE.legSize;
    const inset = 3;
    const lx = TABLE.width / 2 - inset - ls / 2;
    const lz = TABLE.depth / 2 - inset - ls / 2;
    const legY = (legTop + legBottom) / 2;
    const signs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let i = 0; i < signs.length; i++) {
        kit.addBox(signs[i][0] * lx, legY, signs[i][1] * lz, ls, legH, ls, legCol);
    }

    const so = buildMesh(tableRoot, "TableMesh", kit, material);
    const tr = so.getTransform();
    tr.setWorldPosition(new vec3(TABLE.centerX, TABLE.topY, TABLE.centerZ));
    tr.setWorldRotation(quat.quatIdentity());
    tr.setWorldScale(vec3.one());
    return so;
}

// ---------------------------------------------------------------------------
// 2. Base (diorama-local)
function buildBase(dioramaRoot: SceneObject, material: Material, colors: CourseColors): SceneObject {
    const baseObj = findOrCreateChild(dioramaRoot, SCENE.base);
    const white = new vec4(1, 1, 1, 1);
    const h = BASE.height;
    const x0 = -BASE.width / 2, x1 = BASE.width / 2, z0 = -BASE.depth / 2, z1 = BASE.depth / 2;

    // Lawn top (textured grass)
    const grass = new MeshKit(GRASS_UV);
    grass.addQuad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], white);
    buildMesh(baseObj, "BaseGrass", grass, GRASS_MAT);

    // Stone plinth sides + bottom (textured stone)
    const plinth = new MeshKit(STONE_UV);
    plinth.addQuad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, -1, 0], white);
    plinth.addQuad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], white);
    plinth.addQuad([x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0], [0, 0, -1], white);
    plinth.addQuad([x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0], [1, 0, 0], white);
    plinth.addQuad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], white);
    buildMesh(baseObj, "BasePlinth", plinth, STONE_MAT);

    // Paved plaza around the fountain lawn + stone pond rim (textured paving)
    const pave = new MeshKit(PAVING_UV);
    pave.addDisk(LAWN.x, GRASS_TOP_Y + 0.012, LAWN.z, LAWN.r, 40, white);
    pave.addRing(POND.x, GRASS_TOP_Y + 0.03, POND.z, POND.r, POND.r + 0.22, 48, white);
    buildMesh(baseObj, "BasePaving", pave, PAVING_MAT);

    // Water: deep teal centre, lighter shallows ring (vertex colour; glossy look comes from colour depth)
    const water = new MeshKit();
    const wy = GRASS_TOP_Y + 0.025;
    water.addDisk(POND.x, wy, POND.z, POND.r * 0.7, 48, hexToVec4("#1f5a6e"));
    water.addRing(POND.x, wy, POND.z, POND.r * 0.7, POND.r, 48, hexToVec4("#3f8a96"));
    buildMesh(baseObj, "BaseWater", water, material);
    void colors;
    return baseObj;
}

// ---------------------------------------------------------------------------
// 3. Road, kerbs, start/finish, barriers (under trackRoot)
function pushXYZ(arr: number[], p: { x: number; z: number }, y: number): void {
    arr.push(p.x, y, p.z);
}

function buildRoad(opts: CourseBuildOptions): SceneObject {
    const path = opts.path;
    const L = path.length;
    const W = TRACK_WIDTH_CM;
    const kit = new MeshKit(ROAD_UV);

    const n = Math.max(8, Math.round(L / ROAD_STEP));
    const step = L / n;
    const left: number[] = [];
    const right: number[] = [];
    for (let i = 0; i < n; i++) {
        const s = i * step;
        pushXYZ(left, path.pointAt(s, -W / 2), ROAD_Y);
        pushXYZ(right, path.pointAt(s, W / 2), ROAD_Y);
    }
    kit.addRibbon(left, right, new vec4(1, 1, 1, 1), true);
    const road = buildMesh(opts.trackRoot, "Road", kit, ROAD_MAT);

    // Painted markings (vertex colour, lifted above the asphalt to avoid z-fighting)
    const marks = new MeshKit();
    const lineW = 0.07;
    const lineIn = W / 2 - 0.12;
    const my = ROAD_Y + 0.012;
    const paint = hexToVec4("#f2f2ee");
    for (let side = -1; side <= 1; side += 2) {
        const la: number[] = [];
        const lb: number[] = [];
        for (let i = 0; i < n; i++) {
            const s0 = i * step;
            pushXYZ(la, path.pointAt(s0, side * lineIn), my);
            pushXYZ(lb, path.pointAt(s0, side * (lineIn - lineW)), my);
        }
        if (side < 0) marks.addRibbon(la, lb, paint, true);
        else marks.addRibbon(lb, la, paint, true);
    }

    // Start/finish checks at s=0: white + light grey (no black on an additive display).
    const t = path.sample(0);
    const rx = -t.tz, rz = t.tx;
    const y = ROAD_Y + 0.016;
    const lineLen = 0.4;
    const rows = 2;
    const cols = 8;
    const white = hexToVec4("#ffffff");
    const grey = hexToVec4("#c8c8c8");
    for (let r = 0; r < rows; r++) {
        const a0 = -lineLen / 2 + (r * lineLen) / rows;
        const a1 = a0 + lineLen / rows;
        for (let c = 0; c < cols; c++) {
            const l0 = -W / 2 + (c * W) / cols;
            const l1 = l0 + W / cols;
            const pt = (a: number, l: number): number[] => [t.x + t.tx * a + rx * l, y, t.z + t.tz * a + rz * l];
            marks.addQuad(pt(a0, l0), pt(a0, l1), pt(a1, l1), pt(a1, l0), [0, 1, 0], (r + c) % 2 === 0 ? white : grey);
        }
    }
    buildMesh(opts.trackRoot, "RoadMarkings", marks, opts.material);
    return road;
}

function buildKerbs(opts: CourseBuildOptions): void {
    const path = opts.path;
    const L = path.length;
    const W = TRACK_WIDTH_CM;
    const kit = new MeshKit();
    // Two segments per colour block; keep the block count even so the closed loop alternates cleanly.
    let blocks = Math.max(2, Math.round(L / KERB_BLOCK));
    if (blocks % 2 === 1) blocks += 1;
    const n = blocks * 2;
    const step = L / n;
    const sides = [-1, 1];
    for (let k = 0; k < sides.length; k++) {
        const sd = sides[k];
        const inner = (sd * W) / 2;
        const outer = sd * (W / 2 + KERB_WIDTH);
        for (let i = 0; i < n; i++) {
            const s0 = i * step;
            const s1 = (i + 1) * step;
            const a = path.pointAt(s0, inner), b = path.pointAt(s0, outer);
            const c = path.pointAt(s1, outer), d = path.pointAt(s1, inner);
            const col = Math.floor(i / 2) % 2 === 0 ? opts.colors.kerbRed : opts.colors.kerbWhite;
            kit.addQuad([a.x, KERB_Y, a.z], [b.x, KERB_Y, b.z], [c.x, KERB_Y, c.z], [d.x, KERB_Y, d.z], [0, 1, 0], col);
        }
    }
    buildMesh(opts.trackRoot, "Kerbs", kit, opts.material);
}

/** +1 or -1: the lateral side on the outside of the corner at s (farther from the chord midpoint). */
function outsideSide(path: TrackPath, s: number): number {
    const p0 = path.pointAt(s - 1.5, 0);
    const p1 = path.pointAt(s + 1.5, 0);
    const mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
    const r = path.pointAt(s, 1), l = path.pointAt(s, -1);
    const dr = (r.x - mx) * (r.x - mx) + (r.z - mz) * (r.z - mz);
    const dl = (l.x - mx) * (l.x - mx) + (l.z - mz) * (l.z - mz);
    return dr >= dl ? 1 : -1;
}

/** Thin oriented wall: inner line a0->a1, outer line b0->b1, from y0 to y1. */
function addWall(
    kit: MeshKit,
    a0: { x: number; z: number }, a1: { x: number; z: number },
    b0: { x: number; z: number }, b1: { x: number; z: number },
    y0: number, y1: number, c: vec4
): void {
    let ox = b0.x - a0.x, oz = b0.z - a0.z;
    let ol = Math.sqrt(ox * ox + oz * oz);
    if (ol < 1e-6) { ox = 1; oz = 0; ol = 1; }
    ox /= ol; oz /= ol;
    let tx = a1.x - a0.x, tz = a1.z - a0.z;
    let tl = Math.sqrt(tx * tx + tz * tz);
    if (tl < 1e-6) { tx = -oz; tz = ox; tl = 1; }
    tx /= tl; tz /= tl;
    const P = (p: { x: number; z: number }, y: number): number[] => [p.x, y, p.z];
    kit.addQuad(P(a0, y1), P(b0, y1), P(b1, y1), P(a1, y1), [0, 1, 0], c); // top
    kit.addQuad(P(b0, y0), P(b1, y0), P(b1, y1), P(b0, y1), [ox, 0, oz], c); // outer
    kit.addQuad(P(a0, y0), P(a1, y0), P(a1, y1), P(a0, y1), [-ox, 0, -oz], c); // inner
    kit.addQuad(P(a1, y0), P(b1, y0), P(b1, y1), P(a1, y1), [tx, 0, tz], c); // end
    kit.addQuad(P(a0, y0), P(b0, y0), P(b0, y1), P(a0, y1), [-tx, 0, -tz], c); // start
}

function buildBarriers(opts: CourseBuildOptions): void {
    const path = opts.path;
    const L = path.length;
    const W = TRACK_WIDTH_CM;
    const kit = new MeshKit();
    const lat = W / 2 + KERB_WIDTH + 0.15;
    const y0 = GRASS_TOP_Y;
    const y1 = GRASS_TOP_Y + BARRIER_HEIGHT;
    let k = 0;
    for (let s = 0; s < L; s += BARRIER_STEP) {
        const sm = s + BARRIER_STEP / 2;
        if (Math.abs(path.turnRate(sm)) <= CORNER_TURN) continue;
        const sd = outsideSide(path, sm);
        const se = Math.min(s + BARRIER_STEP, L);
        const inner = sd * (lat - BARRIER_THICK / 2);
        const outer = sd * (lat + BARRIER_THICK / 2);
        const col = k % 2 === 0 ? BARRIER_BLUE : opts.colors.kerbWhite;
        addWall(kit, path.pointAt(s, inner), path.pointAt(se, inner), path.pointAt(s, outer), path.pointAt(se, outer), y0, y1, col);
        k++;
        if (kit.vertexCount() > MAX_VERTS - 40) break;
    }
    if (kit.vertexCount() > 0) buildMesh(opts.trackRoot, "Barriers", kit, opts.material);
    else findOrCreateChild(opts.trackRoot, "Barriers");
}

// ---------------------------------------------------------------------------
// 4. Prop adoption (no rotate/scale; only nudge position off the road)
function adoptProps(propsRoot: SceneObject, path: TrackPath): string[] {
    const nudged: string[] = [];
    for (let i = 0; i < PROP_WRAPPERS.length; i++) {
        const def = PROP_WRAPPERS[i];
        const wrapper = findChildByName(propsRoot, def.name);
        if (!wrapper) {
            log("warn prop missing " + def.name);
            continue;
        }
        if (!def.nudge || def.r <= 0) continue;
        const tr = wrapper.getTransform();
        const pos = tr.getLocalPosition();
        const clear = TRACK_WIDTH_CM / 2 + def.r + 0.1;
        let x = pos.x;
        let z = pos.z;
        let moved = false;
        for (let it = 0; it < 6; it++) {
            const nr = path.nearest(x, z);
            if (nr.dist >= clear - 1e-4) break;
            const np = path.position(nr.s);
            let dx = x - np.x;
            let dz = z - np.z;
            let dl = Math.sqrt(dx * dx + dz * dz);
            if (dl < 1e-5) {
                const smp = path.sample(nr.s);
                dx = -smp.tz;
                dz = smp.tx;
                dl = 1;
            }
            x = np.x + (dx / dl) * clear;
            z = np.z + (dz / dl) * clear;
            moved = true;
        }
        if (moved) {
            tr.setLocalPosition(new vec3(x, pos.y, z));
            nudged.push(def.name);
        }
    }
    return nudged;
}

/** Stone-paved plazas under the two landmark pavilions (after props are nudged off the road). */
function buildPlazas(opts: CourseBuildOptions): void {
    const pave = new MeshKit(PAVING_UV);
    const white = new vec4(1, 1, 1, 1);
    const list = [{ name: "FountainTower", r: 2.0 }, { name: "SogakudoBandstand", r: 1.75 }];
    for (let i = 0; i < list.length; i++) {
        const w = findChildByName(opts.propsRoot, list[i].name);
        if (!w) continue;
        const p = w.getTransform().getLocalPosition();
        pave.addDisk(p.x, GRASS_TOP_Y + 0.014, p.z, list[i].r, 48, white);
    }
    if (pave.vertexCount() > 0) buildMesh(findOrCreateChild(opts.dioramaRoot, SCENE.base), "Plazas", pave, PAVING_MAT);
}

// ---------------------------------------------------------------------------
export function buildCourse(opts: CourseBuildOptions): CourseBuildResult {
    const tableObject = buildTable(opts.tableRoot, opts.material);
    const baseObject = buildBase(opts.dioramaRoot, opts.material, opts.colors);
    const roadObject = buildRoad(opts);
    buildKerbs(opts);
    buildBarriers(opts);
    const nudged = adoptProps(opts.propsRoot, opts.path);
    buildPlazas(opts);
    log("course built: road " + opts.path.length.toFixed(1) + " cm, nudged " + nudged.length);
    return { tableObject: tableObject, baseObject: baseObject, roadObject: roadObject, nudged: nudged };
}

// ---------------------------------------------------------------------------
// 5. Stone podium (replaces the toy Podium.glb). Podium-local frame; step tops match PODIUM_SPOTS:
//    centre (1st) 2.0 cm, +X (2nd) 1.5 cm, -X (3rd) 1.1 cm; each block 3 cm wide, 3.2 cm deep.
export function buildPodiumSteps(podiumRoot: SceneObject, vertexMaterial: Material): SceneObject {
    const stone = new MeshKit(STONE_UV);
    const white = new vec4(1, 1, 1, 1);
    const steps = [
        { x: 0, h: 2.0 },
        { x: 3, h: 1.5 },
        { x: -3, h: 1.1 },
    ];
    const W = 2.96, D = 3.2;
    for (let i = 0; i < steps.length; i++) {
        stone.addBox(steps[i].x, steps[i].h / 2 - 0.08, 0, W, steps[i].h - 0.16, D, white);
    }
    const root = findOrCreateChild(podiumRoot, "PodiumSteps");
    buildMesh(root, "PodiumStone", stone, STONE_MAT);

    // Polished metal caps + front plaques (gold / silver / bronze), vertex colour
    const trim = new MeshKit();
    const metals = [hexToVec4("#d4a62a"), hexToVec4("#c9ccd2"), hexToVec4("#b0703a")];
    for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        trim.addBox(s.x, s.h - 0.08, 0, W + 0.04, 0.16, D + 0.04, metals[i]);
        trim.addBox(s.x, s.h * 0.5, D / 2 + 0.01, 1.1, 0.5, 0.04, metals[i]);
    }
    buildMesh(root, "PodiumTrim", trim, vertexMaterial);
    return root;
}
