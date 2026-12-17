"""Offline subprocess with the Codex CLI wire format. No network, API or login."""

import json
import os
import sys
import time
from pathlib import Path

a = sys.argv[1:]
if "--help" in a:
    print(
        "--ignore-user-config --skip-git-repo-check --ephemeral --json --output-schema --image --sandbox --output-last-message"
    )
elif "--version" in a:
    print("fixture-0.2")
elif "login" in a:
    print("Logged in using ChatGPT")
else:
    assert a[a.index("-m") + 1] == "gpt-6.3-astra" and a[a.index("--sandbox") + 1] == "read-only"
    assert "--ignore-user-config" in a and "shell_tool" in a and "hooks" in a
    assert not any(
        k in os.environ
        for k in (
            "CODEX_API_KEY",
            "OPENAI_API_KEY",
            "ASTRA_ALLOW_UPLOAD",
            "ASTRA02_ROOT",
            "OPENAI_BASE_URL",
        )
    )
    assert Path(".agents/skills/astra-visual-critic/SKILL.md").is_file()
    rules, raw = sys.stdin.buffer.read().decode().split("\nDATA_JSON\n")
    b = json.loads(raw)
    assert a.count("-i") == len(b["evidence"]) and all(
        Path(a[i + 1]).read_bytes().startswith(b"\x89PNG") for i, v in enumerate(a) if v == "-i"
    )
    assert not any(Path().glob("*.blend")) and not any(Path().glob("*.mp4"))
    print('{"type":"turn.started"}', flush=True)
    test = b["goal"]
    if test == "slow":
        time.sleep(8)
    if test == "auth":
        sys.exit("401 unauthorized")
    if test == "quota":
        sys.exit("429")
    e = [x for x in b["evidence"] if "frame" in x]
    ids = [s["id"] for s in e]
    scope = b.get("edit_scope")
    assert bool(scope) == ("제한된 수정 명세" in rules)
    mid = next(
        (s for s in e if scope and s["frame"] == scope["frame"]),
        next((s for s in e if s["frame"] == 5), e[len(e) // 2]),
    )
    t = {
        "id": "F1",
        "priority": "major",
        "evidence_ids": [mid["id"]],
        "target_ids": b["target_ids"][:1],
        "frames": [mid["frame"]] * 2,
        "observed": "fixture",
        "measured": "fixture only",
        "hypothesis": "fixture",
        "diagnostic": "inspect",
        "change_if_confirmed": "change key",
        "preserve": ["anchor"],
        "retest": "same view",
    }
    if test == "bad_bone":
        t["target_ids"] = ["Invented"]
    if test == "bad_frame":
        t["frames"] = [99999] * 2
    if test == "bad_id":
        t["evidence_ids"] = ["missing"]
    pair = b["pair"]
    v = {
        "decision": "accept_sample" if pair else "revise",
        "comparison": "improved" if pair else "unknown",
        "tickets": [] if pair else [t],
        "capture_requests": [],
        "unverified": [],
        "inspected": ids,
    }
    if scope:
        v["edit"] = {"ticket_id": "F1", "value": (scope["maximum"] + scope["minimum"]) / 2}
    Path(a[a.index("-o") + 1]).write_text(json.dumps(v))
    if test == "malformed":
        print("{x")
    if test == "tool":
        print('{"type":"item.completed","item":{"type":"command_execution"}}')
    if test != "partial":
        print(
            '{"type":"turn.completed","usage":{"input_tokens":100,"cached_input_tokens":30,"output_tokens":20,"reasoning_output_tokens":10}}'
        )
