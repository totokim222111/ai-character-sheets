"""Blender 4.4 helper. Fit aligned rest surfaces on an editable copy.
The mask must isolate skin. Does not align, segment, remesh or save the scene.
"""
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def fit(target, reference, group="FaceFit", max_m=.006, gain=.55, passes=3):
    """Metres, Blender +Z up, face points to -Y. Both objects in neutral pose."""
    if target is reference or target.type != "MESH" or reference.type != "MESH":
        raise ValueError("Use two distinct mesh objects")
    if target.data.users > 1:
        raise ValueError("Make a single-user copy first")
    if not 0 < max_m <= .05 or not 0 < gain <= 1 or passes < 0:
        raise ValueError("Check maximum residual, gain and smoothing passes")
    index = target.vertex_groups[group].index
    m = target.matrix_world.copy()
    inv = m.to_3x3().inverted()
    ref = reference.data
    tree = BVHTree.FromPolygons([reference.matrix_world @ v.co for v in ref.vertices],
                               [p.vertices[:] for p in ref.polygons])
    mesh = target.data
    keys = list(mesh.shape_keys.key_blocks) if mesh.shape_keys else []
    vertices = keys[0].data if keys else mesh.vertices
    weights = [next((g.weight for g in v.groups if g.group == index), 0.) for v in mesh.vertices]
    offsets = {}
    direction = Vector((0., 1., 0.))
    for i, weight in enumerate(weights):
        if weight <= 0:
            continue
        point = m @ vertices[i].co
        hit, normal, _, _ = tree.ray_cast(point - direction * (max_m * 3), direction, max_m * 6)
        # Avoid a grazing surface or an accidental correspondence to the back of a lock.
        if hit is None or normal.y > -.18:
            continue
        delta = hit.y - point.y
        if abs(delta) <= max_m:
            offsets[i] = delta
    if not offsets:
        raise ValueError("No trusted samples. Check alignment, normals and selected group.")
    adjacency = {i: [] for i in offsets}
    for edge in mesh.edges:
        i, j = edge.vertices
        if i in offsets and j in offsets:
            adjacency[i].append(j)
            adjacency[j].append(i)
    for _ in range(passes):
        offsets = {i: (2 * v + sum(offsets[j] for j in adjacency[i])) / (2 + len(adjacency[i]))
                   for i, v in offsets.items()}
    motion = {i: v * weights[i] * gain for i, v in offsets.items()}
    for i, d in motion.items():
        local = inv @ (direction * d)
        if keys:
            for key in keys:
                key.data[i].co += local
            mesh.vertices[i].co = keys[0].data[i].co
        else:
            mesh.vertices[i].co += local
    mesh.update()
    return {"selected": sum(w > 0 for w in weights), "hits": len(offsets),
            "max_mm": max(abs(d) for d in motion.values()) * 1000}
