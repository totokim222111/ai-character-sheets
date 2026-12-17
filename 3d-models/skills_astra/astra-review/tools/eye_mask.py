"""Blender background-only depth ID render for measure_eye_outline. No source file writes."""

import argparse
import math
import struct
import sys
import zlib
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def chunk(kind, data):
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data))
    )


def render(args):
    if not bpy.app.background:
        raise ValueError("Run in a separate Blender background process")
    if args.glb:
        if args.glb.suffix.lower() != ".glb" or bpy.data.filepath:
            raise ValueError("Use --glb with an empty factory file")
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(args.glb.resolve(strict=True)))
    scene = bpy.context.scene
    if args.frame is not None:
        scene.frame_set(args.frame)
    graph = bpy.context.evaluated_depsgraph_get()
    target = args.target
    cam = scene.camera
    if target is not None:
        if args.span <= 0:
            raise ValueError("Set positive vertical --span in scene units")
        az, el = map(math.radians, (args.yaw, args.elevation))
        aim = Vector(
            (math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))
        )
        right = Vector((math.cos(az), math.sin(az), 0))
        up = aim.cross(right).normalized()
        center = Vector(target) + aim * args.span * 8
        dx = right * args.span / args.height
        dy = -up * args.span / args.height
        corner = center - dx * (args.width - 1) / 2 - dy * (args.height - 1) / 2
        direction = -aim
        distance = 16 * args.span
    else:
        if not cam or cam.data.type != "ORTHO":
            raise ValueError("Use an orthographic active camera or supply --target")
        cam = cam.evaluated_get(graph)
        mat = cam.matrix_world.normalized()
        frame = cam.data.view_frame(scene=scene)
        x0 = min(v.x for v in frame)
        x1 = max(v.x for v in frame)
        y0 = min(v.y for v in frame)
        y1 = max(v.y for v in frame)
        if abs((x1 - x0) / (y1 - y0) - args.width / args.height) > 0.002:
            raise ValueError("Output aspect must match scene camera")
        direction = mat.to_quaternion() @ Vector((0, 0, -1))
        distance = cam.data.clip_end - cam.data.clip_start
        dx = mat.to_quaternion() @ Vector(((x1 - x0) / args.width, 0, 0))
        dy = mat.to_quaternion() @ Vector((0, (y0 - y1) / args.height, 0))
        corner = mat @ Vector((x0, y1, -cam.data.clip_start)) + (dx + dy) * 0.5
    vertices = []
    faces = []
    labels = bytearray()
    for inst in graph.object_instances:
        obj = inst.object
        if obj.type != "MESH" or obj.hide_render or not inst.show_self:
            continue
        mesh = obj.data
        matrix = inst.matrix_world.copy()
        lut = [
            128 if slot.name in args.iris else 255 if slot.name in args.sclera else 0
            for slot in obj.material_slots
        ]
        n = len(vertices)
        vertices.extend(matrix @ p.co for p in mesh.vertices)
        for poly in mesh.polygons:
            faces.append(tuple(n + j for j in poly.vertices))
            labels.append(
                lut[poly.material_index] if poly.material_index < len(lut) else 0
            )
    if not {128, 255} <= set(labels):
        raise ValueError("Check the exact iris and sclera material names")
    tree = BVHTree.FromPolygons(vertices, faces)
    data = bytearray()
    for row in range(args.height):
        data.append(0)
        start = corner + dy * row
        for col in range(args.width):
            _, _, face, _ = tree.ray_cast(start + dx * col, direction, distance)
            data.append(0 if face is None else labels[face])
    if not any(data):
        raise ValueError("No visible eye pixels. Check pose, camera and occluders.")
    with args.out.open("xb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(
            chunk(b"IHDR", struct.pack(">2I5B", args.width, args.height, 8, 0, 0, 0, 0))
        )
        f.write(chunk(b"IDAT", zlib.compress(data)))
        f.write(chunk(b"IEND", b""))
    print("Eye ID pixels", data.count(128), data.count(255))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--iris", action="append", required=True)
    p.add_argument("--sclera", action="append", required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--glb", type=Path)
    p.add_argument("--target", type=float, nargs=3)
    p.add_argument("--span", type=float, default=0.0848)
    p.add_argument("--yaw", type=float, default=0)
    p.add_argument("--elevation", type=float, default=0)
    p.add_argument("--frame", type=int)
    p.add_argument("--width", type=int, default=660)
    p.add_argument("--height", type=int, default=424)
    a = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if (
        not 32 <= min(a.width, a.height) <= max(a.width, a.height) <= 1024
        or a.out.suffix.lower() != ".png"
        or set(a.iris) & set(a.sclera)
    ):
        p.error("Use distinct materials, PNG, 32..1024 pixels per side")
    render(a)
