"""Opt-in hosted video_read adapter. No user CLI credential or v0.1 grant is usable here."""

import base64
import os
import re
import time
from fractions import Fraction

import httpx

from common import (
    MODEL,
    clean_path,
    digest,
    dump,
    hashfile,
    require,
    rules,
    run,
    schema,
    validate,
    version,
    view_angles,
)


def enabled():
    return (
        os.getenv("ASTRA02_ALLOW_VIDEO_UPLOAD") == "1"
        and bool(os.getenv("ASTRA02_VIDEO_API_KEY"))
        and os.getenv("ASTRA02_TEST") != "fixture"
    )


def stage(job, d):
    require(not job["scope"] and job["mode"] == "review_only", "Video reviews are read-only")
    b = job["brief"]
    source = d / "candidate.mp4"
    if b["pair"]:
        source = d / "pair.mp4"
        args = ["-nostdin", "-loglevel", "error"]
        for name in ("candidate.mp4", "baseline.mp4"):
            args += ["-protocol_whitelist", "file", "-f", "mov", "-i", d / name]
        run(
            "ffmpeg",
            [
                *args,
                "-filter_complex",
                "[0:v][1:v]hstack=inputs=2:shortest=1",
                "-fps_mode",
                "passthrough",
                "-map_metadata",
                "-1",
                "-c:v",
                "libx264",
                "-crf",
                "15",
                "-pix_fmt",
                "yuv420p",
                "-an",
                source,
            ],
        )
    ref = next((e for e in b["evidence"] if e["role"] == "reference"), None)
    size = source.stat().st_size + (ref["bytes"] if ref else 0)
    require(size <= 64 * 1024**2, "Reduce video size")
    job["video"] = {
        "file": source.name,
        "sha256": hashfile(source),
        "bytes": size,
        "reference": bool(ref),
    }
    b["method"] = "video_read"
    b["requested_window"] = job["spec"].get("window")


def timeline(job):
    b = job["brief"]
    first = (b["metadata"] or {}).get("start", 1)
    ticks = job["timeline"]
    scale = Fraction(b["media"]["time_base"])
    return [
        {
            "id": f"v{i}",
            "frame": first + i,
            "seconds": round(float((t - ticks[0]) * scale), 7),
            **view_angles(b["metadata"], i),
        }
        for i, t in enumerate(ticks)
    ]


def prompt(job):
    b = {**job["brief"], "evidence": timeline(job)}
    txt = (
        rules(False)
        + """
영상 모드에서는 첨부 MP4를 video_read로 반드시 읽는다. evidence는 인덱스이며 실제로 받은 프레임만 inspected와 티켓에 인용한다.
영상 시작·중간·끝에서 전체 흐름을 본 뒤 표정 극점, 거리 초과 시점과 앞뒤를 원본 fps의 짧은 구간으로 추가 관찰한다. 요청 구간이 있으면 그 구간을 우선한다. 모호하면 한 가지 재촬영을 요청한다. 파일명과 계측값만으로 육안 관찰을 주장하지 않는다.
"""
    )
    return (txt + "\nDATA_JSON\n" + dump(b)).encode()


def parse(res, job):
    raw = res.get("usage") or {}
    nums = (
        raw.get("input_tokens"),
        (raw.get("input_tokens_details") or {}).get("cached_tokens"),
        raw.get("output_tokens"),
    )
    good = all(type(n) == int and n >= 0 for n in nums) and nums[1] <= nums[0]
    usage = {
        "known": dict(zip(["input_tokens", "cached_input_tokens", "output_tokens"], nums))
        if good
        else {},
        "complete": good,
    }
    out = {
        "status": "unverified",
        "usage": usage,
        "remote": "completed",
        "reason": "unknown video coverage",
        "read_log": [],
        "delivered": [],
    }
    if res.get("status") != "completed" or res.get("model") != MODEL:
        return out
    items = res.get("output", [])
    calls = {
        e["call_id"]: e
        for e in items
        if e.get("type") == "video_read_call"
        and e.get("call_id")
        and e.get("status", "completed") == "completed"
    }
    if not calls:
        return out
    media = timeline(job)
    seen = {}
    missing = set(calls)
    for e in items:
        cid = e.get("call_id")
        if e.get("type") != "video_read_call_output" or cid not in calls:
            continue
        payload = e.get("output")
        if (
            not isinstance(payload, dict)
            or not payload.get("frames")
            or e.get("status", "completed") != "completed"
        ):
            continue
        timestamps = []
        for frame in payload["frames"]:
            t = frame.get("timestamp_seconds")
            if type(t) not in (float, int) or not 0 <= t < float(job["brief"]["media"]["duration"]):
                return out
            nearest = min(media, key=lambda s: abs(s["seconds"] - t))
            seen[nearest["id"]] = nearest
            timestamps.append(t)
        missing.discard(cid)
        out["read_log"].append(
            {
                "start": calls[cid].get("start_seconds"),
                "end": calls[cid].get("end_seconds"),
                "returned_times_s": timestamps,
            }
        )
    out["delivered"] = list(seen)
    if missing or not seen:
        return out
    raw_text = "".join(
        p["text"]
        for item in items
        if item.get("type") == "message"
        for p in item.get("content", [])
        if p.get("type") == "output_text"
    )
    try:
        # Validation uses only frames the service actually returned. Accepting a sample
        # need not enumerate hundreds of surrounding frames, but must cite the scan.
        view = {**job["brief"], "evidence": list(seen.values())}
        verdict = validate(view, raw_text)
        if verdict["decision"] == "accept_sample":
            cited = [seen[x]["frame"] for x in verdict["inspected"]]
            first, last = job["brief"]["requested_window"] or (
                media[0]["frame"],
                media[-1]["frame"],
            )
            require(
                min(cited) <= first + (last - first) * 0.25
                and max(cited) >= last - (last - first) * 0.25,
                "Insufficient coverage",
            )
            sweep = (view["metadata"] or {}).get("sweep") or {}
            if sweep.get("trajectory") == "diagonal" and not view["requested_window"]:
                angles = [seen[x]["elevation"] for x in verdict["inspected"]]
                require(min(angles) < 0 < max(angles), "Missing upper or lower observations")
            cap = job["capture"] or {}
            require(
                all(x in cited for x in cap.get("candidates", [])[:3] if first <= x <= last),
                "Uninspected local candidates",
            )
    except (ValueError, KeyError):
        out["reason"] = "invalid verdict or insufficient temporal or angular coverage"
        return out
    out.update(report=verdict, cited=verdict["inspected"])
    if good and verdict["decision"] != "unverified":
        out.update(status="reviewed", reason=None)
    return out


def submit(job, d, images, timeout, cancel, transport=None):
    require(
        enabled()
        or (isinstance(transport, httpx.MockTransport) and os.getenv("ASTRA02_TEST") == "fixture"),
        "Dedicated video API disabled",
    )
    require(
        job["version"] == version(False) and digest(prompt(job)) == job["prompt_hash"],
        "Video instructions changed",
    )
    video = job["video"]
    data = clean_path(d / video["file"]).read_bytes()
    require(digest(data) == video["sha256"], "Video changed")
    require(not cancel(), "Cancelled before upload")
    limit = time.monotonic() + timeout
    result = {"status": "uncertain", "remote": "unknown", "reason": "video API incomplete"}
    secret = "mock" if transport else os.environ["ASTRA02_VIDEO_API_KEY"]
    with httpx.Client(
        base_url="https://api.openai.com/v1/",
        headers={"Authorization": "Bearer " + secret},
        timeout=timeout,
        follow_redirects=False,
        trust_env=False,
        transport=transport,
    ) as client:
        fid = None
        try:
            response = client.post(
                "files",
                data={"purpose": "user_data"},
                files={"file": ("review.mp4", data, "video/mp4")},
            )
            candidate = response.raise_for_status().json()["id"]
            require(re.fullmatch(r"file-[A-Za-z0-9_-]+", candidate), "Invalid file ID")
            fid = candidate
            if cancel() or time.monotonic() >= limit:
                return result
            inputs = [{"type": "input_video_reference", "execution": "server", "file_id": fid}]
            if video["reference"]:
                inputs.append(
                    {
                        "type": "input_image",
                        "image_url": "data:image/png;base64,"
                        + base64.b64encode(images[0]).decode("ascii"),
                    }
                )
            inputs.append({"type": "input_text", "text": prompt(job).decode()})
            body = {
                "model": MODEL,
                "store": False,
                "max_output_tokens": 5000,
                "reasoning": {"effort": job["effort"]},
                "tools": [{"type": "video_read", "execution": "server"}],
                "input": [{"role": "user", "content": inputs}],
                "text": {
                    "format": {
                        "type": "json_schema",
                        "name": "verdict",
                        "strict": True,
                        "schema": schema(False),
                    }
                },
            }
            response = client.post("responses", json=body, timeout=max(1, limit - time.monotonic()))
            result = parse(response.raise_for_status().json(), job)
        except (httpx.HTTPError, KeyError, ValueError, TypeError, AttributeError):
            result["reason"] = "video API or payload error"
        finally:
            if fid:
                try:
                    deleted = (
                        client.delete("files/" + fid, timeout=10)
                        .raise_for_status()
                        .json()
                        .get("deleted")
                    )
                except (httpx.HTTPError, ValueError, AttributeError):
                    deleted = False
                result["remote_delete_unconfirmed"] = [] if deleted else [fid]
    return result
