"""Plan explicit camera/pose entries or bind recorded marks to the inspected local files."""

import sys
from argparse import ArgumentParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from common import clean_path, dump, hashfile, inbox, load_json, local, require
from evidence import inspect
from humanoid import Track, requests


def asset_digest(name):
    ext = Path(name).suffix.lower()
    require(ext in (".glb", ".blend"), "Use GLB or BLEND")
    return hashfile(local(name, ext, 512))


def main():
    p = ArgumentParser()
    p.add_argument("region", choices=["eyes", "face", "body", "hands"])
    p.add_argument("--video")
    p.add_argument("--asset")
    p.add_argument("--baseline")
    p.add_argument("--marks")
    args = p.parse_args()
    if not any((args.video, args.asset, args.marks, args.baseline)):
        print(
            dump(
                [
                    {"pose": pose, "yaw": y, "elevation": e, "index": None}
                    for _, pose, y, e in requests(args.region)
                ]
            )
        )
        return
    require(
        all((args.video, args.asset, args.marks)),
        "Provide --video, --asset and --marks together",
    )
    video = local(args.video, ".mp4")
    info = inspect(video)
    record = Track.model_validate(
        {
            "video_sha256": hashfile(video),
            "asset_sha256": asset_digest(args.asset),
            "baseline_sha256": asset_digest(args.baseline) if args.baseline else None,
            "marks": load_json(local(args.marks, ".json", 1)),
        }
    )
    require(
        len({m.index for m in record.marks}) == len(record.marks)
        and all(m.index < len(info["pts"]) for m in record.marks),
        "Check mark indices",
    )
    dest = clean_path(inbox() / (args.video + ".audit.json"))
    with dest.open("x", encoding="utf8") as f:
        f.write(dump(record.model_dump()))
    print(dest.name)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
