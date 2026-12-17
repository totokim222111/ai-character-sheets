"""Create an original mechanical tilt indicator with a one-frame keyed excursion."""

import sys
from pathlib import Path

import bpy

s = bpy.context.scene
s.render.fps = 24
s.frame_start = 1
s.frame_end = 9
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.frame_end = 9
group = bpy.data.collections.new("Indicator")
s.collection.children.link(group)


def block(name, location, dims, color):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    o = bpy.context.object
    o.name = name
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for g in list(o.users_collection):
        g.objects.unlink(o)
    group.objects.link(o)
    mat = bpy.data.materials.new(name + " finish")
    mat.diffuse_color = (*color, 1)
    o.data.materials.append(mat)
    mod = o.modifiers.new("Edge", "BEVEL")
    mod.width = 0.025
    mod.segments = 3
    return o


block("Base", (0, 0, 0.15), (1.6, 0.5, 0.3), (0.06, 0.14, 0.24))
o = block("Fin", (0, 0, 0.97), (0.32, 0.32, 1.42), (0.93, 0.38, 0.04))
for f in range(1, 10):
    o.rotation_euler[1] = 0.8 if f == 5 else 0
    o.keyframe_insert("rotation_euler", index=1, frame=f)
bpy.ops.object.light_add(type="SUN", rotation=(0.7, 0, -0.3))
bpy.context.object.data.energy = 3
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()))
