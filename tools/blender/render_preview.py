"""render_preview.py — quick textured preview renders of a GLB (side / top / 3-4 views) for review.
blender -b --factory-startup -P tools/blender/render_preview.py -- --in model.glb --out prefix [--res 512]
Writes <prefix>_side.png (looking along glTF -X), <prefix>_top.png, <prefix>_persp.png.
"""
import bpy, sys, argparse, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
ap = argparse.ArgumentParser()
ap.add_argument("--in", dest="src", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--res", type=int, default=512)
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a.src)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
sc.render.resolution_x = sc.render.resolution_y = a.res
sc.render.film_transparent = False
world = bpy.data.worlds.new("w"); sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.8, 0.8, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.0
sun.rotation_euler = (math.radians(50), 0, math.radians(30))
sc.collection.objects.link(sun)

mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
for o in sc.objects:
    if o.type == "MESH":
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
c = (mn + mx) / 2
size = max(mx - mn)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"; cam.data.ortho_scale = size * 1.2; cam.data.clip_start = size * 0.01; cam.data.clip_end = size * 20
sc.collection.objects.link(cam); sc.camera = cam

def shoot(name, loc_dir):
    d = Vector(loc_dir).normalized()
    cam.location = c + d * size * 3
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"{a.out}_{name}.png"
    bpy.ops.render.render(write_still=True)

shoot("side", (1, 0, 0))        # Blender +X looking at -X: glTF +Z (nose) appears on the left? see note in report
shoot("top", (0, 0, 1))
shoot("persp", (1, -1.2, 0.8))
print("RENDERED", a.out)
