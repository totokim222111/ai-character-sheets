import json
import shutil
import tempfile
import uuid
from pathlib import Path
from typing import Literal

from pydantic import Field

import evidence
import workflow as w
from common import (
    ID,
    SRC,
    Meta,
    Model,
    clean_path,
    dump,
    hashfile,
    inbox,
    jobdir,
    key,
    load_json,
    local,
    require,
    run,
    state,
    write,
)


class Seam(Model):
    region: ID
    source: ID
    group: ID
    surface: ID
    limit_mm: float = Field(gt=0, le=100)


class Capture(Model):
    collection: ID
    seams: list[Seam] = Field(default_factory=list, max_length=12)
    expressions: list[tuple[ID, ID]] = Field(default_factory=list, max_length=20)
    frame_mesh: ID | None = None
    follow: ID | None = None
    sweep_degrees: float = Field(default=360, ge=-360, le=360)
    trajectory: Literal["horizontal", "diagonal"] = Field(
        default="horizontal",
        description="Diagonal orbits twice with continuous pitch. Use 96+ frames for faces.",
    )
    upper_elevation: float = Field(default=45, ge=-85, le=85)
    lower_elevation: float = Field(default=-35, ge=-85, le=85)
    preset: Literal["orbit", "motion", "detail", "face_sweep"] = "orbit"
    start: int = Field(default=1, ge=-100000, le=100000)
    frames: int = Field(default=8, ge=1, le=180)
    size: int = Field(default=480, ge=128, le=960, multiple_of=2)
    azimuth: float = Field(default=0, ge=-360, le=360)
    elevation: float = Field(default=0, ge=-90, le=90)
    framing: list[float] | None = Field(default=None, min_length=4, max_length=4)
    style: Literal["clay", "material", "texture", "silhouette", "wire", "normal", "final"] = "clay"
    rig: ID = "static"
    pose: ID = "rest"
    action: ID = "still"
    version: ID = "v1"
    seed: int = Field(default=0, ge=0, le=100000)
    targets: list[ID] = Field(default_factory=list, max_length=12)
    pairs: list[tuple[ID, ID]] = Field(default_factory=list, max_length=4)
    contacts: dict[ID, tuple[int, int]] = Field(default_factory=dict, max_length=4)
    volumes: list[ID] = Field(default_factory=list, max_length=4)
    loop: bool = False
    angle_threshold: float = Field(default=25, gt=0)
    contact_threshold: float = Field(default=0.005, ge=0)
    volume_threshold: float = Field(default=0.8, gt=0, le=1)


def background(path, q, d):
    write(d / "config.json", q)
    run(
        "blender",
        [
            "-b",
            "--factory-startup",
            "--disable-autoexec",
            path,
            "--python-exit-code",
            "1",
            "-P",
            SRC / "capture.py",
            "--",
            d,
        ],
        timeout=480,
    )
    return load_json(d / "result.json")


def copy_scene(source, d):
    scene = local(source, ".blend", 256)
    sha = hashfile(scene)
    path = d / "source.blend"
    with path.open("xb") as f, scene.open("rb") as r:
        shutil.copyfileobj(r, f)
    with path.open("rb") as f:
        header = f.read(64)
    require(
        hashfile(path) == sha and not header.startswith(b"version https://git-lfs"),
        "Changed scene or LFS pointer",
    )
    return path, sha


def capture(source, config):
    q = config.model_dump(mode="json")
    require(not q["framing"] or q["framing"][3] > 0, "Orthographic width must be positive")
    require(
        set(q["volumes"] + list(q["contacts"])) <= set(q["targets"]), "Register measured targets"
    )
    require(not config.follow or config.follow in config.targets, "Register follow target")
    require(len({s.region for s in config.seams}) == len(config.seams), "Use unique seam names")
    require(
        config.preset != "face_sweep" or (config.frames >= 4 and config.sweep_degrees != 0),
        "Use 4+ frames and a nonzero sweep",
    )
    if config.trajectory == "diagonal":
        require(config.preset in ("orbit", "face_sweep"), "Diagonal requires orbit or face_sweep")
        require(
            config.frames >= 16 and config.frames % 2 == 0,
            "Diagonal requires an even number of at least 16 frames for two matching turns",
        )
        require(
            config.lower_elevation < 0 < config.upper_elevation,
            "Diagonal needs a negative lower and positive upper elevation",
        )
        require(abs(config.sweep_degrees) == 360, "Use 360 or -360 per diagonal turn")
    with tempfile.TemporaryDirectory(dir=state()) as tmp:
        d = Path(tmp)
        path, sha = copy_scene(source, d)
        data = background(path, q, d)
        require(hashfile(local(source, ".blend", 256)) == sha, "Scene changed during render")
        meta = Meta.model_validate(data["meta"]).model_dump()
        clip = d / "preview.mp4"
        run(
            "ffmpeg",
            [
                "-nostdin",
                "-v",
                "error",
                "-framerate",
                data["rate"],
                "-i",
                d / "%05d.png",
                *(
                    [
                        "-framerate",
                        data["rate"],
                        "-i",
                        d / "spin%05d.png",
                        "-filter_complex",
                        "[0:v][1:v]hstack=inputs=2:shortest=1",
                    ]
                    if config.preset == "face_sweep"
                    else []
                ),
                "-map_metadata",
                "-1",
                "-c:v",
                "libx264",
                "-crf",
                "15",
                "-pix_fmt",
                "yuv420p",
                "-an",
                "-movflags",
                "+faststart",
                clip,
            ],
        )
        require(0 < clip.stat().st_size <= 32 * 1024**2, "Reduce capture size")
        require(
            evidence.visible(evidence.extract(clip, [0])[0]),
            "Blank render: check scene lighting and framing",
        )
        name = "cap-" + uuid.uuid4().hex + ".mp4"
        out = inbox() / name
        with out.open("xb") as f:
            f.write(clip.read_bytes())
        write(inbox() / (name + ".json"), meta)
        sha_mp4 = hashfile(out)
        data.update(name=name, source=source, source_sha=sha, meta=meta, config=q, mp4_sha=sha_mp4)
        write(state() / ("capture-" + key([name, sha_mp4]) + ".json"), data)
        return {
            "evidence_id": name,
            "candidate": name,
            "source_sha": sha,
            "metadata": meta,
            "metrics": data["metrics"],
            "channels": data["channels"][:24],
            "candidates": data["candidates"][:24],
            "mp4_sha": sha_mp4,
        }


def apply(j, ticket_id):
    proposal = w.propose(j, ticket_id)
    require("value" in proposal, "Run the bounded edit review first")
    job, _, _ = w.load(j)
    cap = w.verify_source(job)
    with w.db() as c:
        r = w.row(c, j)
        require(
            not r["patch"]
            and c.execute(
                "SELECT 1 FROM grants WHERE family=? AND disabled=0 AND edits>0", (r["family"],)
            ).fetchone(),
            "Edit disabled or already attempted",
        )
        c.execute("UPDATE jobs SET patch=? WHERE id=?", (dump({"state": "applying"}), j))
    d = jobdir(j)
    patch = {"state": "rejected", "original_unchanged": False}
    try:
        path, sha = copy_scene(cap["source"], d)
        require(sha == job["scope"]["sha256"], "Original hash mismatch")
        result = background(path, proposal, d)
        output = clean_path(d / "edited.blend")
        name = "edit-" + uuid.uuid4().hex + ".blend"
        with (inbox() / name).open("xb") as f, output.open("rb") as src:
            shutil.copyfileobj(src, f)
        config = {**cap["config"], "framing": cap["meta"]["framing"], "version": "revision"}
        after = capture(name, Capture(**config))
        record = load_json(
            state() / ("capture-" + key([after["candidate"], after["mp4_sha"]]) + ".json")
        )
        sc = job["scope"]
        actual = next(
            v for v in record["channels"] if all(v[k] == sc[k] for k in ("target", "frame", "axis"))
        )
        require(actual["neighbors"] == result["after"], "Reopen changed samples")
        for target, values in cap["traces"].items():
            if target != sc["target"]:
                require(record["traces"][target] == values, "Protected target drift")
        require(after["source_sha"] == hashfile(output), "Edited copy mismatch")
        w.verify_source(job)
        revision = w.compare(j, after["candidate"], ticket_id, {})
        patch = dict(
            state="pending_independent_review",
            route="bounded_spec",
            artifact=name,
            sha256=after["source_sha"],
            candidate=after["candidate"],
            revision=revision["job_id"],
            original_unchanged=True,
            **result,
        )
    except Exception:
        patch["original_unchanged"] = (
            hashfile(local(cap["source"], ".blend", 256)) == cap["source_sha"]
        )
        raise
    finally:
        with w.db() as c:
            c.execute("UPDATE jobs SET patch=? WHERE id=?", (dump(patch), j))
    return patch


def resolve(j, action):
    job, _, _ = w.load(j)
    cap = w.verify_source(job)
    d = jobdir(j)
    with w.db() as c:
        patch = json.loads(w.row(c, j)["patch"] or "{}")
    require(
        patch.get("state") in ("pending_independent_review", "kept_copy", "rejected"),
        "No open copy",
    )
    if action == "rollback":
        require(hashfile(clean_path(d / "source.blend")) == cap["source_sha"], "Snapshot changed")
        patch.update(state="rolled_back", active=cap["source"], active_sha=cap["source_sha"])
    else:
        require(patch.get("state") == "pending_independent_review", "Not eligible for selection")
        revision = w.status(patch["revision"])
        require(
            revision["status"] == "reviewed"
            and revision["comparison"] == "improved"
            and revision["result"]["report"]["decision"] == "accept_sample",
            "Independent improvement unconfirmed",
        )
        rev_job, _, _ = w.load(patch["revision"])
        w.evidence.verify(rev_job, jobdir(patch["revision"]))
        require(
            hashfile(local(patch["artifact"], ".blend", 256)) == patch["sha256"], "Revision changed"
        )
        patch.update(state="kept_copy", active=patch["artifact"], active_sha=patch["sha256"])
    with w.db() as c:
        c.execute("UPDATE jobs SET patch=? WHERE id=?", (dump(patch), j))
    return patch
