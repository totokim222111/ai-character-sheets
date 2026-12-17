"""Run the published example through a temporary local MCP. Never request a model."""

import argparse
import asyncio
import hashlib
import json
import os
import shutil
import struct
import tempfile
from pathlib import Path

from host_config import ROOT, config
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


def require(test, message):
    if not test:
        raise ValueError(message)


def checked(folder, record):
    path = (folder / record["path"]).resolve(strict=True)
    require(path.is_relative_to(folder), "Path outside example")
    with path.open("rb") as f:
        require(
            hashlib.file_digest(f, "sha256").hexdigest() == record["sha256"],
            "Changed " + path.name,
        )
    return path


def read_glb(path):
    with path.open("rb") as f:
        magic, version, size, len_json, tag = struct.unpack("<4sIII4s", f.read(20))
        require(
            magic == b"glTF"
            and version == 2
            and size == path.stat().st_size
            and tag == b"JSON"
            and len_json <= size - 20,
            "GLB header",
        )
        data = json.loads(f.read(len_json))
        size_bin, tag = struct.unpack("<I4s", f.read(8))
        require(size_bin + f.tell() == size and tag == b"BIN\0", "GLB payload")
        return data, f.read(size_bin)


async def verify(folder, workspace):
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf8"))
    first = checked(folder, manifest["model"])
    second = checked(folder, manifest["review"])
    model, binary = read_glb(first)
    review, animated = read_glb(second)
    require(animated.startswith(binary), "Model geometry differs from reviewed copy")
    for k in ("meshes", "nodes", "skins", "materials", "textures", "images"):
        require(model[k] == review[k], "Mismatch: " + k)
    require(len(model["skins"][0]["joints"]) == manifest["bones"], "Rig changed")
    require(
        manifest["blendshapes"]
        in [m.get("extras", {}).get("targetNames") for m in model["meshes"]],
        "Expressions changed",
    )
    require(
        [c["name"] for c in review["animations"]] == manifest["reviewClips"],
        "Clips changed",
    )
    require(not model.get("animations"), "Unexpected animation in editable model")
    inbox = workspace / "inbox"
    inbox.mkdir()
    shutil.copyfile(second, inbox / second.name)
    entry = config(workspace)
    # A new workspace has no grants, keys or jobs.
    entry["env"]["PATH"] = os.environ["PATH"]
    result = {
        "model_sha256": manifest["model"]["sha256"],
        "clips": len(review["animations"]),
    }
    async with (
        stdio_client(StdioServerParameters(**entry)) as (reader, writer),
        ClientSession(reader, writer) as client,
    ):
        await client.initialize()
        result["tool_count"] = len((await client.list_tools()).tools)

        async def call(tool, **args):
            reply = await client.call_tool(tool, args)
            require(not reply.isError, str(reply.content)[:256])
            return reply.structuredContent

        for region in ("eyes", "body"):
            record = manifest["evidence"][region]
            video = checked(folder, record["video"])
            track = checked(folder, record["track"])
            require(track.name == video.name + ".audit.json", "Sidecar name")
            for path in (video, track):
                shutil.copyfile(path, inbox / path.name)
            report = await call(
                "audit_humanoid_video",
                candidate=video.name,
                region=region,
                asset=second.name,
            )
            require(
                report["verified_files"]["asset"] == manifest["review"]["sha256"],
                "Wrong asset",
            )
            require(
                report["native_video"] == "not_run"
                and report["visual_decision"] == "unverified",
                "Unexpected visual verdict",
            )
            missing = [m["check"] for m in report["missing"]]
            require(
                missing == ([] if region == "eyes" else ["raise", "twist", "return"]),
                "Unexpected coverage",
            )
            result[region] = {
                "anchors": len(report["frames"]),
                "missing": missing,
                "visual_decision": report["visual_decision"],
            }
        for name in ["overhead-before.png", "overhead-after.png"]:
            shutil.copyfile(folder / "qa" / name, inbox / name)
            outline = await call("measure_eye_outline", mask=name)
            result[name] = outline["outline"]["lower"]
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--case-dir", type=Path, default=ROOT.parents[1] / "chatjip-chibi"
    )
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="astra-example-") as w:
        print(
            json.dumps(asyncio.run(verify(args.case_dir.resolve(), Path(w))), indent=2)
        )
