"""Local policy, file boundaries, strict wire contracts. No credentials or v0.1 flags."""

import hashlib
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

SRC = Path(__file__).resolve().parent
KIT = SRC.parent
CRITIC = KIT / ".agents/skills/astra-visual-critic/SKILL.md"
MODEL = "gpt-6.3-astra"
Mode = Literal["review_only", "direct_patch", "hybrid"]
ID = Annotated[
    str, StringConstraints(pattern=r"^[\w .:+()\-]{1,96}$", strip_whitespace=True)
]
Text = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=700)
]
Box = tuple[int, int, int, int]


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def dump(x):
    return json.dumps(
        x, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    )


def digest(b):
    return hashlib.sha256(b).hexdigest()


def hashfile(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def key(x):
    return digest(dump(x).encode())


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, x):
    path.write_text(dump(x), encoding="utf-8")


def root():
    return Path(os.getenv("ASTRA02_ROOT", KIT)).absolute()


def clean_path(path):
    for p in [path, *path.parents]:
        require(
            not p.is_symlink()
            and not getattr(p, "is_junction", lambda: False)()
            and not (
                os.name == "nt"
                and p.exists()
                and p.stat(follow_symlinks=False).st_file_attributes & 1024
            ),
            "Links and reparse points are forbidden",
        )
    return path


def folder(parent, name):
    p = clean_path(parent / name)
    p.mkdir(mode=0o700, parents=True, exist_ok=True)
    return p


def state():
    return folder(root(), ".runtime")


def inbox():
    return folder(root(), "inbox")


def jobdir(j):
    require(re.fullmatch("[a-f0-9]{64}", j), "Invalid job ID")
    return folder(folder(state(), "jobs"), j)


def local(name, suffix, max_mb=32):
    require(
        re.fullmatch(r"[\w][\w .()-]{0,136}", name)
        and name.lower().endswith(suffix)
        and name.split(".")[0].upper()
        not in [
            "AUX",
            "PRN",
            "NUL",
            "CON",
            *[f"{s}{i}" for s in ("LPT", "COM") for i in range(10)],
        ],
        "Use a plain inbox filename",
    )
    p = clean_path(inbox() / name)
    require(
        p.is_file()
        and p.resolve().parent == inbox().resolve()
        and 0 < p.stat().st_size <= max_mb * 1024**2
        and p.stat().st_nlink == 1,
        "Missing, linked or oversized inbox file",
    )
    return p


def binary(name):
    if name == "blender":
        override = os.getenv("BLENDER_EXE")
        if override:
            return override if Path(override).is_file() else None
        for base in [Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Blender Foundation"] if os.name == "nt" else []:
            hits = sorted(Path(base).glob("blender*/blender.exe"))
            if hits:
                return str(hits[-1])
    return shutil.which(name)


def env():
    keep = [
        "SYSTEMROOT",
        "WINDIR",
        "SYSTEMDRIVE",
        "COMSPEC",
        "PATHEXT",
        "PATH",
        "TEMP",
        "TMP",
        "USERPROFILE",
        "HOME",
        "LOCALAPPDATA",
        "APPDATA",
        "PROGRAMFILES",
        "PROGRAMDATA",
        "CODEX_HOME",
        "LANG",
        "LC_ALL",
    ]
    return {
        **{k: v for k, v in os.environ.items() if k.upper() in keep},
        "PYTHONUTF8": "1",
        "ASTRA02_CHILD": "1",
    }


def run(name, args, timeout=45):
    exe = binary(name)
    require(exe, "Missing " + name)
    try:
        p = subprocess.run(
            [exe, *map(str, args)],
            check=False,
            stdin=subprocess.DEVNULL,
            capture_output=True,
            env=env(),
            timeout=timeout,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise ValueError(name + " unavailable or timed out") from None
    require(
        not p.returncode, name + " failed, check source format and requested preset"
    )
    return p.stdout


class Model(BaseModel):
    model_config = ConfigDict(
        extra="forbid", str_strip_whitespace=True, str_min_length=1, allow_inf_nan=False
    )


class Ticket(Model):
    id: ID
    priority: Literal["blocker", "major", "minor"]
    evidence_ids: list[ID] = Field(min_length=1, max_length=12)
    target_ids: list[ID]
    frames: list[int] = Field(min_length=2, max_length=2)
    observed: Text
    measured: Text | None
    hypothesis: Text
    diagnostic: Text
    change_if_confirmed: Text
    preserve: list[Text] = Field(min_length=1, max_length=10)
    retest: Text


class Verdict(Model):
    decision: Literal["accept_sample", "revise", "recapture", "rollback", "unverified"]
    comparison: Literal["improved", "unchanged", "worse", "unknown"]
    inspected: list[ID]
    tickets: list[Ticket] = Field(max_length=3)
    capture_requests: list[Text] = Field(max_length=1)
    unverified: list[Text] = Field(max_length=12)


class Change(Model):
    ticket_id: ID
    value: float


class EditVerdict(Verdict):
    edit: Change | None


class Scope(Model):
    target: ID
    path: Literal["rotation_euler"]
    axis: Literal[0, 1, 2]
    frame: int
    old: float
    minimum: float = Field(ge=-6.284)
    maximum: float = Field(le=6.284)
    unit: Literal["rad"]
    space: Literal["local"]
    sha256: str = Field(pattern=r"^[a-f0-9]{64}$")
    neighbor_tolerance: float = Field(ge=0, le=0.5)


class Sweep(Model):
    start: float
    step: float
    elevation: float
    trajectory: Literal["horizontal", "diagonal"] = "horizontal"
    elevations: list[Annotated[float, Field(ge=-85, le=85)]] | None = Field(
        default=None, min_length=16, max_length=180
    )


def view_angles(meta, index):
    sweep = (meta or {}).get("sweep")
    if not sweep:
        return {}
    pitches = sweep.get("elevations")
    return {
        "azimuth": sweep["start"] + sweep["step"] * index,
        "elevation": pitches[index] if pitches else sweep["elevation"],
    }


class Meta(Model):
    start: int = 1
    camera: ID
    matrix: list[float] = Field(min_length=16, max_length=16)
    units: ID
    axes: ID
    pose: ID
    rig: ID
    action: ID
    seed: int
    lighting: ID
    version: ID
    view_hash: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")
    framing: list[float] | None = Field(default=None, min_length=4, max_length=4)
    projection: ID = "ortho"
    sweep: Sweep | None = None
    preset: Literal["orbit", "motion", "detail", "face_sweep"] = "motion"
    # Pose frame stays fixed during an orbit.
    pose_frame: int | None = None


def schema(edit=False):
    model = EditVerdict if edit else Verdict

    def simple(o):
        if isinstance(o, list):
            return [simple(v) for v in o]
        if not isinstance(o, dict):
            return o
        return {
            k: simple(v)
            for k, v in o.items()
            if k
            not in (
                "title",
                "minLength",
                "maxLength",
                "pattern",
                "minItems",
                "maxItems",
            )
        }

    return simple(model.model_json_schema())


def rules(edit):
    text = CRITIC.read_text(encoding="utf-8").split("---", 2)[2].strip()
    if edit:
        text += "\n" + (SRC / "edit-contract.md").read_text(encoding="utf-8")
    return text


def version(edit):
    return key([rules(edit), schema(edit), "0.2.0"])


def validate(brief, raw):
    scope = brief.get("edit_scope")
    v = (EditVerdict if scope else Verdict).model_validate_json(raw, strict=True)
    ev = {s["id"]: s["frame"] for s in brief["evidence"] if "frame" in s}
    require(ev and set(v.inspected) <= ev.keys(), "Missing or unknown evidence")
    require(v.inspected or v.decision in ("recapture", "unverified"), "No observation")
    require(
        (v.decision in ("revise", "rollback")) == bool(v.tickets),
        "Inconsistent tickets",
    )
    require(
        (v.decision == "recapture") == bool(v.capture_requests),
        "Inconsistent recapture",
    )
    require(
        brief["pair"] or (v.decision != "rollback" and v.comparison == "unknown"),
        "No baseline",
    )
    if v.decision == "rollback":
        require(v.comparison == "worse", "No reported regression")
    if v.decision == "accept_sample":
        require(
            (brief.get("method") == "video_read" or set(v.inspected) == ev.keys())
            and v.comparison != "worse",
            "Incomplete acceptance",
        )
        coverage = brief.get("human_coverage")
        if coverage:
            needed = {x["frame"] for x in coverage["required"].values()}
            observed = {ev[i] for i in v.inspected}
            require(
                needed and not coverage["missing"] and needed <= observed,
                "Missing human views or poses",
            )
    require(len({t.id for t in v.tickets}) == len(v.tickets), "Duplicate tickets")
    for t in v.tickets:
        require(set(t.target_ids) <= set(brief["target_ids"]), "Unregistered target")
        require(
            set(t.evidence_ids) <= set(v.inspected),
            "Evidence was not cited as observed",
        )
        lo, hi = t.frames
        require(
            min(ev.values()) <= lo <= hi <= max(ev.values())
            and all(lo <= ev[e] <= hi for e in t.evidence_ids),
            "Frame outside evidence",
        )
    if scope and v.edit:
        t = next((t for t in v.tickets if t.id == v.edit.ticket_id), None)
        require(
            v.decision == "revise"
            and t
            and t.measured
            and scope["target"] in t.target_ids
            and scope["frame"] in [ev[e] for e in t.evidence_ids]
            and scope["minimum"] <= v.edit.value <= scope["maximum"]
            and abs(v.edit.value - scope["old"]) > 1e-6,
            "Unauthorized edit",
        )
    return v.model_dump()
