"""Local human review evidence. A camera label is not a visual verdict."""

import tempfile
from collections import deque
from fractions import Fraction
from pathlib import Path
from typing import Literal

from PIL import Image
from pydantic import Field

from common import (
    Model,
    clean_path,
    folder,
    hashfile,
    inbox,
    key,
    load_json,
    local,
    require,
    state,
    view_angles,
    write,
)
from evidence import clip, extract, snapshot, visible

Region = Literal["eyes", "face", "body", "hands"]
SHA = r"^[0-9a-f]{64}$"


class Mark(Model):
    index: int = Field(ge=0, lt=1800, strict=True)
    yaw: float = Field(ge=-360, le=360)
    elevation: float = Field(ge=-90, le=90)
    pose: Literal[
        "open",
        "half",
        "closed",
        "reopen",
        "left",
        "right",
        "up",
        "down",
        "smile",
        "mouth",
        "turn",
        "settle",
        "rest",
        "raise",
        "elbow",
        "hip",
        "knee",
        "twist",
        "fist",
        "spread",
        "opposition",
        "wrist",
        "return",
    ]


class Track(Model):
    video_sha256: str = Field(pattern=SHA)
    asset_sha256: str = Field(pattern=SHA)
    baseline_sha256: str | None = Field(default=None, pattern=SHA)
    marks: list[Mark] = Field(min_length=1, max_length=1800)


POSES = {
    "eyes": "half closed reopen left right up down",
    "face": "mouth smile turn settle",
    "body": "raise elbow hip knee twist return",
    "hands": "fist spread opposition wrist return",
}
CHECKS = {
    "eyes": [
        "Trace the open lower rim and both canthi. Check notches, detached white islands and changes under pitch.",
        "Follow the iris/sclera contact through gaze and blink. Check lash roots, exposed backing, and reopening.",
    ],
    "face": [
        "Track lids, nostril base, lips and mouth cavity during smile and jaw travel.",
        "Orbit ear roots, hairline and nape. Compare turn, stop and settle.",
    ],
    "body": [
        "Observe clavicle, axilla, elbow, pelvis and knee volume in rest, flexion and recovery.",
        "Check twist collapse, clothes, foot contact and sliding against a fixed world camera.",
    ],
    "hands": [
        "Check web spaces, thumb base, fingertip collision and contact in fist, opening and opposition.",
        "Compare wrist rotation, forearm volume and return under a fixed camera.",
    ],
}


def requests(region):
    pose = "open" if region in ("eyes", "face") else "rest"
    angles = [("front", 0, 0), ("left_view", -55, 0), ("right_view", 55, 0)]
    if region in ("eyes", "face"):
        angles += [
            ("overhead", 0, 53),
            ("under", 0, -32),
            ("upper_left", -32, 40),
            ("upper_right", 32, 40),
        ]
    if region == "face":
        angles += [("ear_left", -125, 0), ("ear_right", 125, 0)]
    if region == "body":
        angles += [("back", 180, 0), ("profile", 90, 0)]
    if region == "hands":
        angles += [("palm_reverse", 180, 0)]
    return [(name, pose, y, e) for name, y, e in angles] + [
        (p, p, None, None) for p in POSES[region].split()
    ]


def pick(marks, region):
    found = {}
    missing = []
    for name, pose, y, e in requests(region):
        options = []
        for m in marks:
            if m.pose != pose:
                continue
            dy = abs((m.yaw - y + 180) % 360 - 180) if y is not None else 0
            de = abs(m.elevation - e) if e is not None else 0
            if dy <= 12 and de <= 10:
                options.append((dy + de, m.index, m))
        if options:
            found[name] = min(options, key=lambda t: t[:2])[-1]
        else:
            missing.append({"check": name, "pose": pose, "yaw": y, "elevation": e})
    return found, missing


def read_track(candidate, d, role, files, sha, pts, meta, cap):
    side = candidate + ".audit.json"
    bound = {}
    if clean_path(inbox() / side).is_file():
        files.append(snapshot(side, d / (role + "-track.json"), ".json", 1))
        track = Track.model_validate(load_json(d / (role + "-track.json")))
        require(track.video_sha256 == sha, "Stale audit track: MP4 changed")
        marks = track.marks
        bound = {"asset": track.asset_sha256, "baseline": track.baseline_sha256}
        source = "declared"
    else:
        marks = []
        if cap:
            bound["asset"] = cap["source_sha"]
        source = "capture" if cap else "unlabelled"
        # Angles alone never establish an open eyelid, a joint pose or visibility.
    require(
        len({m.index for m in marks}) == len(marks)
        and all(m.index < len(pts) for m in marks),
        "Duplicate or out-of-range mark",
    )
    for m in marks:
        angles = view_angles(meta, m.index)
        if angles:
            require(
                abs((angles["azimuth"] - m.yaw + 180) % 360 - 180) < 0.1
                and abs(angles["elevation"] - m.elevation) < 0.1,
                "Camera metadata conflict",
            )
    if cap:
        require(
            cap["source_sha"] == bound["asset"],
            "Asset differs from original capture",
        )
    return marks, bound, source


def audit(candidate, region, asset, baseline_asset):
    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp)
        files = []
        info, meta, cap = clip(candidate, d, "candidate", files)
        sha = files[0]["sha256"]
        marks, bound, source = read_track(
            candidate, d, "candidate", files, sha, info["pts"], meta, cap
        )
        checked = {}
        for role, name in (("asset", asset), ("baseline", baseline_asset)):
            if not name:
                continue
            ext = Path(name).suffix.lower()
            require(ext in (".blend", ".glb"), "Use GLB or BLEND")
            actual = hashfile(local(name, ext, 512))
            require(actual == bound.get(role), "Unbound or stale " + role)
            checked[role] = actual
        pts = info["pts"]
        found, missing = pick(marks, region)
        if not marks:
            # Offer real, traceable stills even without a pose track.
            for i in sorted({0, len(pts) // 2, len(pts) - 1}):
                found["sample_" + str(i)] = i
        ids = sorted({m.index if isinstance(m, Mark) else m for m in found.values()})
        ident = key(
            [
                "human-v1",
                sha,
                region,
                checked,
                bound,
                [m.model_dump() for m in marks],
                meta,
            ]
        )
        dest = folder(folder(state(), "human"), ident)

        def seconds(i):
            return round(float((pts[i] - pts[0]) * Fraction(info["time_base"])), 7)

        records = []
        for i, img in zip(
            ids, extract(d / "candidate.mp4", ids) if ids else [], strict=True
        ):
            name = f"frame-{i:04d}.png"
            path = clean_path(dest / name)
            img.save(path)
            names = [
                k
                for k, m in found.items()
                if (m.index if isinstance(m, Mark) else m) == i
            ]
            entry = found[names[0]]
            camera = (
                entry.model_dump() if isinstance(entry, Mark) else view_angles(meta, i)
            )
            records.append(
                dict(
                    **{**camera, "index": i},
                    seconds=seconds(i),
                    checks=names,
                    window=[seconds(max(i - 2, 0)), seconds(min(i + 2, len(pts) - 1))],
                    file=name,
                    sha256=hashfile(path),
                )
            )
            if not visible(img):
                missing.append({"check": "blank", "index": i})
        report = {
            "audit_id": ident,
            "region": region,
            "video_sha256": sha,
            "source": source,
            "verified_files": checked,
            "unverified_files": [k for k, h in bound.items() if h and k not in checked],
            "labels": "incomplete" if missing else "present",
            "missing": missing,
            "frames": records,
            "visual_decision": "unverified",
            "native_video": "not_run",
            "checks": CHECKS[region],
            "fps": info["fps"],
            "frame_count": len(pts),
            "folder": ".runtime/human/" + ident,
        }
        write(clean_path(dest / "audit.json"), report)
        return report


def measure(name):
    """One eye in a depth-tested ID mask. Report candidates, never grade the model."""
    src = local(name, ".png", 4)
    with Image.open(src) as im:
        require(
            im.format == "PNG"
            and im.mode == "L"
            and max(im.size) <= 1024
            and getattr(im, "n_frames", 1) == 1,
            "Use an 8-bit single-channel PNG up to 1024px",
        )
        w, h = im.size
        pixels = im.tobytes()
    require(
        set(pixels) <= {0, 128, 255}, "Mask labels: 0 background, 128 iris, 255 white"
    )
    seen = bytearray(len(pixels))
    sizes = []
    main = []
    for i, v in enumerate(pixels):
        if not v or seen[i]:
            continue
        todo = deque([i])
        seen[i] = 1
        part = []
        while todo:
            k = todo.popleft()
            part.append(k)
            x, y = k % w, k // w
            require(
                0 < x < w - 1 and 0 < y < h - 1,
                "Mask touches image boundary. Reframe the eye.",
            )
            for j in (k - 1, k + 1, k - w, k + w):
                if pixels[j] and not seen[j]:
                    seen[j] = 1
                    todo.append(j)
        sizes.append(len(part))
        if len(part) > len(main):
            main = part
    require(main, "No visible aperture")
    xs = {}
    ys = {}
    for k in main:
        x, y = k % w, k // w
        xs[x] = max(y, xs.get(x, 0))
        l, r = ys.get(y, (w, 0))
        ys[y] = min(l, x), max(r, x)
    require(len(xs) >= 96 and len(ys) >= 32, "Render a larger single open eye")
    require(sum(s > len(main) * 0.3 for s in sizes) == 1, "Isolate one eye")
    probes = {}
    for label, row in (
        ("lower", xs),
        ("left", {y: a for y, (a, b) in ys.items()}),
        ("right", {y: b for y, (a, b) in ys.items()}),
    ):
        span = max(3, round(len(row) * 0.055))
        skip = max(span, round(len(row) * 0.11))
        residuals = []
        for k in range(min(row) + skip, max(row) - skip + 1):
            delta = row[k] - (row[k - span] + row[k + span]) / 2
            xy = [k, row[k]] if label == "lower" else [row[k], k]
            residuals.append((abs(delta), xy))
        residuals.sort(reverse=True)
        probes[label] = {
            "peak_px": residuals[0][0],
            "xy": residuals[0][1],
            "p95_px": residuals[len(residuals) // 20][0],
            "span_px": span,
        }
    return {
        "sha256": hashfile(src),
        "width_px": len(xs),
        "height_px": len(ys),
        "area_px": len(main),
        "iris_px": pixels.count(128),
        "white_px": pixels.count(255),
        "islands_px": sorted(sizes, reverse=True)[1:9],
        "outline": probes,
        "visual_decision": "unverified",
    }
