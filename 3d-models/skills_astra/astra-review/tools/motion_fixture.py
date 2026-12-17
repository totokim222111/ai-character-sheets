"""Blender --factory-startup only. Create a motion test bench with rigid, skinned markers."""

import math
import sys
from pathlib import Path

import bpy

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Run on a new background factory scene")
dest = Path(sys.argv[-1]).resolve()
if dest.exists() or dest.suffix != ".blend":
    raise ValueError("Use a fresh blend path")
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.fps = 24
s.frame_end = 168
group = bpy.data.collections.new("Probes")
s.collection.children.link(group)
data = bpy.data.armatures.new("MarkerData")
rig = bpy.data.objects.new("Rig", data)
group.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
markers = {
    "Foot.L": ((0.22, 0, 0.06), (0.16, 0.38, 0.12)),
    "Foot.R": ((-0.22, 0, 0.06), (0.16, 0.38, 0.12)),
    "KneeProxy": ((0.22, 0, 0.52), (0.2, 0.2, 0.18)),
    "Body": ((0, 0, 1.12), (0.56, 0.36, 0.62)),
    "Hand.R": ((-0.57, 0, 1.32), (0.26, 0.12, 0.12)),
    "Skirt": ((0, -0.25, 0.89), (0.74, 0.08, 0.28)),
    "Hair": ((0.11, 0.32, 1.46), (0.14, 0.12, 0.41)),
}
bpy.ops.object.mode_set(mode="EDIT")
root = data.edit_bones.new("Root")
root.head = (0, 0, 0)
root.tail = (0, 0.1, 0)
root.use_deform = False
for name, (xyz, size) in markers.items():
    bone = data.edit_bones.new(name)
    bone.head = xyz
    bone.tail = (xyz[0], xyz[1] + 0.1, xyz[2])
    bone.parent = root
bpy.ops.object.mode_set(mode="OBJECT")
for i, (name, (xyz, size)) in enumerate(markers.items()):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    group.objects.link(obj)
    vg = obj.vertex_groups.new(name=name)
    vg.add(list(range(len(obj.data.vertices))), 1, "REPLACE")
    obj.modifiers.new("MarkerRig", "ARMATURE").object = rig
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (0.1, 0.46, 0.7, 1) if i % 2 else (0.94, 0.35, 0.04, 1)
    obj.data.materials.append(mat)
for p in rig.pose.bones:
    p.rotation_mode = "XYZ"
for index, action in enumerate(
    ["walk", "landing", "squat", "arm_raise", "wrist", "turn_stop", "hair_cloth"]
):
    start = 1 + 24 * index
    s.timeline_markers.new(action, frame=start)
    for i in range(24):
        t = i / 23
        arc = math.sin(t * math.pi) ** 2
        cycle = t * math.tau
        bones = rig.pose.bones
        for p in bones:
            p.location = (0, 0, 0)
            p.rotation_euler = (0, 0, 0)
        if action == "walk":
            for side, offset in [("L", 0.5), ("R", 0)]:
                step = max(0, min(1, (t - offset) * 2))
                bones["Foot." + side].location = (
                    0,
                    -0.26 * math.sin(math.tau * step),
                    0.15 * math.sin(math.pi * step) ** 2,
                )
            bones["Body"].location.z = 0.045 * math.sin(2 * cycle)
        elif action == "landing":
            lift = 0.38 * max(0, 1 - (i / 10) ** 2)
            for n in markers:
                bones[n].location.z = lift
            bones["Body"].location.z -= 0.14 * math.exp(-(((i - 12) / 2) ** 2))
        elif action == "squat":
            bones["Body"].location = (0, 0.28 * arc, -0.42 * arc)
            bones["KneeProxy"].location = (0, -0.26 * arc, -0.16 * arc)
            bones["KneeProxy"].rotation_euler.x = 1.1 * arc
        elif action == "arm_raise":
            bones["Hand.R"].location = (-0.29 * math.sin(math.pi * arc), 0, 0.53 * arc)
            bones["Hand.R"].rotation_euler.y = arc * 1.75
        elif action == "wrist":
            bones["Hand.R"].rotation_euler.y = 1.55 * math.sin(cycle)
        elif action == "turn_stop":
            bones["Root"].rotation_euler.z = math.pi * min(1, i / 8)
        else:
            bones["Body"].location.y = 0.1 * math.sin(cycle)
            bones["Hair"].location.y = 0.2 * math.sin(cycle - 1)
            bones["Skirt"].location.y = 0.12 * math.sin(cycle - 0.6)
        for p in bones:
            for path in ("location", "rotation_euler"):
                p.keyframe_insert(path, frame=start + i)
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
