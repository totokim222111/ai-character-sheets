"""Print a local stdio configuration. Does not edit the host or read credentials."""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def config(workspace):
    return {
        "command": str(Path(sys.executable).absolute()),
        "args": ["-X", "utf8", str(ROOT / "src" / "reviewer.py")],
        "env": {"ASTRA02_ROOT": str(workspace.expanduser().absolute())},
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--format", choices=("json", "toml"), default="json")
    p.add_argument("--workspace", type=Path, default=ROOT)
    opts = p.parse_args()
    entry = config(opts.workspace)
    if opts.format == "json":
        print(
            json.dumps(
                {"mcpServers": {"astra-review": entry}}, ensure_ascii=False, indent=2
            )
        )
    else:

        def quote(s):
            return json.dumps(s, ensure_ascii=False)

        print("[mcp_servers.astra-review]")
        print("command = " + quote(entry["command"]))
        print("args = " + quote(entry["args"]))
        print("tool_timeout_sec = 600")
        print("[mcp_servers.astra-review.env]")
        print("ASTRA02_ROOT = " + quote(entry["env"]["ASTRA02_ROOT"]))


if __name__ == "__main__":
    main()
