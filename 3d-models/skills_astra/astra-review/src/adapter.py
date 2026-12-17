"""Codex subprocess boundary. Never forward a parent shell, config, API key or a raw log."""

import json
import os
import re
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import native_video
from common import (
    CRITIC,
    KIT,
    MODEL,
    binary,
    digest,
    dump,
    env,
    require,
    rules,
    schema,
    validate,
    version,
    write,
)

FLAGS = [
    "--ignore-user-config",
    "--skip-git-repo-check",
    "--ephemeral",
    "--json",
    "--output-schema",
    "--image",
    "--sandbox",
    "--output-last-message",
]
OFF = [
    "apps",
    "plugins",
    "hooks",
    "shell_tool",
    "unified_exec",
    "multi_agent_v2",
    "code_mode",
    "code_mode_host",
    "computer_use",
    "browser_use",
    "view_image",
    "image_generation",
    "memories",
]


def fake():
    return os.getenv("ASTRA02_TEST") == "fixture"


def cli_env():
    e = env()
    if os.getenv("ASTRA02_CODEX_HOME"):
        e["CODEX_HOME"] = os.environ["ASTRA02_CODEX_HOME"]
    return e


def home_clean():
    home = Path(cli_env().get("CODEX_HOME", Path.home() / ".codex"))
    return home.is_absolute() and not any(
        (home / n).exists() for n in ["AGENTS.md", "AGENTS.override.md", "hooks.json"]
    )


def cli():
    if fake():
        return [sys.executable, "-I", str(KIT / "tests/fake_cli.py")]
    c = binary("codex")
    require(c, "Codex CLI missing")
    # No user-controlled arguments ever go to a batch shim. Paths, options and IDs are internal.
    if c.lower().endswith((".cmd", ".bat")):
        require(not re.search(r"[&|<>^%!()]", c), "Use codex.exe or a simple shim path")
    return [c]


def probe(argv, environment=None):
    try:
        p = subprocess.run(
            argv,
            check=False,
            env=environment or cli_env(),
            capture_output=True,
            stdin=subprocess.DEVNULL,
            timeout=12,
        )
        return p.returncode, (p.stdout + p.stderr).decode("utf8", "replace")
    except (OSError, TypeError, subprocess.TimeoutExpired):
        return -1, ""


def auth(command, environment=None):
    rc, out = probe([*command, "login", "status"], environment)
    if not rc and out.strip() == "Logged in using ChatGPT":
        return "chatgpt"
    if "api key" in out.lower():
        return "api_key"
    return "unknown"


def check():
    command = cli()
    rc, helptext = probe([*command, "exec", "--help"])
    missing = [flag for flag in FLAGS if flag not in helptext]
    login = auth(command)
    blocks = []
    if rc or missing:
        blocks.append("unsupported CLI flags")
    if login != "chatgpt":
        blocks.append("ChatGPT login unconfirmed")
    if not fake() and not home_clean():
        blocks.append(
            "Global instructions or hooks present. Select a clean ChatGPT CLI home with ASTRA02_CODEX_HOME."
        )
    return {
        "login": login,
        "missing_flags": missing,
        "blocked": blocks,
        "video_flag": "--video" in helptext,
    }


def doctor():
    data = {
        "model": MODEL,
        "availability": "unknown",
        "backend": "fixture" if fake() else "codex",
        "api_enabled": native_video.enabled(),
        "native_video": "unverified",
        "media": "sampled_frames",
        "default_grant": 0,
        "default_edit": False,
        "isolation": "read-only, no user config, no shell/MCP/hooks, dedicated working directory; not OS isolation",
    }
    for name in ("codex", "ffmpeg", "ffprobe", "blender"):
        try:
            cmd = cli() if name == "codex" else [binary(name)]
        except ValueError:
            cmd = []
        rc, s = (
            probe([*cmd, "-version" if name.startswith("ff") else "--version"])
            if cmd and cmd[0]
            else (-1, "")
        )
        data[name] = s.splitlines()[0][:96] if not rc and s else "missing"
    if data["codex"] != "missing":
        data.update(check())
        if os.getenv("ASTRA02_CODEX_HOME"):
            data["host_login"] = auth(cli(), env())
    else:
        data["blocked"] = ["Codex missing"]
    return data


def command(effort, images):
    cmd = [
        *cli(),
        "-a",
        "never",
        "exec",
        "-m",
        MODEL,
        "--sandbox",
        "read-only",
        "--ignore-user-config",
        "--skip-git-repo-check",
        "--ephemeral",
        "--json",
        "--output-schema",
        "verdict.schema.json",
        "-o",
        "verdict.json",
    ]
    for k, v in [
        ("model_provider", "openai"),
        ("forced_login_method", "chatgpt"),
        ("web_search", "disabled"),
        ("model_reasoning_effort", effort),
        ("project_doc_max_bytes", 0),
        ("skills.include_instructions", False),
        ("mcp_servers", {}),
        ("agents.enabled", False),
        ("features.fast_mode", False),
        ("features.ultrafast_mode", False),
    ]:
        cmd += ["-c", k + "=" + dump(v)]
    for feature in OFF:
        cmd += ["--disable", feature]
    for i in range(images):
        cmd += ["-i", f"e{i:02d}.png"]
    return cmd + ["-"]


def prompt(job):
    if "video" in job:
        return native_video.prompt(job)
    return (rules(job["edit"]) + "\nDATA_JSON\n" + dump(job["brief"])).encode()


def account(data):
    names = ["input_tokens", "cached_input_tokens", "output_tokens"]
    counts = [0, 0, 0]
    n = started = 0
    complete = True
    unsafe = False
    failed = False
    for line in data.splitlines():
        try:
            e = json.loads(line)
            kind = e["type"]
            if kind == "turn.started":
                started += 1
            if kind == "turn.completed":
                nums = [e["usage"][k] for k in names]
                if not all(type(i) == int and i >= 0 for i in nums) or nums[1] > nums[0]:
                    raise ValueError()
                counts = [a + b for a, b in zip(counts, nums)]
                n += 1
            if kind in ("turn.failed", "error"):
                failed = True
            if kind.startswith("item.") and e["item"]["type"] not in (
                "agent_message",
                "reasoning",
                "plan",
            ):
                unsafe = True
            if e.get("model", MODEL) != MODEL:
                unsafe = True
        except (KeyError, TypeError, ValueError, AttributeError):
            complete = False
    return (
        {
            "known": dict(zip(names, counts)),
            "complete": bool(n and n == started and complete and not failed),
            "turns": n,
        },
        unsafe,
        failed,
    )


def stop(p):
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/PID", str(p.pid), "/T", "/F"],
            check=False,
            capture_output=True,
            timeout=10,
        )
    else:
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
    if p.poll() is None:
        p.kill()


def run_cli(job, images, timeout, cancel):
    require(job["version"] == version(job["edit"]), "Review rules changed")
    sending = prompt(job)
    require(digest(sending) == job["prompt_hash"], "Prompt changed")
    with tempfile.TemporaryDirectory(prefix="astra02-") as d:
        work = Path(d)
        require(
            not any(
                (p / n).exists()
                for p in work.parents
                for n in (
                    "AGENTS.md",
                    "AGENTS.override.md",
                    ".codex/config.toml",
                    ".mcp.json",
                    ".git",
                )
            ),
            "Unsafe working directory ancestry",
        )
        skill = work / ".agents/skills/astra-visual-critic/SKILL.md"
        skill.parent.mkdir(parents=True)
        skill.write_bytes(CRITIC.read_bytes())
        require(skill.read_bytes() == CRITIC.read_bytes(), "Critic inaccessible")
        write(work / "verdict.schema.json", schema(job["edit"]))
        sent = []
        for i, (ev, blob) in enumerate(zip(job["brief"]["evidence"], images, strict=True)):
            require(digest(blob) == ev["sha256"], "Image changed")
            (work / f"e{i:02d}.png").write_bytes(blob)
            sent.append(ev["id"])
        require(sent and not cancel(), "Cancelled before send")
        p = subprocess.Popen(
            command(job["effort"], len(sent)),
            cwd=work,
            env=cli_env(),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            start_new_session=os.name != "nt",
        )
        limit = time.monotonic() + timeout
        why = None
        while True:
            try:
                stdout, stderr = p.communicate(sending, timeout=0.25)
                break
            except subprocess.TimeoutExpired:
                sending = None
                if cancel() or time.monotonic() > limit:
                    why = "cancelled" if cancel() else "timeout"
                    stop(p)
                    stdout, stderr = p.communicate(timeout=10)
                    break
        usage, unsafe, failed = account(stdout)
        result = {"usage": usage, "delivered": sent, "exit_code": p.returncode, "remote": "unknown"}
        if why or p.returncode or unsafe or failed:
            low = stderr.lower() + stdout.lower()
            reason = (
                "tool_or_model"
                if unsafe
                else (
                    "auth"
                    if any(k in low for k in (b"401", b"unauthorized", b"login"))
                    else "quota"
                    if any(k in low for k in (b"429", b"quota", b"usage limit"))
                    else "cli_error"
                )
            )
            return dict(
                result,
                status="cancelled" if why == "cancelled" else "uncertain",
                reason=why or reason,
            )
        try:
            f = work / "verdict.json"
            require(f.stat().st_size <= 64000 and not f.is_symlink(), "Invalid verdict")
            report = validate(job["brief"], f.read_bytes())
        except (ValueError, OSError):
            return dict(result, status="unverified", reason="invalid verdict")
        result.update(
            report=report, cited=report["inspected"], remote="fixture" if fake() else "completed"
        )
        if report["decision"] == "unverified" or not usage["complete"]:
            return dict(
                result, status="unverified", reason="incomplete usage or inconclusive verdict"
            )
        return dict(result, status="reviewed")
