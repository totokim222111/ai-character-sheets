"""Blender 4.4, evaluated mesh-pair overlap tests. Does not change the active action."""
import math
import bpy
from mathutils.bvhtree import BVHTree


def _tree(obj, graph):
    evaluated = obj.evaluated_get(graph)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        world = evaluated.matrix_world
        vertices = [world @ v.co for v in mesh.vertices]
        triangles = [tuple(f.vertices) for f in mesh.loop_triangles]
        if not triangles:
            raise ValueError("Empty mesh: " + obj.name)
        return BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
    finally:
        evaluated.to_mesh_clear()


def check(pairs, start, end, substeps=2):
    """pairs: list of (object_name, object_name). Use separate non-attachment surfaces."""
    if int(substeps) != substeps or substeps < 1 or int(start) != start or int(end) != end or end < start:
        raise ValueError("Expected ordered integer frames and a positive integer sample count")
    pairs = list(pairs)
    if not pairs or any(a == b for a, b in pairs):
        raise ValueError("Give pairs of distinct mesh object names")
    scene = bpy.context.scene
    objects = {k: scene.objects[k] for pair in pairs for k in pair}
    if any(o.type != "MESH" for o in objects.values()):
        raise ValueError("Select mesh objects")
    samples = int((end - start) * substeps) + 1
    result = dict(samples=samples, pairs=pairs, hits=[])
    current = scene.frame_current, scene.frame_subframe
    try:
        for i in range(samples):
            t = start + i / substeps
            frame = math.floor(t)
            scene.frame_set(frame, subframe=t-frame)
            graph = bpy.context.evaluated_depsgraph_get()
            trees = {k: _tree(o, graph) for k, o in objects.items()}
            for a, b in pairs:
                hits = trees[a].overlap(trees[b])
                if hits:
                    result["hits"].append(dict(frame=t, pair=[a, b], count=len(hits),
                                               example=list(hits[0])))
    finally:
        scene.frame_set(current[0], subframe=current[1])
    return result
