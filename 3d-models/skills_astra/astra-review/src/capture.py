"""Executed only inside background Blender, on a private packed .blend copy."""

import hashlib
import json
import math
import sys
from fractions import Fraction
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def check(test, why):
    if not test:
        raise ValueError(why)


def curves(o):
    ad = o.animation_data
    if not ad or not ad.action:
        return []
    action = ad.action
    if hasattr(action, "layers") and hasattr(ad, "action_slot"):
        return [
            fc
            for layer in action.layers
            for strip in layer.strips
            for bag in strip.channelbags
            if bag.slot == ad.action_slot
            for fc in bag.fcurves
        ]
    return list(action.fcurves)


def channel(o, axis, frame):
    ad = o.animation_data
    check(
        o.rotation_mode == "XYZ"
        and not o.constraints
        and ad
        and ad.action
        and ad.action.users == 1
        and not ad.nla_tracks
        and not ad.drivers
        and not o.parent,
        "Only single-user local XYZ action keys",
    )
    (fc,) = [fc for fc in curves(o) if fc.data_path == "rotation_euler" and fc.array_index == axis]
    check(not fc.modifiers and not fc.mute and not fc.lock, "Modified or locked curve")
    (k,) = [k for k in fc.keyframe_points if k.co.x == frame]
    return fc, k


def sample(fc, f):
    return [fc.evaluate(f + i / 2) for i in range(-2, 3)]


def edit(q):
    sc = q["scope"]
    f = sc["frame"]
    o = s.objects[sc["target"]]
    check(
        sc["unit"] == "rad" and sc["space"] == "local" and sc["path"] == "rotation_euler", "Scope"
    )
    fc, k = channel(o, sc["axis"], f)
    before = sample(fc, f)
    check(
        abs(k.co.y - sc["old"]) < 1e-6 and sc["minimum"] <= q["value"] <= sc["maximum"],
        "Precondition",
    )
    before_keys = [(p.co.x, p.co.y, p.interpolation) for p in fc.keyframe_points if p.co.x != f]
    k.co.y = q["value"]
    fc.update()
    after = sample(fc, f)
    check(
        abs(after[2] - q["value"]) < 1e-6
        and max(abs(after[i] - before[i]) for i in (0, 4)) <= sc["neighbor_tolerance"] + 1e-6,
        "Neighbor drift",
    )
    check(
        [(p.co.x, p.co.y, p.interpolation) for p in fc.keyframe_points if p.co.x != f]
        == before_keys,
        "Other keys changed",
    )
    for idx in (1, 3):
        ends = after[idx - 1 : idx + 2 : 2]
        check(min(ends) - 1e-5 <= after[idx] <= max(ends) + 1e-5, "Interpolation overshoot")
    check(
        bpy.ops.wm.save_as_mainfile(
            filepath=str(directory / "edited.blend"), copy=True, check_existing=False
        )
        == {"FINISHED"},
        "Save failed",
    )
    return {"before": before, "after": after, "interpolation": k.interpolation}


def world(name, dg):
    if name in s.objects:
        return s.objects[name].evaluated_get(dg).matrix_world.copy()
    rig, bone = name.split(":", 1)
    o = s.objects[rig].evaluated_get(dg)
    return o.matrix_world @ o.pose.bones[bone].matrix


def volume(o, dg):
    if o.type != "MESH":
        return None
    mesh = bmesh.new()
    try:
        mesh.from_object(o, dg)
        if len(mesh.faces) == 0 or any(not e.is_manifold for e in mesh.edges):
            return None
        mesh.transform(o.evaluated_get(dg).matrix_world)
        return mesh.calc_volume()
    finally:
        mesh.free()


def seam_distance(spec, dg):
    """One-way sampled distance from a registered attachment strip to an evaluated surface."""
    a = s.objects[spec["source"]].evaluated_get(dg)
    b = s.objects[spec["surface"]].evaluated_get(dg)
    check(a != b and a.type == b.type == "MESH", "Separate seam meshes required")
    g = a.vertex_groups[spec["group"]].index
    mesh = bmesh.new()
    try:
        mesh.from_object(b, dg)
        mesh.transform(b.matrix_world)
        tree = BVHTree.FromBMesh(mesh)
        strip = [
            v for v in a.data.vertices if any(w.group == g and w.weight >= 0.5 for w in v.groups)
        ]
        check(0 < len(strip) <= 10000, "Use a narrow attachment strip with weight >= 0.5")

        def measure(v):
            pt = a.matrix_world @ v.co
            hit, n, _, distance = tree.find_nearest(pt)
            check(hit is not None, "Missing seam surface")
            mm = distance * s.unit_settings.scale_length * 1000
            return mm, v.index, 1 if (pt - hit).dot(n) >= 0 else -1

        return max(map(measure, strip))
    finally:
        mesh.free()


def inspect_action(cfg, dg, frames):
    flags = []
    checks = {}
    channel_list = []
    traces = {}
    for name in cfg["targets"]:
        o = s.objects.get(name)
        if o:
            for curve in curves(o):
                if curve.data_path != "rotation_euler":
                    continue
                for point in curve.keyframe_points:
                    f = int(point.co.x)
                    if f not in frames or f == frames[0] or f == frames[-1] or point.co.x != f:
                        continue
                    try:
                        fc, k = channel(o, curve.array_index, f)
                    except ValueError:
                        continue
                    channel_list.append(
                        {
                            "target": name,
                            "axis": curve.array_index,
                            "frame": f,
                            "old": k.co.y,
                            "neighbors": sample(fc, f),
                        }
                    )
        traces[name] = []
    gaps = {seam["region"]: [] for seam in cfg["seams"]}
    shape = {obj + ":" + name: [] for obj, name in cfg["expressions"]}
    overlaps = []
    for f in frames:
        s.frame_set(f)
        for seam in cfg["seams"]:
            gaps[seam["region"]].append([f, *seam_distance(seam, dg)])
        for obj, name in cfg["expressions"]:
            value = s.objects[obj].data.shape_keys.key_blocks[name].value
            shape[obj + ":" + name].append([f, value])
        for name, history in traces.items():
            m = world(name, dg)
            o = s.objects.get(name)
            vol = volume(o, dg) if o and name in cfg["volumes"] else None
            history.append((m.translation, m.to_quaternion(), vol))
        for a, b in cfg["pairs"]:

            def tree(target):
                o = s.objects[target]
                mesh = bmesh.new()
                try:
                    mesh.from_object(o, dg)
                    mesh.transform(o.evaluated_get(dg).matrix_world)
                    return BVHTree.FromBMesh(mesh)
                finally:
                    mesh.free()

            count = len(tree(a).overlap(tree(b)))
            if count:
                overlaps.append([a, b, f, count])
                flags.append(f)
    for name, values in traces.items():

        def angle(a, b):
            return math.degrees(2 * math.acos(min(1, abs(a.dot(b)))))

        turns = [(angle(a[1], b[1]), f) for a, b, f in zip(values, values[1:], frames[1:])]
        checks[name] = {
            "max_step_degrees": max(turns) if turns else None,
            "loop_distance": (values[-1][0] - values[0][0]).length if cfg["loop"] else None,
            "loop_angle": angle(values[-1][1], values[0][1]) if cfg["loop"] else None,
            "contact_drift": None,
            "volume_ratio": None,
        }
        flags[:0] = [f for deg, f in sorted(turns, reverse=True) if deg > cfg["angle_threshold"]]
        if name in cfg["contacts"]:
            lo, hi = cfg["contacts"][name]
            check(frames[0] <= lo < hi <= frames[-1], "Invalid contact window")
            xy = values[lo - frames[0]][0].xy
            drift = max(((values[f - frames[0]][0].xy - xy).length, f) for f in range(lo, hi + 1))
            checks[name]["contact_drift"] = drift
            if drift[0] > cfg["contact_threshold"]:
                flags.append(drift[1])
        if all(v[2] is not None for v in values) and values[0][2] > 0:
            ratio = min((v[2] / values[0][2], f) for v, f in zip(values, frames))
            checks[name]["volume_ratio"] = ratio
            if ratio[0] < cfg["volume_threshold"]:
                flags.append(ratio[1])
    peaks = {}
    urgent = []
    for seam in cfg["seams"]:
        region = seam["region"]
        samples = gaps[region]
        f, mm, idx, side = max(samples, key=lambda row: row[1])
        suspect = [row[0] for row in samples if row[1] > seam["limit_mm"]]
        peaks[region] = {
            "max_mm": mm,
            "frame": f,
            "evaluated_vertex": idx,
            "normal_side": side,
            "limit_mm": seam["limit_mm"],
            "above_count": len(suspect),
            "first": suspect[0] if suspect else None,
        }
        if suspect:
            urgent.extend([f, suspect[0]])
    expressions = {k: max(v, key=lambda sample: sample[1]) for k, v in shape.items()}
    flags = urgent + [v[0] for v in expressions.values()] + flags
    records = {n: [[list(p), list(q), v] for p, q, v in vs] for n, vs in traces.items()}
    return {
        "metrics": {
            "seam_distance_candidates": peaks or None,
            "expression_peaks": expressions or None,
            "targets": checks,
            "intersection_candidates": overlaps[:8] if cfg["pairs"] else None,
            "checked_frames": len(frames),
            "null_meaning": "unknown",
        },
        "seam_samples": gaps,
        "shape_samples": shape,
        "channels": channel_list,
        "candidates": list(dict.fromkeys(flags)),
        "traces": records,
    }


def render(q):
    s.frame_set(q["start"])
    rate = Fraction(s.render.fps) / Fraction(str(round(s.render.fps_base, 6)))
    rate = rate.limit_denominator(100000)
    count = q["frames"]
    check(count / rate <= 30, "Too long")
    group = bpy.data.collections[q["collection"]]
    objects = [o for o in group.all_objects if o.type == "MESH" and not o.hide_render]
    check(objects, "No target mesh")
    dg = bpy.context.evaluated_depsgraph_get()
    frames = range(q["start"], q["start"] + (1 if q["preset"] == "orbit" else count))
    result = inspect_action(q, dg, frames)
    result["registered"] = sorted(set(q["targets"]) | {o.name for o in objects})
    s.frame_set(q["start"])
    for o in s.objects:
        if o.type not in ("LIGHT", "CAMERA", "ARMATURE") and o.name not in group.all_objects:
            o.hide_render = True
    bounds = []
    if q["frame_mesh"]:
        check(
            q["frame_mesh"] in {obj.name for obj in objects},
            "Framing mesh must be visible in collection",
        )
    for obj in objects:
        if q["frame_mesh"] and obj.name != q["frame_mesh"]:
            continue
        o = obj.evaluated_get(dg)
        bounds.extend(o.matrix_world @ Vector(b) for b in o.bound_box)
    center = Vector([(min(ax) + max(ax)) / 2 for ax in zip(*bounds)])
    scale = max(0.01, max((b - center).length for b in bounds) * 2.28)
    if q["framing"]:
        center, scale = Vector(q["framing"][:3]), q["framing"][3]
    cam = bpy.data.objects.new("ReviewCamera", bpy.data.cameras.new("ReviewCamera"))
    s.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    cam.data.clip_start = scale * 0.0001
    cam.data.clip_end = scale * 100
    s.camera = cam
    r = s.render
    r.engine = "BLENDER_WORKBENCH"
    sh = s.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    if q["style"] == "texture":
        sh.color_type = "TEXTURE"
        sh.light = "FLAT"
        for obj in objects:
            for mat in obj.data.materials:
                if not mat or not mat.node_tree:
                    continue
                # Favor the base color image over the most recently edited map.
                for node in mat.node_tree.nodes:
                    if node.type == "BSDF_PRINCIPLED" and node.inputs["Base Color"].links:
                        tex = node.inputs["Base Color"].links[0].from_node
                        if tex.type == "TEX_IMAGE":
                            mat.node_tree.nodes.active = tex
                            break
    sh.show_object_outline = False
    sh.show_cavity = False
    r.film_transparent = False
    if q["style"] in ("clay", "silhouette", "wire"):
        sh.color_type = "SINGLE"
        sh.single_color = (0.6,) * 3
        if q["style"] == "silhouette":
            r.film_transparent = True
            sh.single_color = (1,) * 3
            sh.light = "FLAT"
        if q["style"] == "wire":
            for o in objects:
                m = o.modifiers.new(name="ReviewWire", type="WIREFRAME")
                # Even thickness can produce long spikes on acute angles,
                # including collapsed mouth shapes in imported character rigs.
                m.use_even_offset = False
                m.thickness = scale * 0.0008
    if q["style"] in ("final", "normal"):
        r.engine = "CYCLES"
        s.cycles.samples = 3
        s.cycles.seed = q["seed"]
        s.cycles.use_denoising = False
        if q["style"] == "normal":
            mat = bpy.data.materials.new("ReviewNormals")
            mat.use_nodes = True
            nt = mat.node_tree
            nt.nodes.clear()
            geom = nt.nodes.new("ShaderNodeNewGeometry")
            op = nt.nodes.new("ShaderNodeVectorMath")
            op.operation = "MULTIPLY_ADD"
            op.inputs[1].default_value = op.inputs[2].default_value = (0.5,) * 3
            em = nt.nodes.new("ShaderNodeEmission")
            output = nt.nodes.new("ShaderNodeOutputMaterial")
            nt.links.new(geom.outputs["Normal"], op.inputs[0])
            nt.links.new(op.outputs[0], em.inputs[0])
            nt.links.new(em.outputs[0], output.inputs["Surface"])
            bpy.context.view_layer.material_override = mat
    r.resolution_percentage = 100
    r.resolution_x = r.resolution_y = q["size"]
    r.pixel_aspect_x = r.pixel_aspect_y = 1
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.use_compositing = r.use_sequencer = r.use_border = False
    mats = []
    lights = []
    origin = center.copy()
    sweep = q["preset"] == "face_sweep"
    diagonal = q["trajectory"] == "diagonal"
    step = (q["sweep_degrees"] if sweep or diagonal else 360) / count
    elevations = None
    if diagonal:
        # Opposite pitches at matching azimuths. Offset the turning points
        # so the camera sees the face and both ears from above and below.
        step *= 2
        high, low = q["upper_elevation"], q["lower_elevation"]
        mid, half = (high + low) / 2, (high - low) / 2
        peak = round(count / 16)
        elevations = [mid + half * math.cos(math.tau * ((i - peak) / count)) for i in range(count)]
        elevations[peak], elevations[peak + count // 2] = high, low

    def position_camera(az, el):
        cam.location = (
            center
            + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
            * scale
            * 2
        )
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.camera = cam
        bpy.context.view_layer.update()
        mats.append([v for row in cam.matrix_world for v in row])

    for i in range(count):
        if q["preset"] != "orbit":
            s.frame_set(q["start"] + i)
        az = math.radians(q["azimuth"])
        el = math.radians(q["elevation"])
        moving_el = math.radians(elevations[i]) if diagonal else el
        if q["preset"] == "orbit":
            az += math.radians(step * i) if diagonal else math.tau * i / count
            el = moving_el
        if q["follow"]:
            trace = result["traces"][q["follow"]]
            center = origin + Vector(trace[min(i, len(trace) - 1)][0]) - Vector(trace[0][0])
        position_camera(az, el)

        def matrix(o):
            return [v for row in o.matrix_world for v in row]

        if q["style"] == "final":
            lights.append(
                [
                    (o.name, matrix(o), o.data.energy, list(o.data.color))
                    for o in s.objects
                    if o.type == "LIGHT"
                ]
            )
        r.filepath = str(directory / f"{i:05d}.png")
        check(bpy.ops.render.render(write_still=True) == {"FINISHED"}, "Render failed")
        if sweep:
            position_camera(az + math.radians(step * i), moving_el)
            r.filepath = str(directory / f"spin{i:05d}.png")
            check(bpy.ops.render.render(write_still=True) == {"FINISHED"}, "Sweep render failed")
    h = hashlib.sha256(
        json.dumps(
            [
                mats,
                lights,
                q["style"],
                q["collection"],
                s.view_settings.view_transform,
                s.view_settings.exposure,
                s.view_settings.gamma,
                sh.studio_light,
            ]
        ).encode()
    ).hexdigest()
    result.update(
        rate=str(rate),
        matrices=mats,
        meta={
            "start": q["start"],
            "camera": f"az{q['azimuth']} el{elevations[0] if diagonal and not sweep else q['elevation']}",
            "matrix": mats[0],
            "units": f"{s.unit_settings.scale_length}m",
            "axes": "Z up -Y front",
            "pose": q["pose"],
            "rig": q["rig"],
            "action": q["action"],
            "seed": q["seed"],
            "lighting": q["style"],
            "version": q["version"],
            "view_hash": h,
            "framing": [*origin, scale],
            "sweep": {
                "start": q["azimuth"],
                "step": step,
                "elevation": q["elevation"],
                "trajectory": q["trajectory"],
                "elevations": elevations,
            }
            if sweep or q["preset"] == "orbit"
            else None,
            "projection": "ortho",
            "preset": q["preset"],
            "pose_frame": q["start"] if q["preset"] == "orbit" else None,
        },
    )
    return result


directory = Path(sys.argv[sys.argv.index("--") + 1])
q = json.loads((directory / "config.json").read_text(encoding="utf8"))
s = bpy.context.scene
check(
    not bpy.data.libraries and not any(bpy.utils.blend_paths(absolute=True, packed=False)),
    "Pack all external data and make linked resources local",
)
result = edit(q) if "scope" in q else render(q)
(directory / "result.json").write_text(json.dumps(result, allow_nan=False), encoding="utf8")
