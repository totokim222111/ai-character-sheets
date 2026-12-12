"""Export helpers for indexed triangular surfaces. No topology changes."""
import numpy as np


def tangent_frame(position, uv, normal, faces, previous=None):
    """Generate glTF VEC4s on UV-split vertices. Keep the source handedness where valid."""
    p, uv, n = (np.asarray(x, dtype=float) for x in (position, uv, normal))
    f = np.asarray(faces, dtype=int).reshape(-1, 3)
    lengths = np.linalg.norm(n, axis=1, keepdims=True)
    if not np.isfinite(lengths).all() or np.any(lengths < 1e-8):
        raise ValueError("Fix invalid normals before tangents")
    n = n / lengths
    a, b, c = f.T
    e1, e2 = p[b] - p[a], p[c] - p[a]
    u, v = uv[b] - uv[a], uv[c] - uv[a]
    det = u[:, 0] * v[:, 1] - v[:, 0] * u[:, 1]
    weight = np.linalg.norm(np.cross(e1, e2), axis=1)
    inv = np.divide(weight, det, out=np.zeros(len(f)), where=np.abs(det) > 1e-12)
    t = np.zeros_like(p)
    bt = np.zeros_like(p)
    for indices in (a, b, c):
        np.add.at(t, indices, (e1 * v[:, 1:] - e2 * u[:, 1:]) * inv[:, None])
        np.add.at(bt, indices, (e2 * u[:, 0:1] - e1 * v[:, 0:1]) * inv[:, None])

    def project(d):
        return d - n * (d * n).sum(1, keepdims=True)

    t = project(t)
    valid = np.zeros(len(p), dtype=bool)
    if previous is not None:
        old = np.asarray(previous)
        d = project(old[:, :3])
        valid = np.isfinite(old).all(1) & (np.linalg.norm(d, axis=1) > 1e-6)
        t[valid] = d[valid]
    short = np.linalg.norm(t, axis=1) < 1e-12
    t[short] = np.cross(n[short], np.eye(3)[np.argmin(np.abs(n[short]), axis=1)])
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    sign = np.where((np.cross(n, t) * bt).sum(1) < 0., -1., 1.)
    if previous is not None:
        sign[valid] = np.where(old[valid, 3] < 0., -1., 1.)
    if not np.isfinite(t).all():
        raise ValueError("Non-finite tangent")
    return np.column_stack([t, sign]).astype(np.float32)


def lift_skin_nodes(doc):
    """Lift leaf skin nodes only through an identity, unanimated scene root.
    Operates on glTF JSON in memory. Node and animation indices remain stable.
    """
    animated = {c["target"].get("node") for a in doc.get("animations", []) for c in a["channels"]}
    joints = {i for s in doc.get("skins", []) for i in s["joints"]}
    scenes = doc["scenes"]
    if len(scenes) != 1:
        raise ValueError("Handle shared scenes explicitly")
    roots = scenes[0]["nodes"]
    moved = []
    for i in list(roots):
        r = doc["nodes"][i]
        if (i in animated or i in joints or
                any(k in r for k in ("translation", "rotation", "scale", "matrix", "mesh"))):
            continue
        for child in list(r.get("children", [])):
            n = doc["nodes"][child]
            if "skin" in n and "mesh" in n and child not in joints and not n.get("children"):
                r["children"].remove(child)
                roots.append(child)
                moved.append(child)
        if "children" in r and not r["children"]:
            r.pop("children")
    return moved
