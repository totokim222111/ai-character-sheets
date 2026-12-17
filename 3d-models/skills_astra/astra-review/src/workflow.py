"""Single-flight durable work queue. Grants are local operator actions, never MCP tools."""

import json
import math
import sqlite3
import subprocess
import tempfile
import threading
import time
from contextlib import contextmanager
from pathlib import Path

import adapter
import evidence
import native_video
from common import (
    MODEL,
    SRC,
    digest,
    dump,
    hashfile,
    jobdir,
    key,
    load_json,
    local,
    require,
    state,
    version,
    write,
)


@contextmanager
def db():
    c = sqlite3.connect(
        state() / ("fixture.sqlite" if adapter.fake() else "reviews.sqlite"), timeout=20
    )
    c.row_factory = sqlite3.Row
    try:
        c.execute("BEGIN IMMEDIATE")
        c.execute("""CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, family TEXT, data TEXT, status TEXT,
                     result TEXT, queued REAL, deadline REAL, cost INTEGER DEFAULT 0, stop INTEGER DEFAULT 0,
                     patch TEXT, hybrid TEXT)""")
        c.execute("""CREATE TABLE IF NOT EXISTS grants(family TEXT PRIMARY KEY, calls INTEGER, tokens INTEGER,
                     timeout INTEGER, mode TEXT, edits INTEGER, recaptures INTEGER, disabled INTEGER DEFAULT 0)""")
        c.execute(
            "UPDATE jobs SET status='uncertain', result=? WHERE status='running' AND deadline<?",
            (dump({"reason": "lease expired", "remote": "unknown"}), time.time()),
        )
        c.execute(
            "UPDATE jobs SET status='cancelled',cost=0,result=? WHERE status='queued' AND deadline<?",
            (dump({"reason": "queue expired", "remote": "not_sent"}), time.time()),
        )
        c.execute(
            "CREATE TABLE IF NOT EXISTS video_limits(family TEXT PRIMARY KEY,max_bytes INTEGER)"
        )
        yield c
        c.commit()
    finally:
        c.close()


def row(c, j):
    x = c.execute("SELECT * FROM jobs WHERE id=?", (j,)).fetchone()
    require(x, "Unknown review ID")
    return x


def load(j):
    with db() as c:
        x = row(c, j)
        return json.loads(x["data"]), x["status"], json.loads(x["result"] or "null")


def prepare(spec, parent=None, purpose="diagnosis"):
    with tempfile.TemporaryDirectory(dir=state()) as d:
        tmp = Path(d)
        job = evidence.stage(tmp, spec)
        job.update(
            spec=spec,
            purpose=purpose,
            mode=spec["mode"],
            effort=spec["effort"],
            parent=parent,
            model=MODEL,
            version=version(job["edit"]),
            speed="standard",
            backend="fixture" if adapter.fake() else "codex",
        )
        if spec.get("transport") == "video_api":
            native_video.stage(job, tmp)
            job["backend"] = "video_api"
        prompt = adapter.prompt(job)
        job["prompt_hash"] = digest(prompt)
        job["message_bytes"] = len(prompt)
        job["image_bytes"] = sum(e["bytes"] for e in job["brief"]["evidence"])
        job["estimate"] = math.ceil(
            len(prompt) / 2
            + sum(
                300 + e["width"] * e["height"] / 550 for e in job["brief"]["evidence"]
            )
            + 5000
        )
        identity = {
            k: v for k, v in job.items() if k not in ("spec", "files", "capture")
        }
        identity["conditions"] = {
            k: v
            for k, v in spec.items()
            if k not in ("candidate", "baseline", "reference")
        }
        identity["hashes"] = [f["sha256"] for f in job["files"]]
        if job.get("capture"):
            # A frozen pose can render identically after unrelated morph edits.
            # Recaptures must reopen the Blender file that produced this review.
            identity["source_sha"] = job["capture"]["source_sha"]
        j = key(identity)
        with db() as c:
            family = row(c, parent)["family"] if parent else j
            old = c.execute("SELECT * FROM jobs WHERE id=?", (j,)).fetchone()
            if not old:
                dest = jobdir(j)
                for path in tmp.iterdir():
                    with (dest / path.name).open("xb") as f:
                        f.write(path.read_bytes())
                write(dest / "manifest.json", job)
                c.execute(
                    "INSERT INTO jobs(id,family,data,status) VALUES(?,?,?,'prepared')",
                    (j, family, dump(job)),
                )
            elif old["status"] == "prepared":
                # Renames preserve identical content. Bind the most recent verified inbox name.
                manifest = tmp / "manifest.json"
                write(manifest, job)
                manifest.replace(jobdir(j) / "manifest.json")
                c.execute("UPDATE jobs SET data=? WHERE id=?", (dump(job), j))
        return status(j)


def permit(j, calls, tokens, timeout, mode, edits=0, recaptures=0, upload_bytes=0):
    require(
        1 <= calls <= 20
        and 1 <= tokens <= 2000000
        and 1 <= timeout <= 1800
        and 0 <= edits <= 2
        and 0 <= recaptures <= calls,
        "Invalid budget",
    )
    with db() as c:
        r = row(c, j)
        job = json.loads(r["data"])
        require(
            j == r["family"] and job["mode"] == mode and r["status"] == "prepared",
            "Grant only the original matching prepared job",
        )
        require(
            (mode != "review_only" or edits == 0) and (mode != "hybrid" or edits <= 1),
            "Mode cannot edit",
        )
        if "video" in job:
            require(
                native_video.enabled()
                and job["video"]["bytes"] <= upload_bytes <= 256 * 1024**2,
                "Separate video API flag, key and byte limit required",
            )
            c.execute(
                "INSERT OR REPLACE INTO video_limits VALUES(?,?)", (j, upload_bytes)
            )
        else:
            require(not upload_bytes, "Cannot change CLI transport")
        c.execute(
            "INSERT OR REPLACE INTO grants VALUES(?,?,?,?,?,?,?,0)",
            (j, calls, tokens, timeout, mode, edits, recaptures),
        )
    return status(j)


def locked_budget(c, f):
    grant = c.execute(
        "SELECT * FROM grants WHERE family=? AND disabled=0", (f,)
    ).fetchone()
    if not grant:
        return {
            "remaining": 0,
            "token_room": 0,
            "timeout": 0,
            "edits": 0,
            "recaptures": 0,
        }
    rows = c.execute(
        "SELECT data,cost FROM jobs WHERE family=? AND cost>0", (f,)
    ).fetchall()
    tasks = [json.loads(x["data"]) for x in rows]
    return {
        "remaining": max(0, grant["calls"] - len(tasks)),
        "token_room": max(0, grant["tokens"] - sum(x["cost"] for x in rows)),
        "timeout": grant["timeout"],
        "edits": max(0, grant["edits"] - sum(j["edit"] for j in tasks)),
        "recaptures": max(
            0, grant["recaptures"] - sum(j["purpose"] == "recapture" for j in tasks)
        ),
    }


def usage(c, f):
    known = {"input_tokens": 0, "cached_input_tokens": 0, "output_tokens": 0}
    missing = []
    rows = c.execute(
        "SELECT id,result FROM jobs WHERE family=? AND cost>0", (f,)
    ).fetchall()
    for r in rows:
        u = json.loads(r["result"] or "{}").get("usage", {})
        for k in known:
            known[k] += u.get("known", {}).get(k, 0)
        if not u.get("complete"):
            missing.append(r["id"])
    api = "video" in json.loads(row(c, f)["data"])
    rates = load_json(SRC / "rates.json")
    i, k, o = known.values()
    credit = (
        (i - k) * rates["input"] + k * rates["cached"] + o * rates["output"]
    ) / 1e6
    return {
        "attempts": len(rows),
        "known": known,
        "missing": missing,
        "raw_tokens": None if missing else i + o,
        "estimated_standard_credits": None if missing or api else credit,
        "billing": "video_api_separate" if api else "codex",
        "rate_date": rates["as_of"],
        "simulation": adapter.fake(),
    }


def status(j):
    with db() as c:
        r = row(c, j)
        f = r["family"]
        job = json.loads(r["data"])
        data = json.loads(r["result"] or "null")
        budget = locked_budget(c, f)
        cumulative = usage(c, f)
        patch = json.loads(r["patch"] or "null")
    b = job["brief"]
    samples = [
        {
            k: v
            for k, v in e.items()
            if k
            in ("id", "frame", "pts", "role", "width", "height", "azimuth", "elevation")
        }
        for e in b["evidence"]
    ]
    report = (data or {}).get("report", {})
    decision = report.get("decision")
    next_step = {
        "prepared": "check grant then request_astra",
        "queued": "poll",
        "running": "poll",
        "uncertain": "reconcile locally; do not retry",
        "unverified": "inspect missing evidence or usage",
        "cancelled": "check remote processing",
        "failed": "inspect preflight",
    }.get(r["status"], decision)
    comparison = "unknown"
    if r["status"] == "reviewed" and b["pair"]:
        if job["guard"] and not job["guard"]["passed"] or decision == "rollback":
            comparison = "worse"
        elif job["guard"] and job["guard"].get("needs_observation"):
            comparison = "unknown"
            next_step = "inspect new seam candidates"
        elif job.get("identical_samples"):
            comparison = "unchanged"
        elif decision in ("accept_sample", "revise"):
            comparison = report["comparison"]
        if comparison == "worse":
            next_step = "rollback"
    return {
        "job_id": j,
        "family": f,
        "status": r["status"],
        "mode": job["mode"],
        "backend": job["backend"],
        "purpose": job["purpose"],
        "parent": job["parent"],
        "ticket_id": job["spec"].get("ticket_id"),
        "request": {
            "goal": b["goal"],
            "kind": b["kind"],
            "character_style": b.get("character_style", "unspecified"),
            "target_ids": b["target_ids"],
            "preserve": b["preserve"],
            "method": b["method"],
            "samples": samples,
            "pose_frame": (b["metadata"] or {}).get("pose_frame"),
            "trajectory": ((b["metadata"] or {}).get("sweep") or {}).get("trajectory"),
            "media": b["media"],
            "scope": job["scope"],
            "hashes": [x["sha256"] for x in job["files"]],
        },
        "message_bytes": job["message_bytes"],
        "image_bytes": job["image_bytes"],
        "estimate_tokens": job["estimate"],
        "result": data,
        "comparison": comparison,
        "guard": job["guard"],
        "budget": budget,
        "remaining": budget["remaining"],
        "usage": cumulative,
        "patch": patch,
        "api_enabled": bool(job.get("video") and native_video.enabled()),
        "video_upload_bytes": job.get("video", {}).get("bytes", 0),
        "next_action": next_step,
    }


def enqueue(j, mode=None):
    with db() as c:
        r = row(c, j)
        job = json.loads(r["data"])
        require(not mode or mode == job["mode"], "Mode not granted")
        if r["status"] == "prepared":
            budget = locked_budget(c, r["family"])
            require(
                budget["remaining"] and budget["token_room"] >= job["estimate"],
                "Local grant missing or exhausted",
            )
            require(
                not job["edit"]
                or (
                    budget["edits"] > 0
                    and budget["remaining"] >= 2
                    and budget["token_room"] >= 2 * job["estimate"]
                ),
                "Reserve an edit and independent verification",
            )
            if "video" in job:
                grant = c.execute(
                    "SELECT max_bytes FROM video_limits WHERE family=?", (r["family"],)
                ).fetchone()
                used = (
                    c.execute(
                        "SELECT sum(json_extract(data,'$.video.bytes')) FROM jobs WHERE family=? AND cost>0",
                        (r["family"],),
                    ).fetchone()[0]
                    or 0
                )
                require(
                    native_video.enabled()
                    and grant
                    and used + job["video"]["bytes"] <= grant["max_bytes"],
                    "Video disabled or upload limit",
                )
            elif not adapter.fake():
                reasons = adapter.check()["blocked"]
                require(not reasons, " ".join(reasons))
            require(
                job["purpose"] != "recapture" or budget["recaptures"] > 0,
                "No recapture budget",
            )
            if job["purpose"] == "revision":
                count = c.execute(
                    "SELECT count(*) FROM jobs WHERE family=? AND cost>0 AND json_extract(data,'$.purpose')='revision'",
                    (r["family"],),
                ).fetchone()[0]
                require(count < 2, "Two revision limit")
            now = time.time()
            c.execute(
                "UPDATE jobs SET status='queued',queued=?,deadline=?,cost=? WHERE id=?",
                (now, now + budget["timeout"], job["estimate"], j),
            )
    return status(j)


def cancelled(j):
    with db() as c:
        r = row(c, j)
        return bool(r["stop"] or r["status"] != "running")


def cancel(j):
    with db() as c:
        r = row(c, j)
        if r["status"] in ("prepared", "queued"):
            c.execute(
                "UPDATE jobs SET status='cancelled',result=?,cost=0 WHERE id=?",
                (dump({"remote": "not_sent"}), j),
            )
        if r["status"] == "running":
            c.execute("UPDATE jobs SET stop=1 WHERE id=?", (j,))
    return dict(
        status(j),
        cancellation_requested=r["status"] in ("prepared", "queued", "running"),
    )


def revoke(f):
    with db() as c:
        c.execute("UPDATE grants SET disabled=1 WHERE family=?", (f,))
        c.execute(
            "UPDATE jobs SET status='cancelled',cost=0,result=? WHERE family=? AND status='queued'",
            (dump({"remote": "not_sent"}), f),
        )
        c.execute("UPDATE jobs SET stop=1 WHERE family=? AND status='running'", (f,))
    return status(f)


def once():
    with db() as c:
        if c.execute("SELECT 1 FROM jobs WHERE status='running'").fetchone():
            return False
        r = c.execute(
            "SELECT * FROM jobs WHERE status='queued' ORDER BY queued LIMIT 1"
        ).fetchone()
        if not r:
            return False
        j = r["id"]
        job = json.loads(r["data"])
        budget = locked_budget(c, r["family"])
        timeout = budget["timeout"]
        c.execute(
            "UPDATE jobs SET status='running',deadline=? WHERE id=?",
            (time.time() + timeout + 65, j),
        )
    started = time.monotonic()
    launched = False
    try:
        if "video" in job:
            require(native_video.enabled(), "Video disabled")
        else:
            check = adapter.check()
            require(not check["blocked"], " ".join(check["blocked"]))
        images = evidence.verify(job, jobdir(j))
        if job["capture"]:
            verify_source(job)
        require(not cancelled(j), "Cancelled")
        launched = True
        if "video" in job:
            result = native_video.submit(
                job, jobdir(j), images, timeout, lambda: cancelled(j)
            )
        else:
            result = adapter.run_cli(job, images, timeout, lambda: cancelled(j))
    except (
        ValueError,
        OSError,
        KeyError,
        RuntimeError,
        subprocess.SubprocessError,
    ) as exc:
        result = {
            "status": "uncertain" if launched else "failed",
            "remote": "unknown" if launched else "not_sent",
            "reason": str(exc)
            if type(exc) == ValueError
            and len(str(exc)) < 180
            and not any(ch in str(exc) for ch in "/\\")
            else type(exc).__name__,
        }
    result["elapsed_s"] = round(time.monotonic() - started, 3)
    with db() as c:
        r = row(c, j)
        if r["stop"]:
            result.update(status="cancelled", reason="cancel requested")
        u = result.get("usage", {}).get("known", {})
        cost = (
            max(job["estimate"], u.get("input_tokens", 0) + u.get("output_tokens", 0))
            if launched
            else 0
        )
        if r["status"] == "running":
            c.execute(
                "UPDATE jobs SET status=?,result=?,cost=? WHERE id=?",
                (result["status"], dump(result), cost, j),
            )
    return True


def drain():
    while once():
        pass


def start():
    threading.Thread(target=drain, daemon=True).start()


def verify_source(job):
    cap = job["capture"]
    require(
        cap and hashfile(local(cap["source"], ".blend", 256)) == cap["source_sha"],
        "Original blend changed",
    )
    return cap


def child(j, updates, purpose):
    job, s, result = load(j)
    require(
        s == "reviewed" and result["report"]["decision"] in ("revise", "recapture"),
        "No confirmed open review",
    )
    evidence.verify(job, jobdir(j))
    spec = {**job["spec"], **updates}
    return prepare(spec, j, purpose)


def compare(j, candidate, ticket_id, measurements):
    job, s, result = load(j)
    require(
        s == "reviewed" and result["report"]["decision"] == "revise", "No open ticket"
    )
    t = next((t for t in result["report"]["tickets"] if t["id"] == ticket_id), None)
    require(t, "Unknown ticket")
    old = job["spec"]
    target = t["frames"]
    window = target if target[1] - target[0] < 7 else None
    if (
        old.get("human_region")
        or job["brief"]["kind"] == "orbit"
        or (job["brief"]["metadata"] or {}).get("preset") == "orbit"
    ):
        window = None
    if window:
        first = (job["brief"]["metadata"] or {}).get("start", 1)
        window = [
            max(first, window[0] - 1),
            min(first + len(job["timeline"]) - 1, window[1] + 1),
        ]
    return child(
        j,
        {
            "candidate": candidate,
            "baseline": old["candidate"],
            "mode": "review_only",
            "scope": None,
            "window": window,
            "notes": "",
            "measurements": measurements or {},
            "ticket_id": ticket_id,
            "preserve": list(dict.fromkeys(old["preserve"] + t["preserve"])),
        },
        "revision",
    )


def propose(j, ticket_id):
    job, s, result = load(j)
    require(
        s == "reviewed" and job["scope"] and result["report"]["decision"] == "revise",
        "Needs measured scope and verified diagnosis",
    )
    verify_source(job)
    t = next((t for t in result["report"]["tickets"] if t["id"] == ticket_id), None)
    scope = job["scope"]
    require(
        t
        and scope["target"] in t["target_ids"]
        and t["frames"][0] <= scope["frame"] <= t["frames"][1]
        and any(
            e["id"] in t["evidence_ids"] and e.get("frame") == scope["frame"]
            for e in job["brief"]["evidence"]
        ),
        "Target or time mismatch",
    )
    if job["mode"] == "hybrid":
        require(
            t["measured"] and len(result["report"]["tickets"]) == 1,
            "Need one measured defect",
        )
        with db() as c:
            r = row(c, j)
            can = locked_budget(c, r["family"])
            require(
                r["hybrid"] or (can["edits"] and can["remaining"] >= 2),
                "Reserve edit and independent retest",
            )
        follow = child(j, {"mode": "direct_patch"}, "hybrid_edit")
        with db() as c:
            c.execute("UPDATE jobs SET hybrid=? WHERE id=?", (follow["job_id"], j))
        return follow
    edit = result["report"].get("edit")
    require(edit and edit["ticket_id"] == ticket_id, "No authorized edit in response")
    return dict(
        job_id=j,
        scope=scope,
        **edit,
        route="bounded_spec",
        applies_to="separate copy",
        original_write=False,
    )
