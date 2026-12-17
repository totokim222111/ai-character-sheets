"""Repeatable local demo. Always use a new working tree under .runtime; fixture only."""

import os
import shutil
import sys
import tempfile
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(KIT / "src"))
import reviewer as r
import workflow as w
from common import dump, hashfile, inbox, jobdir, load_json, run, state, write


def demo():
    args = load_json(KIT / "examples/capture.json")
    original = inbox() / args["source"]
    run(
        "blender",
        [
            "-b",
            "--factory-startup",
            "--disable-autoexec",
            "--python-exit-code",
            "1",
            "-P",
            KIT / "tests/scene.py",
            "--",
            original,
        ],
    )
    before = hashfile(original)
    data = r.TOOLS["capture_evidence"](**args)
    scope = {
        "target": "Fin",
        "frame": 5,
        "path": "rotation_euler",
        "axis": 1,
        "unit": "rad",
        "space": "local",
        "old": 0.8,
        "minimum": -0.05,
        "maximum": 0.05,
        "sha256": before,
        "neighbor_tolerance": 0,
    }
    job = r.TOOLS["prepare_review"](
        candidate=data["candidate"],
        goal="단일 프레임 회전 확인",
        target_ids=["Fin", "Base"],
        preserve=["Base 고정"],
        protected_box=(100, 182, 56, 16),
        mode="direct_patch",
        scope=scope,
    )
    j = job["job_id"]
    w.permit(j, 2, 60000, 60, "direct_patch", 1)
    w.enqueue(j)
    w.drain()
    first = w.status(j)
    assert first["status"] == "reviewed", first
    proposal = r.propose_patch(j, "F1")
    patch = r.apply_patch_copy(j, "F1")
    rev = patch["revision"]
    w.enqueue(rev)
    w.drain()
    final = w.status(rev)
    assert final["comparison"] == "improved", final
    kept = r.resolve_patch(j, "keep")
    rollback = r.resolve_patch(j, "rollback")
    assert before == hashfile(original) == rollback["active_sha"]
    assert patch["after"] == [0] * 5 and final["usage"]["raw_tokens"] == 240
    frame = next(x for x in final["request"]["samples"] if x["frame"] == 5 and x["role"] == "full")
    shutil.copyfile(jobdir(rev) / (frame["id"] + ".png"), state() / "pair.png")
    evidence = {
        "simulation": True,
        "model_calls": 0,
        "before": before,
        "metrics": data["metrics"],
        "proposal": proposal,
        "kept": kept,
        "rollback": rollback,
        "guard": final["guard"],
        "fixture_usage": final["usage"],
    }
    write(state() / "evidence.json", evidence)
    return evidence


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    os.environ["ASTRA02_TEST"] = "fixture"
    (KIT / ".runtime").mkdir(exist_ok=True)
    os.environ["ASTRA02_ROOT"] = tempfile.mkdtemp(prefix="demo-", dir=KIT / ".runtime")
    print(state(), flush=True)
    print(dump(demo()))
