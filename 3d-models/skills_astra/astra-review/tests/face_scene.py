"""Mechanical test head with a known ear attachment gap and a blink. No external assets."""

import sys
from pathlib import Path

import bpy

dest = Path(sys.argv[-1]).resolve()
if dest.exists() or dest.suffix != ".blend" or bpy.data.filepath or not bpy.app.background:
    raise RuntimeError("Use new files only")
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
cycles = 2 if "--repeat" in sys.argv[sys.argv.index("--") + 1 :] else 1
s.frame_end = 48 * cycles
s.render.fps = 24
group = bpy.data.collections.new("Head")
s.collection.children.link(group)
colors = [
    (0.70, 0.79, 0.83, 1),
    (0.045, 0.095, 0.15, 1),
    (0.16, 0.68, 0.83, 1),
    (0.96, 0.32, 0.06, 1),
]
mats = []
for i, color in enumerate(colors):
    m = bpy.data.materials.new(f"Finish{i}")
    m.diffuse_color = color
    mats.append(m)


def part(name, pos, radius, color):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.scale = radius
    for g in list(obj.users_collection):
        g.objects.unlink(obj)
    group.objects.link(obj)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mats[color])
    for f in obj.data.polygons:
        f.use_smooth = True
    return obj


def move(obj, name, delta, frames):
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name=name)
    for v in key.data:
        delta(v.co)
    for cycle in range(cycles):
        for frame, value in frames:
            key.value = value
            key.keyframe_insert("value", frame=48 * cycle + frame)
    return key


part("Shell", (0, 0, 0.12), (0.078, 0.071, 0.095), 0)
part("Cap", (0, 0.009, 0.164), (0.081, 0.073, 0.060), 1)
part("Visor", (0, -0.050, 0.124), (0.072, 0.027, 0.039), 1)
part("Nose", (0, -0.071, 0.103), (0.009, 0.009, 0.012), 0)
mouth = part("Lip", (0, -0.063, 0.076), (0.020, 0.005, 0.003), 1)
move(
    mouth,
    "jawOpen",
    lambda v: setattr(v, "z", v.z * 3 - 0.005),
    [(1, 0), (24, 0), (33, 1), (43, 0), (48, 0)],
)
for sign, side in [(1, "L"), (-1, "R")]:
    eye = part("Eye." + side, (sign * 0.029, -0.074, 0.125), (0.012, 0.005, 0.015), 2)
    move(
        eye,
        "blink",
        lambda v: setattr(v, "z", v.z * 0.10),
        [(1, 0), (8, 0), (11, 1), (14, 0), (37, 0), (40, 1), (43, 0), (48, 0)],
    )
    ear = part("Ear." + side, (sign * 0.086, 0, 0.12), (0.008, 0.025, 0.031), 3)
    vg = ear.vertex_groups.new(name="Root")
    vg.add([v.index for v in ear.data.vertices if sign * v.co.x < -0.00795], 1, "REPLACE")
    if side == "L":
        move(
            ear,
            "flex",
            lambda v: setattr(v, "x", v.x + 0.024),
            [(1, 0), (10, 0), (13, 1), (16, 0), (48, 0)],
        )
    part("Brow." + side, (sign * 0.03, -0.064, 0.161), (0.026, 0.006, 0.004), 0)
part("Trim", (0, 0.074, 0.133), (0.027, 0.006, 0.035), 2)
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
