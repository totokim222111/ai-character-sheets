"""Prepare a local character workspace. Never contacts a generator or sends a job."""
from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import shutil

VIEWS = {
    "front": "Straight front, eyes and shoulders level, both sides in view.",
    "left": "True 90-degree profile, nose points to the LEFT edge of the screen.",
    "back": "Exact 180-degree rear elevation, no cheeks or eyes visible.",
    "right": "True 90-degree profile, nose points to the RIGHT edge of the screen.",
}
SHOTS = {
    "head": "Isolated complete neutral head with ears and a smooth complete skull, no hair, eyewear, jewellery, neck or shoulders. Preserve brows, eyes and closed lips. Square frame.",
    "headhair": "The same face WITH the full hairstyle, all tips and root accessories. No eyewear, earrings or outfit. For long hair only, drape it on a plain opaque grey armless mannequin. Keep every curl in frame.",
    "dressed": "Entire dressed character from crown through both soles. Strict T pose, level arms, straight fingers, parallel feet. Preserve garment openings. No handheld props.",
}
BASE = ("Create one orthographic modelling view of the same stylized 3D game asset from the attached art. "
        "Lock proportions, neutral closed mouth, vertical axis, focal scale, lighting and albedo across views. "
        "Soft diffuse studio illumination, clean volumes, no cast shadow, invented emblems, lettering, "
        "panel borders, other views, horizon, floor or baked outlines. Transparent PNG, 5% clear margin. ")


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def slug(s):
    if not re.fullmatch("[a-z][a-z0-9_-]{0,55}", s):
        raise ValueError(f"Invalid slug: {s}")
    return s


def start(a):
    from PIL import Image
    if not math.isfinite(a.height) or a.height <= 0:
        raise ValueError("Expected dressed height in metres")
    r = a.root / slug(a.id)
    refs = {"portrait": a.portrait, "sheet": a.sheet}
    for image in refs.values():
        with Image.open(image) as im:
            im.verify()
    r.mkdir(parents=True, exist_ok=False)
    for f in ("s0_source", "s1_sheets", "s2_raw", "s3_assembly", "s4_sculpt", "s5_body",
              "s6_outfit", "qa", "dist"):
        (r / f).mkdir()
    job = dict(id=a.id, name=a.name or a.id, dressed_m=a.height, face=a.face, hair=a.hair,
               outfit=a.outfit, asymmetry=a.asymmetry, sources={}, parts=SHOTS)
    for role, src in refs.items():
        p = r / "s0_source" / (role + src.suffix.lower())
        shutil.copyfile(src, p)
        job["sources"][role] = dict(path=p.relative_to(r).as_posix(), sha256=digest(p))
    save(r / "recipe.json", job)
    plan(r)


def read(r):
    job = json.loads((r / "recipe.json").read_text(encoding="utf-8-sig"))
    for source in job["sources"].values():
        p = (r / source["path"]).resolve()
        if not p.is_relative_to((r / "s0_source").resolve()) or digest(p) != source["sha256"]:
            raise ValueError("Source changed. Start a new revision or verify and update the source hash.")
    return job


def plan(r):
    job = read(r)
    output = r / "s1_sheets"
    for part, subject in job["parts"].items():
        slug(part)
        (output / part).mkdir(parents=True, exist_ok=True)
        for view, direction in VIEWS.items():
            refs = ["s0_source/" + Path(v["path"]).name for v in job["sources"].values()]
            if view != "front":
                refs.insert(0, f"s1_sheets/{part}/front.png")
            if part == "headhair":
                refs.insert(1 if view != "front" else 0, f"s1_sheets/head/{view}.png")
            traits = job["face"] if part in SHOTS else ""
            if part in ("headhair", "dressed"):
                traits += " " + job["hair"]
            if part not in ("head", "headhair"):
                traits += " " + job["outfit"]
            if part != "head":
                traits += " Preserve only the relevant asymmetries. " + job["asymmetry"]
            lock = "Rotate the approved front view as a rigid unit. Never mirror the accessory." if view != "front" else ""
            save(output / "prompts" / part / (view + ".json"), {
                "references": refs, "output": f"s1_sheets/{part}/{view}.png",
                "prompt": " ".join([BASE, direction, subject, traits, lock]).strip(),
                "transparent_background": True,
            })
    print(output / "prompts")


def check(r, part):
    from PIL import Image
    job = read(r)
    if slug(part) not in job["parts"]:
        raise ValueError("Unplanned part")
    root = r / "s1_sheets" / part
    results, errors, warnings, seen = {}, [], [], set()
    for view in VIEWS:
        p = root / (view + ".png")
        try:
            with Image.open(p) as src:
                if src.format != "PNG":
                    raise ValueError("Need PNG")
                im = src.convert("RGBA")
        except (ValueError, OSError) as e:
            errors.append(f"{view}: missing or invalid PNG ({type(e).__name__})")
            continue
        w, h = im.size
        key = hashlib.sha256(im.tobytes()).hexdigest()
        if key in seen:
            errors.append(f"{view}: duplicate image")
        seen.add(key)
        alpha = im.getchannel("A")
        box = alpha.point(lambda x: 255 if x >= 96 else 0).getbbox()
        if not box or alpha.getextrema()[0] == 255:
            errors.append(f"{view}: empty foreground or no transparent background")
        elif min(box[0], box[1], w - box[2], h - box[3]) < 1:
            errors.append(f"{view}: foreground touches canvas")
        else:
            if min(w, h) < 768:
                warnings.append(f"{view}: short edge below 768 px")
            results[view] = dict(path=p.relative_to(r).as_posix(), sha256=digest(p),
                                 size=[w, h], bbox=box, height_fraction=(box[3] - box[1]) / h)
    if len(results) == 4:
        heights = [v["height_fraction"] for v in results.values()]
        if max(heights) - min(heights) > .05:
            warnings.append("Height spread exceeds five percentage points. Match framing before upload.")
    key = hashlib.sha256("".join(v["sha256"] for v in results.values()).encode()).hexdigest()
    record = dict(part=part, views=results, errors=errors, warnings=warnings,
                  visual_checks=["profile directions", "physical side of each accessory", "same scale and pose"],
                  input_digest=key if not errors else None, sent=False)
    save(r / "qa" / (part + "-views.json"), record)
    for item in warnings + errors:
        print(item)
    if errors:
        raise SystemExit(2)
    print(part, key, "technical checks passed; confirm camera and identity visually")


def main():
    api = argparse.ArgumentParser(description=__doc__)
    cmds = api.add_subparsers(dest="command", required=True)
    p = cmds.add_parser("init")
    p.add_argument("root", type=Path)
    for name in ("id", "face", "hair", "outfit"):
        p.add_argument("--" + name, required=True)
    p.add_argument("--portrait", type=Path, required=True)
    p.add_argument("--sheet", type=Path, required=True)
    p.add_argument("--height", type=float, required=True)
    p.add_argument("--name")
    p.add_argument("--asymmetry", default="None.")
    cmds.add_parser("plan").add_argument("project", type=Path)
    q = cmds.add_parser("check")
    q.add_argument("project", type=Path)
    q.add_argument("part")
    a = api.parse_args()
    if a.command == "init":
        start(a)
    elif a.command == "plan":
        plan(a.project)
    else:
        check(a.project, a.part)


if __name__ == "__main__":
    main()
