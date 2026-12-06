"""
optimize_glb.py — turn a Meshy source GLB into a game-ready GLB for Lens Studio.

Run headless:
  blender -b --factory-startup -P tools/blender/optimize_glb.py -- \
      --in src.glb --out game.glb --tris 3500 --tex 1024 \
      [--mode ebifry|upright] [--length 1.19] [--height 1.0] [--base-y 0.0]

Steps: import -> join meshes -> merge doubles -> planar+collapse decimate to --tris ->
orient/normalise -> downscale every texture to --tex -> export GLB (JPEG textures).

--mode ebifry : longest horizontal axis becomes the length; the end whose texture is redder
                (the shrimp tail) is put at glTF -Z, so the round panko nose faces glTF +Z
                (the racer's forward direction in EbifryGPRacerVisuals). Scaled to --length.
--mode upright: scaled so the height equals --height, centred on x/z, base at --base-y.
Coordinates printed and given here are glTF (Y up).
"""
import bpy, bmesh, sys, os, argparse, math
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:]
ap = argparse.ArgumentParser()
ap.add_argument("--in", dest="src", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--tris", type=int, default=3000)
ap.add_argument("--tex", type=int, default=1024)
ap.add_argument("--mode", default="upright")
ap.add_argument("--length", type=float, default=1.0)
ap.add_argument("--height", type=float, default=1.0)
ap.add_argument("--width", type=float, default=0.0, help="upright: fit the larger horizontal extent instead of the height")
ap.add_argument("--base-y", type=float, default=0.0)
ap.add_argument("--quality", type=int, default=88)
ap.add_argument("--no-merge", action="store_true")
ap.add_argument("--drop-normal", action="store_true", help="remove the normal map (smooth metal after heavy decimation)")
ap.add_argument("--planar", type=float, default=0.0, help="degrees; >0 runs a planar dissolve pass first")
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a.src)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
def tri_count():
    n = 0
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n
src_tris = tri_count()

# apply transforms + join
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(meshes) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
for o in list(bpy.data.objects):
    if o != obj:
        bpy.data.objects.remove(o, do_unlink=True)

# merge doubles (keeps UV seams: only merges coincident verts)
if not a.no_merge:
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(obj.data); bm.free()
if a.planar > 0:
    m = obj.modifiers.new("planar", "DECIMATE")
    m.decimate_type = "DISSOLVE"; m.angle_limit = math.radians(a.planar)
    m.delimit = {"UV"}
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode="OBJECT")

# decimate
cur = tri_count()
if cur > a.tris:
    m = obj.modifiers.new("dec", "DECIMATE")
    m.decimate_type = "COLLAPSE"
    m.ratio = max(0.001, a.tris / cur)
    m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=m.name)
obj.modifiers.clear()
bpy.ops.object.shade_smooth() if a.mode == "ebifry" else None

# --- orient / normalise (Blender Z-up; glTF (x,y,z) = Blender (x, z, -y)) ---
me = obj.data
co = np.array([v.co[:] for v in me.vertices])

def sample_red(vert_mask):
    """mean (r - g) of base colour at the given verts (via their loops' UVs)."""
    mat = obj.active_material
    img = None
    if mat and mat.use_nodes:
        for n in mat.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                l = n.inputs["Base Color"].links
                if l and l[0].from_node.type == "TEX_IMAGE":
                    img = l[0].from_node.image
    if img is None or not me.uv_layers:
        return 0.0
    w, h = img.size
    px = np.array(img.pixels[:]).reshape(h, w, 4)
    uv = me.uv_layers.active.data
    vals = []
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            if vert_mask[vi]:
                u, v = uv[li].uv
                x = int((u % 1.0) * (w - 1)); y = int((v % 1.0) * (h - 1))
                r, g, b, _ = px[y, x]
                vals.append(r - g)
    return float(np.mean(vals)) if vals else 0.0

if a.mode == "ebifry":
    ext = co.max(0) - co.min(0)
    axis = 0 if ext[0] >= ext[1] else 1          # longest horizontal axis (Blender X or Y)
    lo, hi = co[:, axis].min(), co[:, axis].max()
    span = hi - lo
    red_lo = sample_red(co[:, axis] < lo + 0.15 * span)
    red_hi = sample_red(co[:, axis] > hi - 0.15 * span)
    tail_positive = red_hi > red_lo
    print("EBIFRY axis", "XY"[axis], "red lo/hi", round(red_lo, 3), round(red_hi, 3))
    # rotate so the length lies on Blender Y with the tail at +Y (glTF -Z) and nose at -Y (glTF +Z)
    if axis == 0:
        rot = Matrix.Rotation(math.radians(90 if tail_positive else -90), 4, "Z")  # +X -> +Y
    else:
        rot = Matrix.Identity(4) if tail_positive else Matrix.Rotation(math.pi, 4, "Z")
    me.transform(rot)
    co = np.array([v.co[:] for v in me.vertices])
    # level the body: principal axis of the (Y,Z) cloud -> horizontal (the source picture was diagonal)
    yz = co[:, 1:3] - co[:, 1:3].mean(0)
    evals, evecs = np.linalg.eigh(np.cov(yz.T))
    d = evecs[:, np.argmax(evals)]
    if d[0] < 0:
        d = -d
    tilt = math.atan2(d[1], d[0])          # rise of +Y (tail) end
    print("EBIFRY tilt deg", round(math.degrees(tilt), 1))
    me.transform(Matrix.Rotation(-tilt, 4, "X"))
    co = np.array([v.co[:] for v in me.vertices])
    s = a.length / (co[:, 1].max() - co[:, 1].min())
elif a.width > 0:
    s = a.width / max(co[:, 0].max() - co[:, 0].min(), co[:, 1].max() - co[:, 1].min())
else:
    s = a.height / (co[:, 2].max() - co[:, 2].min())
me.transform(Matrix.Scale(s, 4))
co = np.array([v.co[:] for v in me.vertices])
cx = (co[:, 0].max() + co[:, 0].min()) / 2
cy = (co[:, 1].max() + co[:, 1].min()) / 2
me.transform(Matrix.Translation(Vector((-cx, -cy, a.base_y - co[:, 2].min()))))
me.update()

# textures
if a.drop_normal:
    for mat in bpy.data.materials:
        if mat.use_nodes:
            for n in list(mat.node_tree.nodes):
                if n.type == "NORMAL_MAP":
                    mat.node_tree.nodes.remove(n)
    for img in list(bpy.data.images):
        if "normal" in img.name.lower() and img.users == 0:
            bpy.data.images.remove(img)
    bpy.ops.object.shade_smooth()
for img in bpy.data.images:
    if img.size[0] > a.tex or img.size[1] > a.tex:
        img.scale(a.tex, a.tex)

out_tris = tri_count()
co = np.array([v.co[:] for v in me.vertices])
bpy.ops.export_scene.gltf(
    filepath=a.out, export_format="GLB", use_selection=False,
    export_image_format="JPEG", export_image_quality=a.quality,
    export_apply=True, export_yup=True,
)
print("RESULT src_tris=%d out_tris=%d tex=%s kb_in=%d kb_out=%d bbox_min=%s bbox_max=%s" % (
    src_tris, out_tris, [f"{i.name}:{i.size[0]}" for i in bpy.data.images],
    os.path.getsize(a.src) // 1024, os.path.getsize(a.out) // 1024,
    [round(co[:, 0].min(), 3), round(co[:, 2].min(), 3), round(-co[:, 1].max(), 3)],
    [round(co[:, 0].max(), 3), round(co[:, 2].max(), 3), round(-co[:, 1].min(), 3)]))
