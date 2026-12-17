"""Use real FFmpeg timestamps but no network, models or credentials."""

import json
import sys
from pathlib import Path

import pytest
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from test_system import movie

import common
import humanoid
import reviewer
import workflow


@pytest.fixture(autouse=True)
def fixture(tmp_path, monkeypatch):
    monkeypatch.setenv("ASTRA02_ROOT", str(tmp_path))
    monkeypatch.setenv("ASTRA02_TEST", "fixture")


def labelled(region="eyes"):
    candidate = movie(vfr=True)
    src = common.inbox() / candidate
    asset = common.inbox() / "model.glb"
    asset.write_bytes(b"local-test")
    path = common.inbox() / (candidate + ".audit.json")
    values = {
        "asset_sha256": common.hashfile(asset),
        "video_sha256": common.hashfile(src),
        "marks": [
            {"index": i, "pose": p, "yaw": y or 0, "elevation": e or 0}
            for i, (_, p, y, e) in enumerate(humanoid.requests(region))
        ],
    }
    common.write(path, values)
    return candidate, asset, path, values


@pytest.mark.parametrize("region", ["face", "eyes", "hands", "body"])
def test_pose_contacts(region):
    name, asset, path, values = labelled(region)
    args = {"candidate": name, "asset": asset.name, "region": region}
    check = reviewer.TOOLS["audit_humanoid_video"]
    got = check(**args)
    assert got["labels"] == "present" and got["visual_decision"] == "unverified"
    assert not got["missing"] and got["native_video"] == "not_run"
    assert len(got["frames"]) == len(values["marks"])
    assert all(
        common.hashfile(common.root() / got["folder"] / s["file"]) == s["sha256"]
        for s in got["frames"]
    )
    values["marks"].pop(2)
    common.write(path, values)
    assert check(**args)["missing"][0]["check"] == "right_view"
    asset.write_bytes(b"a different build")
    with pytest.raises(ValueError, match="stale asset"):
        check(**args)


def test_mismatched_labels_and_source():
    n, _asset, path, data = labelled()
    check = reviewer.TOOLS["audit_humanoid_video"]
    for bad in [0, 999]:
        data["marks"][1]["index"] = bad
        common.write(path, data)
        with pytest.raises(ValueError, match="Duplicate or out-of-range"):
            check(candidate=n)
    data["video_sha256"] = "2" * 64
    common.write(path, data)
    with pytest.raises(ValueError, match="Stale audit track"):
        check(candidate=n)
    with pytest.raises(ValueError):
        check(candidate="../broken.mp4")
    path.unlink()
    res = check(candidate=n)
    assert len(res["frames"]) == 3 and res["labels"] == "incomplete"


def test_strict_acceptance_needs_observations():
    n, _asset, _path, _data = labelled()
    result = reviewer.TOOLS["prepare_review"](
        candidate=n, kind="face", human_region="eyes", goal="both corners"
    )
    job, _, _ = workflow.load(result["job_id"])
    brief = job["brief"]
    req = brief["human_coverage"]["required"]
    assert req["front"]["frame"] == 41 and req["overhead"]["frame"] == 44
    ok = {
        "decision": "accept_sample",
        "comparison": "unknown",
        "inspected": [e["id"] for e in brief["evidence"]],
        "tickets": [],
        "capture_requests": [],
        "unverified": [],
    }
    with pytest.raises(ValueError, match="Missing human"):
        common.validate(brief, json.dumps(ok))
    full = [{"id": name, "frame": x["frame"]} for name, x in req.items()]
    ok["inspected"] = list(req)
    brief.update(method="video_read", evidence=full)
    assert common.validate(brief, json.dumps(ok))["decision"] == "accept_sample"
    ok["inspected"].remove("overhead")
    with pytest.raises(ValueError, match="Missing human"):
        common.validate(brief, json.dumps(ok))


def test_mask_outline_and_island():
    img = Image.new("L", (284, 158))
    draw = ImageDraw.Draw(img)
    draw.ellipse((15, 16, 261, 140), 255)
    draw.ellipse((110, 28, 222, 130), 128)
    path = common.inbox() / "eye.png"
    img.save(path)
    measure = reviewer.TOOLS["measure_eye_outline"]
    ref = measure(mask=path.name)
    draw.polygon([(121, 137), (134, 154), (143, 136)], fill=255)
    draw.rectangle((4, 4, 6, 7), 255)
    img.save(path)
    issue = measure(mask=path.name)
    assert issue["islands_px"] == [12]
    assert issue["outline"]["lower"]["peak_px"] > ref["outline"]["lower"]["peak_px"] + 6
    assert issue["iris_px"] == ref["iris_px"]
    draw.point((0, 0), 255)
    img.save(path)
    with pytest.raises(ValueError, match="boundary"):
        measure(mask=path.name)
