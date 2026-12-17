"""Astra Review 0.2. Local stdio MCP and the same tools as one-shot JSON calls."""

import argparse
import json
import os
import re
import sys
import threading
import time
from pathlib import Path
from typing import Any, Literal

from mcp.server.fastmcp import FastMCP
from pydantic import ValidationError, validate_call

import adapter
import blender
import humanoid
import workflow as w
from common import ID, Box, Mode, Scope, Text, load_json, require

server = FastMCP("Astra Review 0.2", log_level="ERROR")
TOOLS = {}


def tool(fn):
    TOOLS[fn.__name__] = validate_call(fn)
    server.tool()(fn)
    return fn


@tool
def doctor() -> dict[str, Any]:
    """Check local versions, ChatGPT auth classification, isolation and capabilities. No inference."""
    return adapter.doctor()


@tool
def audit_humanoid_video(
    candidate: str,
    region: humanoid.Region = "eyes",
    asset: str | None = None,
    baseline_asset: str | None = None,
) -> dict[str, Any]:
    """Decode local silent inbox MP4 and check pose/view coverage. Optional name.mp4.audit.json binds 0-based labels to MP4 and inbox assets. No upload or visual verdict."""
    return humanoid.audit(candidate, region, asset, baseline_asset)


@tool
def measure_eye_outline(mask: str) -> dict[str, Any]:
    """Local one-eye depth mask PNG. 0=other, 128=iris, 255=sclera. Locate lower/corner contour bends and detached islands for manual video checks."""
    return humanoid.measure(mask)


@tool
def prepare_review(
    candidate: str,
    goal: Text,
    kind: Literal[
        "orbit", "rig", "motion", "detail", "clothing", "three", "face", "hands", "body"
    ] = "motion",
    baseline: str | None = None,
    target_ids: list[ID] | None = None,
    notes: str = "",
    preserve: list[Text] | None = None,
    reference: str | None = None,
    measurements: dict[ID, float] | None = None,
    mode: Mode = "review_only",
    scope: Scope | None = None,
    crop: Box | None = None,
    protected_box: Box | None = None,
    tolerance: float = 2,
    effort: Literal["low", "medium", "high"] = "medium",
    transport: Literal["cli", "video_api"] = "cli",
    character_style: Literal["anime", "realistic", "unspecified"] = "unspecified",
    experiment: ID | None = None,
    human_region: humanoid.Region | None = None,
) -> dict[str, Any]:
    """Freeze silent inbox MP4(s), optional name.mp4.json, registered IDs and reference PNG. Optional human_region checks pose labels in name.mp4.audit.json. No upload. Boxes are x,y,width,height."""
    spec = locals().copy()
    for k in ("preserve", "target_ids"):
        spec[k] = spec[k] or []
    spec["measurements"] = measurements or {}
    require(
        len(notes) <= 1500
        and len(spec["target_ids"]) <= 80
        and len(spec["preserve"]) <= 12
        and len(spec["measurements"]) <= 48
        and 0 <= tolerance <= 255,
        "Reduce brief or set a valid tolerance",
    )
    require(
        (mode == "review_only") == (scope is None),
        "Provide measured scope only for direct_patch or hybrid",
    )
    spec["scope"] = scope.model_dump() if scope else None
    for line in [goal, notes, *spec["preserve"]]:
        require(
            not re.search(
                r"(?i)(://|[A-Z]:[\\/]|\\\\|(?:^|\s)/\w+/|sk-[a-z0-9_-]{12,}|\x60{3}|(?:^|\s)(?:powershell|cmd\.exe|python -c|import bpy)\b)",
                line,
            ),
            "Use a short description without paths, code, keys or commands",
        )
    return w.prepare(spec)


@tool
def request_astra(job_id: str, mode: Mode | None = None) -> dict[str, Any]:
    """Queue once under a local operator grant. Uses the explicitly prepared transport, default sampled PNGs. Native video needs a separate upload grant."""
    out = w.enqueue(job_id, mode)
    if out["status"] == "queued":
        w.start()
    return out


@tool
def review_status(job_id: str) -> dict[str, Any]:
    """Get local evidence IDs, status, cited frames, tickets, cumulative usage and next action."""
    return w.status(job_id)


@tool
def cancel_review(job_id: str) -> dict[str, Any]:
    """Cancel a waiting job or attempt to stop a local running CLI. Confirm remote status separately."""
    return w.cancel(job_id)


@tool
def capture_evidence(
    source: str | None = None,
    config: blender.Capture | None = None,
    job_id: str | None = None,
    window: tuple[int, int] | None = None,
    crop: Box | None = None,
) -> dict[str, Any]:
    """Render a packed blend. Use face_sweep with trajectory=diagonal for synchronized fixed and high/low views. Or extract consecutive frames by job_id and inclusive window."""
    if job_id:
        require(window and not source and not config, "Use window with job_id")
        job, _, _ = w.load(job_id)
        return w.child(
            job_id,
            {
                "window": window,
                "crop": crop or job["spec"].get("crop"),
                "mode": "review_only",
                "scope": None,
            },
            "recapture",
        )
    require(
        source and config and not window and not crop,
        "Use source and config for Blender",
    )
    return blender.capture(source, config)


@tool
def freeze_orbit(
    job_id: str,
    frame: int,
    frame_mesh: ID | None = None,
    elevation: float = 0,
    views: int = 24,
    style: Literal[
        "clay", "material", "texture", "silhouette", "wire", "normal", "final"
    ] = "clay",
    trajectory: Literal["horizontal", "diagonal"] = "horizontal",
    upper_elevation: float = 45,
    lower_elevation: float = -35,
    azimuth: float | None = None,
) -> dict[str, Any]:
    """Orbit a frozen pose or seam region. Diagonal sweeps two turns above and below it. Use 96 views for smooth playback."""
    job, _, _ = w.load(job_id)
    cap = w.verify_source(job)
    q = cap["config"]
    require(
        q["preset"] != "orbit" and q["start"] <= frame < q["start"] + q["frames"],
        "Use a frame from original motion",
    )
    require(
        8 <= views <= 96 and -90 <= elevation <= 90,
        "Use 8 to 96 views and a valid elevation",
    )
    require(not frame_mesh or frame_mesh in cap["registered"], "Unknown mesh")
    framing = cap["meta"]["framing"].copy()
    if q.get("follow"):
        trace = cap["traces"][q["follow"]]
        f = frame - q["start"]
        for i in range(3):
            framing[i] += trace[f][0][i] - trace[0][0][i]
    config = blender.Capture(
        **{
            **q,
            "start": frame,
            "frames": views,
            "preset": "orbit",
            "framing": None if frame_mesh else framing,
            "frame_mesh": frame_mesh,
            "follow": None,
            "elevation": elevation,
            "azimuth": q["azimuth"] if azimuth is None else azimuth,
            "trajectory": trajectory,
            "sweep_degrees": 360,
            "upper_elevation": upper_elevation,
            "lower_elevation": lower_elevation,
            "style": style,
            "contacts": {},
            "loop": False,
        }
    )
    return blender.capture(cap["source"], config)


@tool
def compare_revision(
    job_id: str,
    candidate: str,
    ticket_id: ID,
    measurements: dict[ID, float] | None = None,
) -> dict[str, Any]:
    """Stage an independent matched, candidate-left recheck. Request the returned job and read comparison from its status."""
    require(len(measurements or {}) <= 48, "Reduce measurements")
    return w.compare(job_id, candidate, ticket_id, measurements)


@tool
def propose_patch(job_id: str, ticket_id: ID) -> dict[str, Any]:
    """Read a bounded edit proposal. Hybrid returns one direct_patch job to request first. Never writes a scene."""
    return w.propose(job_id, ticket_id)


@tool
def apply_patch_copy(job_id: str, ticket_id: ID) -> dict[str, Any]:
    """Apply granted local Euler key to a separate copy, reopen and render. A separate revision review is required."""
    return blender.apply(job_id, ticket_id)


@tool
def resolve_patch(job_id: str, action: Literal["keep", "rollback"]) -> dict[str, Any]:
    """Select a verified copy or switch back to the hash-checked original. Never overwrite or delete assets."""
    return blender.resolve(job_id, action)


def main():
    require(os.getenv("ASTRA02_CHILD") != "1", "Recursive invocation denied")
    if len(sys.argv) == 1:

        def worker():
            while True:
                w.drain()
                time.sleep(2)

        threading.Thread(target=worker, daemon=True).start()
        server.run(transport="stdio")
        return
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("doctor")
    t = sub.add_parser("call")
    t.add_argument("tool", choices=TOOLS)
    t.add_argument("request", nargs="?", type=Path)
    g = sub.add_parser("permit")
    g.add_argument("job_id")
    g.add_argument(
        "--mode", required=True, choices=["review_only", "hybrid", "direct_patch"]
    )
    for k in ("calls", "tokens", "timeout", "edits", "recaptures"):
        g.add_argument(
            "--" + k, type=int, required=k in ("calls", "tokens", "timeout"), default=0
        )
    g.add_argument("--allow-model-service", action="store_true")
    g.add_argument("--allow-video-upload", action="store_true")
    g.add_argument("--max-upload-bytes", type=int, default=0)
    sub.add_parser("revoke").add_argument("job_id")
    sub.add_parser("status").add_argument("job_id")
    sub.add_parser("request").add_argument("job_id")
    sub.add_parser("drain")
    a = p.parse_args()
    if a.cmd == "doctor":
        out = doctor()
    elif a.cmd == "status":
        out = w.status(a.job_id)
    elif a.cmd == "permit":
        require(
            a.allow_model_service or adapter.fake(),
            "Operator must authorize external processing",
        )
        out = w.permit(
            a.job_id,
            a.calls,
            a.tokens,
            a.timeout,
            a.mode,
            a.edits,
            a.recaptures,
            a.max_upload_bytes if a.allow_video_upload else 0,
        )
    elif a.cmd == "revoke":
        out = w.revoke(a.job_id)
    elif a.cmd == "drain":
        w.drain()
        out = {"drained": True}
    else:
        if a.cmd == "request":
            args = {"job_id": a.job_id}
        else:
            args = (
                load_json(a.request)
                if a.request
                else json.loads(sys.stdin.buffer.read())
            )
        if a.cmd == "request" or a.tool == "request_astra":
            out = w.enqueue(args["job_id"], args.get("mode"))
            if out["status"] == "queued":
                w.drain()
            out = w.status(args["job_id"])
        else:
            out = TOOLS[a.tool](**args)
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except ValidationError as exc:
        sys.exit(str(exc.errors(include_input=False, include_url=False)))
    except (OSError, ValueError, KeyError) as e:
        sys.exit(str(e))
