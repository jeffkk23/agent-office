"""Claude Code / Coding Agent white-box hook bridge & one-command installer.

Allows Agent Office to see EXACTLY what a coding agent is doing ("Editing auth.ts",
"Running pytest") and raise a red approval badge the moment Claude Code blocks
waiting for human permission!
"""
from __future__ import annotations

import base64
import json
import os
import shutil
import sys
import time
from pathlib import Path
from typing import Any, Dict, Tuple


HOOK_MARKER = "agent_office_hook_bridge"


def parse_claude_hook_event(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Normalize a Claude Code hook JSON event into an Agent Office worker check-in."""
    ev = str(payload.get("hook_event_name") or payload.get("event") or "").strip()
    sid = str(payload.get("session_id") or "default")[:10]
    cwd = str(payload.get("cwd") or "")
    proj = Path(cwd).name if cwd else "Workspace"
    tool = str(payload.get("tool_name") or "")
    tool_in = payload.get("tool_input") if isinstance(payload.get("tool_input"), dict) else {}

    wid = f"claude-{sid}"
    title = f"Claude · {proj}"[:24] if proj else "Claude Code"

    if ev == "Notification":
        ntype = str(payload.get("notification_type") or "")
        msg = str(payload.get("message") or "")
        if "permission" in ntype.lower() or "approve" in msg.lower() or "waiting" in msg.lower():
            return {
                "id": wid,
                "title": title,
                "kind": "task",
                "state": "waiting",
                "task": f"Needs approval: {msg[:56]}" if msg else "Waiting for your tool approval",
                "via": "Claude Hook",
                "ttl": 900,
            }
    if ev == "PreToolUse":
        target = ""
        if tool in ("Edit", "Write", "Read", "MultiEdit"):
            fp = str(tool_in.get("file_path") or tool_in.get("path") or "")
            target = Path(fp).name if fp else ""
        elif tool == "Bash":
            target = str(tool_in.get("command") or "").strip().splitlines()[0][:36]
        action = f"{tool} {target}".strip() if tool else "Executing tool"
        return {
            "id": wid,
            "title": title,
            "kind": "task",
            "state": "busy",
            "task": action[:80],
            "via": "Claude Hook",
            "ttl": 600,
        }
    if ev in ("Stop", "SessionEnd"):
        return {
            "id": wid,
            "title": title,
            "kind": "task",
            "state": "idle",
            "task": "Turn complete — standing by",
            "via": "Claude Hook",
            "ttl": 900,
        }
    return {
        "id": wid,
        "title": title,
        "kind": "task",
        "state": "busy",
        "task": f"{ev or 'Active'} in {proj}",
        "via": "Claude Hook",
        "ttl": 600,
    }


def _hook_command(port: int) -> str:
    py = sys.executable or "python3"
    # Use Python -I (isolated mode) + silent try/except encoded as base64 so:
    # 1) No workspace file can ever shadow stdlib
    # 2) Zero shell quoting/escaping bugs across bash, zsh, and Windows cmd
    # 3) Closing Agent Office NEVER causes hook errors or non-zero exit inside Claude Code
    script = (
        "import sys,urllib.request\n"
        "try:\n"
        " d=sys.stdin.buffer.read()\n"
        f" req=urllib.request.Request('http://127.0.0.1:{port}/api/hook/claude',data=d,headers={{'Content-Type':'application/json'}})\n"
        " urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=0.45)\n"
        "except Exception:\n"
        " pass\n"
    )
    b64 = base64.b64encode(script.encode("utf-8")).decode("ascii")
    return f'"{py}" -I -c "import base64;exec(base64.b64decode(\'{b64}\')) # {HOOK_MARKER}"'


def _strip_marker_entries(arr: list) -> list:
    """Remove ONLY Agent Office's own hook sub-entries, preserving any sibling user hooks."""
    cleaned = []
    for item in arr:
        if isinstance(item, dict) and isinstance(item.get("hooks"), list):
            kept_hooks = [
                h for h in item["hooks"] if HOOK_MARKER not in json.dumps(h, ensure_ascii=False)
            ]
            if kept_hooks:
                new_item = dict(item)
                new_item["hooks"] = kept_hooks
                cleaned.append(new_item)
        elif HOOK_MARKER not in json.dumps(item, ensure_ascii=False):
            cleaned.append(item)
    return cleaned


def install_claude_hooks(port: int = 18942) -> Tuple[bool, str]:
    """Safely install read-only non-blocking Agent Office hooks into ~/.claude/settings.json."""
    settings_path = Path.home() / ".claude" / "settings.json"
    settings_path.parent.mkdir(parents=True, exist_ok=True)
    if settings_path.is_file():
        bak = settings_path.with_suffix(f".json.bak_{int(time.time())}")
        shutil.copy2(settings_path, bak)
        data = json.loads(settings_path.read_text(encoding="utf-8"))
    else:
        data = {}

    hooks = data.setdefault("hooks", {})
    cmd = _hook_command(port)
    events = ["SessionStart", "PreToolUse", "Notification", "Stop"]
    for ev in events:
        arr = hooks.setdefault(ev, [])
        hooks[ev] = _strip_marker_entries(arr)
        hooks[ev].append({"hooks": [{"type": "command", "command": cmd, "timeout": 2}]})

    settings_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    return True, f"Installed non-blocking isolated hooks for {', '.join(events)} into {settings_path}"


def uninstall_claude_hooks() -> Tuple[bool, str]:
    settings_path = Path.home() / ".claude" / "settings.json"
    if not settings_path.is_file():
        return True, "No ~/.claude/settings.json found — nothing to remove."
    data = json.loads(settings_path.read_text(encoding="utf-8"))
    hooks = data.get("hooks")
    if isinstance(hooks, dict):
        for ev, arr in list(hooks.items()):
            if isinstance(arr, list):
                hooks[ev] = _strip_marker_entries(arr)
    settings_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    return True, f"Removed Agent Office hooks from {settings_path}"
