"""Motion in metres, Y up. Inputs are sampled world-space guide positions.
The root row is pinned. Return secondary displacement, not another copy of root motion.
"""
import numpy as np


def lag(samples, fps, hz, limits, damping=.72, loop=False, coupling=.15, wrap=False):
    """samples [time, strip, row, xyz], hz & limits [row]. Loops repeat the first key at the end."""
    samples = np.asarray(samples, dtype=float)
    if (samples.ndim != 4 or samples.shape[-1] != 3 or not np.isfinite(samples).all()
            or len(samples) < 2 or fps <= 0 or not 0 < damping <= 1.5 or not 0 <= coupling <= .5):
        raise ValueError("Check finite [time, strip, row, xyz] samples, fps, damping and coupling")
    omega = np.asarray(hz, dtype=float)[:, None] * (2 * np.pi)
    cap = np.asarray(limits, dtype=float)[:, None]
    if (len(omega) != samples.shape[2] or cap.shape != omega.shape
            or np.any(omega <= 0) or np.any(cap < 0)):
        raise ValueError("Each row needs positive Hz and a non-negative displacement limit")
    if loop and not np.allclose(samples[0], samples[-1], atol=1e-5):
        raise ValueError("Close the guide loop before baking")
    sub = int(np.ceil(max(150., omega.max() * 4) / fps))
    dt = 1. / (fps * sub)
    p = samples[0].copy()
    v = np.zeros_like(p)
    out = np.zeros_like(samples)
    n = len(samples) - int(loop)
    pre = int(np.ceil(fps * 2 / (damping * min(hz)))) if loop else 0
    for frame in range(-pre, n):
        k = frame % n
        if not loop and k == 0:
            continue
        a, b = samples[(k - 1) % n], samples[k]
        for step in range(1, sub + 1):
            goal = a + (b - a) * (step / sub)
            error = p - goal
            if coupling:
                left = np.roll(error, 1, 0)
                right = np.roll(error, -1, 0)
                if not wrap:
                    left[0], right[-1] = error[0], error[-1]
                error = error + coupling * (2 * error - left - right)
            v -= dt * (omega ** 2 * error + 2 * damping * omega * v)
            d = p + dt * v - goal
            length = np.linalg.norm(d, axis=-1, keepdims=True)
            d *= np.minimum(1, cap / np.maximum(length, 1e-12))
            v[cap[:, 0][None, :].repeat(len(p), 0) == 0] = 0
            p = goal + d
        if frame >= 0:
            out[k] = p - b
    if loop:
        out[-1] = out[0]
    return out
