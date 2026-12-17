"""Inspect original timestamps, freeze matched media, extract in presentation order."""

import itertools
import json
import math
import tempfile
from fractions import Fraction
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

from common import (
    Meta,
    clean_path,
    digest,
    hashfile,
    inbox,
    key,
    load_json,
    local,
    require,
    run,
    state,
    view_angles,
)


def snapshot(name, dest, suffix, max_mb=32):
    source = local(name, suffix, max_mb)
    content = source.read_bytes()
    dest.write_bytes(content)
    return {
        "name": name,
        "file": dest.name,
        "sha256": digest(content),
        "bytes": len(content),
    }


def inspect(p):
    args = [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-f",
        "mov",
        "-show_entries",
        "stream=codec_type,codec_name,width,height,avg_frame_rate,time_base:stream_side_data=rotation:format=duration:frame=pts",
        "-of",
        "json",
        p,
    ]
    meta = json.loads(run("ffprobe", args))
    require(len(meta["streams"]) == 1, "Only one silent video stream")
    s = meta["streams"][0]
    require(
        s["codec_type"] == "video"
        and s["codec_name"] == "h264"
        and 0 < float(meta["format"]["duration"]) <= 30
        and max(s["width"], s["height"]) <= 1920
        and not any(x.get("rotation") for x in s.get("side_data_list", [])),
        "Use silent H.264 <=30s and <=1920px without rotation",
    )
    pts = [f["pts"] for f in meta["frames"]]
    require(
        1 <= len(pts) <= 1800 and all(a < b for a, b in itertools.pairwise(pts)),
        "Missing or unordered presentation timestamps",
    )
    require(
        Fraction(s["avg_frame_rate"]) > 0 and Fraction(s["time_base"]) > 0,
        "Invalid frame rate",
    )
    return {
        "width": s["width"],
        "height": s["height"],
        "fps": s["avg_frame_rate"],
        "time_base": s["time_base"],
        "pts": pts,
        "duration": meta["format"]["duration"],
    }


def clip(name, d, role, files):
    path = d / (role + ".mp4")
    f = snapshot(name, path, ".mp4")
    files.append(f)
    info = inspect(path)
    meta = None
    if clean_path(inbox() / (name + ".json")).exists():
        side = d / (role + ".json")
        files.append(snapshot(name + ".json", side, ".json", 1))
        meta = Meta.model_validate(load_json(side)).model_dump()
        sweep = meta.get("sweep")
        if sweep:
            pitches = sweep["elevations"]
            if sweep["trajectory"] == "diagonal":
                require(
                    meta["preset"] in ("face_sweep", "orbit")
                    and pitches
                    and len(pitches) == len(info["pts"])
                    and len(pitches) % 2 == 0
                    and min(pitches) < 0 < max(pitches)
                    and math.isclose(abs(sweep["step"]) * len(pitches), 720),
                    "Diagonal angles must match both turns and every video frame",
                )
            else:
                require(pitches is None, "Unexpected pitch track for horizontal camera")
    record = clean_path(state() / ("capture-" + key([name, f["sha256"]]) + ".json"))
    capture = load_json(record) if record.is_file() else None
    if capture:
        require(
            capture["name"] == name
            and Meta.model_validate(capture["meta"]).model_dump() == meta,
            "Capture metadata changed",
        )
    return info, meta, capture


def match(a, b):
    require(a[0] == b[0], "Mismatch: dimensions, PTS, duration, fps or time base")
    left, right = a[1], b[1]
    require(left and right, "Matched capture metadata required for comparison")
    changed = [k for k in left if k != "version" and left[k] != right[k]]
    require(not changed, "Mismatched capture: " + ",".join(changed))


def choose(info, meta, dense, flags, focus, limit):
    n = len(info["pts"])
    start = meta["start"] if meta else 1
    if dense:
        a, b = dense
        require(
            start <= a <= b < start + n and b - a < limit,
            "Use an in-range contiguous window of at most " + str(limit),
        )
        return list(range(a - start, b - start + 1))
    pitches = ((meta or {}).get("sweep") or {}).get("elevations")
    if pitches:
        # Keep both extreme pitches, the two frontal views and any edit target
        # even if many seam/shape events compete for the remaining slots.
        keep = {0, n // 2, pitches.index(max(pitches)), pitches.index(min(pitches))}
        if meta["preset"] == "orbit":
            for i in (2, 10, 4, 12, 6, 14, 15, 7):
                if len(keep) < limit:
                    keep.add(round(i * n / 16))
            return sorted(keep)
        keep.add(n - 1)
    elif meta and meta["preset"] == "orbit":
        return sorted({int(i * n / min(8, n, limit)) for i in range(min(8, n, limit))})
    else:
        keep = {0, n - 1}
    for rank, f in enumerate(([focus] if focus is not None else []) + flags):
        around = [f - start, f - start - 1, f - start + 1]
        if pitches and rank == 0:
            # Same azimuth in the other turn, usually a different pose.
            around.append((f - start + n // 2) % n)
        for i in around:
            if 0 <= i < n and len(keep) < limit:
                keep.add(i)
    count = min(n, limit, max(2, math.ceil(float(info["duration"]) * 3) + 1))
    times = [(p - info["pts"][0]) * Fraction(info["time_base"]) for p in info["pts"]]
    for i in range(1, count - 1):
        if len(keep) < limit:
            target = i * times[-1] / (count - 1)
            keep.add(min(range(n), key=lambda j: abs(times[j] - target)))
    return sorted(keep)


def extract(p, indices):
    with tempfile.TemporaryDirectory() as td:
        name = Path(td) / "%03d.png"
        expr = "+".join(f"eq(n\\,{i})" for i in indices)
        run(
            "ffmpeg",
            [
                "-nostdin",
                "-loglevel",
                "error",
                "-protocol_whitelist",
                "file",
                "-f",
                "mov",
                "-noautorotate",
                "-i",
                p,
                "-vf",
                "select=" + expr,
                "-fps_mode",
                "passthrough",
                "-frames:v",
                len(indices),
                "-threads",
                "1",
                name,
            ],
        )
        result = []
        for i in range(1, len(indices) + 1):
            with Image.open(Path(td) / f"{i:03d}.png") as im:
                result.append(im.convert("RGB"))
        return result


def box(image, rect):
    x, y, w, h = rect
    require(
        min(x, y) >= 0
        and min(w, h) > 0
        and x + w <= image.width
        and y + h <= image.height,
        "Invalid crop",
    )
    return image.crop((x, y, x + w, y + h))


def visible(image):
    return any(high - low > 5 for low, high in image.getextrema())


def seam_changes(new, old):
    if not any(c and c.get("seam_samples") for c in (new, old)):
        return {}
    require(
        new and old and new["config"]["seams"] == old["config"]["seams"],
        "Re-capture using the same registered seam strips",
    )
    changes = {}
    for seam in new["config"]["seams"]:
        k = seam["region"]
        before, after = old["seam_samples"][k], new["seam_samples"][k]
        require([v[0] for v in before] == [v[0] for v in after], "Seam sample mismatch")
        raised = [
            a[0] for b, a in zip(before, after) if a[1] > seam["limit_mm"] >= b[1]
        ]
        changes[k] = {
            "old_max_mm": max(v[1] for v in before),
            "new_max_mm": max(v[1] for v in after),
            "new_crossings": len(raised),
            "first_new_crossing": raised[0] if raised else None,
        }
    return changes


def stage(d, spec):
    files = []
    a = clip(spec["candidate"], d, "candidate", files)
    info, meta, cap = a
    base = spec.get("baseline")
    if base:
        b = clip(base, d, "baseline", files)
        match(a, b)
    changes = seam_changes(cap, b[2]) if base else {}
    if cap:
        require(
            set(spec["target_ids"])
            <= set(cap.get("registered", cap["config"]["targets"])),
            "Use measured objects, bones or members of the collection",
        )
    scope = spec.get("scope")
    if scope:
        require(
            cap and cap["source_sha"] == scope["sha256"] and meta["preset"] == "motion",
            "Use a registered unmodified motion capture",
        )
        require(
            scope["target"] in spec["target_ids"]
            and scope["minimum"] < scope["maximum"],
            "Invalid scope",
        )
        channel = next(
            (
                c
                for c in cap["channels"]
                if all(c[k] == scope[k] for k in ("target", "axis", "frame"))
            ),
            None,
        )
        require(
            channel and abs(channel["old"] - scope["old"]) < 1e-6,
            "Key not registered or value differs",
        )
        scope = {**scope, "neighbors": channel["neighbors"]}
    flags = cap["candidates"] if cap else []
    if meta is None and spec["kind"] == "orbit":
        meta = {"start": 1, "preset": "orbit", "camera": "unknown"}
    refs = spec.get("reference")
    crop = spec.get("crop")
    guard = spec.get("protected_box")
    limit = 12 - int(bool(refs)) - int(bool(crop)) - int(bool(guard))
    ix = choose(
        info, meta, spec.get("window"), flags, scope["frame"] if scope else None, limit
    )
    coverage = None
    if spec.get("human_region"):
        from humanoid import CHECKS, pick, read_track

        region = spec["human_region"]
        first = (meta or {}).get("start", 1)

        def labels(role, name, source):
            digest = next(f["sha256"] for f in files if f["file"] == role + ".mp4")
            return read_track(name, d, role, files, digest, info["pts"], meta, source)[
                0
            ]

        marks = labels("candidate", spec["candidate"], cap)
        if base:
            other = labels("baseline", base, b[2])
            require(
                sorted(marks, key=lambda m: m.index)
                == sorted(other, key=lambda m: m.index),
                "Mismatched human poses",
            )
        choices, missing = pick(marks, region)
        required = {
            k: {
                "frame": m.index + first,
                "pose": m.pose,
                "yaw": m.yaw,
                "elevation": m.elevation,
            }
            for k, m in choices.items()
        }
        coverage = {
            "region": region,
            "required": required,
            "missing": missing,
            "checks": CHECKS[region],
        }
        if not spec.get("window"):
            anchors = ([scope["frame"] - first] if scope else []) + [
                m.index for m in choices.values()
            ]
            ix = sorted(list(dict.fromkeys(anchors + ix))[:limit])
    left = extract(d / "candidate.mp4", ix)
    right = extract(d / "baseline.mp4", ix) if base else None
    require(
        all(map(visible, left)) and (not right or all(map(visible, right))),
        "Blank sampled frame: check lighting, collection and camera",
    )
    evidence = []

    def add(img, role, **fields):
        i = len(evidence)
        path = d / f"e{i:02d}.png"
        img.save(path)
        evidence.append(
            dict(
                id=f"e{i:02d}",
                role=role,
                width=img.width,
                height=img.height,
                sha256=hashfile(path),
                bytes=path.stat().st_size,
                **fields,
            )
        )

    if refs:
        files.append(snapshot(refs, d / "ref.png", ".png", 8))
        with Image.open(d / "ref.png") as img:
            require(
                img.format == "PNG" and max(img.size) <= 2048,
                "Use a reference PNG <=2048px",
            )
            # Remove text/EXIF chunks.
            clean = img.convert("RGBA")
            clean.info.clear()
            add(clean, "reference")
    start = meta["start"] if meta else 1
    middle = min(
        range(len(ix)),
        key=lambda k: abs(
            ix[k]
            + start
            - (
                scope["frame"]
                if scope
                else flags[0]
                if flags
                else ix[len(ix) // 2] + start
            )
        ),
    )
    deltas = []
    for pos, i in enumerate(ix):
        for role, rect in (
            [("full", None)]
            + ([("detail", crop)] if crop and pos == middle else [])
            + ([("protected", guard)] if guard and pos == len(ix) // 2 else [])
        ):
            l = box(left[pos], rect) if rect else left[pos]
            if right:
                r = box(right[pos], rect) if rect else right[pos]
                if guard and role == "full":
                    diff = ImageChops.difference(box(l, guard), box(r, guard))
                    deltas.append(sum(ImageStat.Stat(diff).mean) / 3)
                img = Image.new("RGB", (l.width * 2, l.height))
                img.paste(l)
                img.paste(r, (l.width, 0))
            else:
                img = l
            add(img, role, frame=start + i, pts=info["pts"][i], crop=rect)
    require(sum(e["bytes"] for e in evidence) <= 48 * 1024**2, "Oversized sample set")
    basic = {k: v for k, v in info.items() if k != "pts"}
    brief = {
        k: spec[k]
        for k in ("goal", "notes", "target_ids", "kind", "preserve", "measurements")
    }
    if coverage:
        brief["human_coverage"] = coverage
    if meta and meta.get("sweep"):
        for e in evidence:
            if "frame" in e:
                e.update(view_angles(meta, e["frame"] - start))
    brief.update(
        character_style=spec.get("character_style", "unspecified"),
        evidence=evidence,
        pair=bool(base),
        method="sampled_frames",
        metadata=meta,
        media=basic,
        local_checks=cap["metrics"] if cap else "unknown",
    )
    edit = spec["mode"] == "direct_patch"
    if edit:
        require(
            scope and scope["frame"] - start in ix,
            "No measured edit scope or edit frame",
        )
        brief["edit_scope"] = scope
    guard_check = (
        None
        if not deltas
        else {
            "max_sample_rgb_mae": max(deltas),
            "tolerance": spec["tolerance"],
            "passed": max(deltas) <= spec["tolerance"],
        }
    )
    if changes:
        if guard_check is None:
            guard_check = {"passed": True}
        guard_check["seams"] = changes
        guard_check["needs_observation"] = any(
            v["new_crossings"] > 0 for v in changes.values()
        )
        brief["seam_changes"] = changes
    return {
        "files": files,
        "brief": brief,
        "edit": edit,
        "capture": cap,
        **({"baseline_source_sha": b[2]["source_sha"]} if base and b[2] else {}),
        "scope": scope,
        "guard": guard_check,
        "identical_samples": bool(right)
        and all(a.tobytes() == b.tobytes() for a, b in zip(left, right)),
        "timeline": info["pts"],
    }


def verify(job, d):
    for f in job["files"]:
        src = local(f["name"], Path(f["file"]).suffix)
        require(
            hashfile(src) == f["sha256"] == hashfile(clean_path(d / f["file"])),
            "Source changed; prepare again",
        )
    images = []
    for i, e in enumerate(job["brief"]["evidence"]):
        blob = clean_path(d / f"e{i:02d}.png").read_bytes()
        require(digest(blob) == e["sha256"], "Snapshot changed")
        images.append(blob)
    return images
