#!/usr/bin/env python3
"""Agent Office — One-command visual command center & AI COO for local LLMs and AI agents.

Usage:
    python office.py                    # Monitor THIS machine (macOS / Windows / Linux)
    python office.py --ssh my-mac       # Monitor a remote Mac Studio / Linux GPU host over SSH
    python office.py --demo             # Launch interactive demo mode (no local models needed)
    python office.py --port 18942       # Custom local port
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import queue
import re
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional

from agent_office import __version__
from agent_office.advisor import run_coo_advice
from agent_office.collector import collect_local_snapshot
from agent_office.config import ConfigStore

ROOT = Path(__file__).resolve().parent
WEB_DIR = ROOT / "web"

MIME_TYPES = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".json": "application/json",
}

SSH_HOST_RE = re.compile(r"^[A-Za-z0-9._:@-]+$")


class OfficeRuntime:
    def __init__(self, args: argparse.Namespace) -> None:
        self.args = args
        self.store = ConfigStore(ROOT)
        self.stop = threading.Event()
        self.wake = threading.Event()
        self.lock = threading.Lock()
        self.snapshot: Optional[Dict[str, Any]] = None
        self.error: str = ""
        self.webhook_agents: Dict[str, Dict[str, Any]] = {}
        self.adv_lock = threading.Lock()
        self.adv_state: Dict[str, Any] = {
            "status": "idle",
            "mode": "",
            "model_full": "",
            "data": None,
            "at": 0,
            "elapsed": 0,
            "error": "",
        }
        self.last_advice_auto = 0.0

    def trigger_advice(self, force: bool = False, lang: str = "zh") -> None:
        with self.adv_lock:
            if self.adv_state["status"] == "loading":
                return
            if not self.snapshot:
                return
            if not force and self.adv_state["data"] and time.time() - self.adv_state["at"] < 600:
                return
            self.adv_state = dict(self.adv_state, status="loading", error="")

        snap_copy = dict(self.snapshot)
        cfg = self.store.load()

        def _worker() -> None:
            res = run_coo_advice(snap_copy, cfg["ai_coo"], lang=lang)
            with self.adv_lock:
                self.adv_state = res

        threading.Thread(target=_worker, daemon=True).start()

    def report_webhook(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        wid = re.sub(r"[^A-Za-z0-9_-]", "", str(payload.get("id") or ""))[:40]
        if not wid:
            raise ValueError("Missing valid 'id'")
        state = str(payload.get("state") or "busy").lower()
        if state not in ("busy", "idle", "loading", "offline", "unknown"):
            state = "busy"
        entry = {
            "id": wid,
            "title": str(payload.get("title") or wid)[:32],
            "task": str(payload.get("task") or payload.get("detail") or "")[:100],
            "kind": str(payload.get("kind") or "bot") if payload.get("kind") in ("bot", "task", "art") else "bot",
            "state": state,
            "cpu": payload.get("cpu"),
            "mb": payload.get("mb"),
            "ttl": max(15, min(86400, int(payload.get("ttl") or 300))),
            "at": time.time(),
        }
        with self.lock:
            self.webhook_agents[wid] = entry
            # Immediately reflect check-in in live snapshot (sub-100ms response)
            if self.snapshot and isinstance(self.snapshot.get("staff"), list):
                staff = list(self.snapshot["staff"])
                existing = next((s for s in staff if s.get("id") == wid), None)
                if existing:
                    existing["state"] = entry["state"]
                    existing["title"] = entry["title"]
                    if entry["task"]:
                        existing["detail"] = entry["task"]
                    existing["last"] = entry["at"]
                else:
                    staff.append({
                        "id": wid,
                        "title": entry["title"],
                        "detail": entry["task"] or "Webhook Agent",
                        "kind": entry["kind"],
                        "state": entry["state"],
                        "cpu": entry["cpu"],
                        "mb": entry["mb"],
                        "via": "Webhook",
                        "last": entry["at"],
                    })
                self.snapshot = dict(self.snapshot, staff=staff, received=time.time())
        self.wake.set()
        return entry

    def _run_local_loop(self) -> None:
        while not self.stop.is_set():
            try:
                cfg = self.store.load()
                with self.lock:
                    hooks = dict(self.webhook_agents)
                data = collect_local_snapshot(cfg.get("custom_agents"), hooks)
                first = self.snapshot is None
                self.snapshot = data
                self.error = ""
                if first:
                    self.trigger_advice(force=False, lang="zh" if cfg.get("language") == "zh" else "en")
                else:
                    interval = int(cfg["ai_coo"].get("auto_interval_min") or 0)
                    if interval > 0 and time.time() - self.last_advice_auto >= interval * 60:
                        self.last_advice_auto = time.time()
                        self.trigger_advice(force=True, lang="zh" if cfg.get("language") == "zh" else "en")
            except Exception as exc:
                self.error = f"Local sampler error: {type(exc).__name__}"
            self.wake.wait(3.0)
            self.wake.clear()

    def _run_ssh_loop(self, ssh_host: str) -> None:
        if not SSH_HOST_RE.match(ssh_host):
            self.error = "Invalid SSH host name"
            return
        probe_bytes = (ROOT / "agent_office" / "remote_probe.py").read_bytes()
        probe_b64 = base64.b64encode(probe_bytes) + b"\n"
        ssh_bin = "ssh"
        if os.name == "nt" and Path(r"C:\Windows\System32\OpenSSH\ssh.exe").exists():
            ssh_bin = r"C:\Windows\System32\OpenSSH\ssh.exe"

        def _reader(proc: subprocess.Popen, q: queue.Queue) -> None:
            assert proc.stdout is not None
            for line in proc.stdout:
                if line.startswith(b"{"):
                    q.put(line)
            q.put(None)

        while not self.stop.is_set():
            proc: Optional[subprocess.Popen] = None
            try:
                kwargs: Dict[str, Any] = {
                    "stdin": subprocess.PIPE,
                    "stdout": subprocess.PIPE,
                    "stderr": subprocess.DEVNULL,
                }
                if os.name == "nt":
                    kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
                proc = subprocess.Popen(
                    [
                        ssh_bin,
                        "-T",
                        "-o",
                        "BatchMode=yes",
                        "-o",
                        "ConnectTimeout=8",
                        "-o",
                        "ServerAliveInterval=5",
                        "-o",
                        "ServerAliveCountMax=2",
                        ssh_host,
                        "python3 -u -c 'import sys,base64;exec(base64.b64decode(sys.stdin.readline()))'",
                    ],
                    **kwargs,
                )
                q: queue.Queue = queue.Queue()
                threading.Thread(target=_reader, args=(proc, q), daemon=True).start()
                assert proc.stdin is not None
                proc.stdin.write(probe_b64)
                while not self.stop.is_set():
                    proc.stdin.write(b"go\n")
                    proc.stdin.flush()
                    raw = q.get(timeout=18)
                    if raw is None:
                        raise ConnectionError("SSH stream ended")
                    data = json.loads(raw.decode("utf-8", "replace"))
                    if "error" in data:
                        raise ValueError(data["error"])
                    data["received"] = time.time()
                    data["route"] = f"ssh:{ssh_host}"
                    # Merge local webhook agents into remote view too
                    with self.lock:
                        now = time.time()
                        for wid, w in self.webhook_agents.items():
                            if now - w["at"] <= w["ttl"]:
                                data["staff"].append(
                                    {
                                        "id": wid,
                                        "title": w["title"],
                                        "detail": w["task"] or "Webhook Agent",
                                        "kind": w["kind"],
                                        "state": w["state"],
                                        "via": "Webhook",
                                        "last": w["at"],
                                    }
                                )
                    first = self.snapshot is None
                    self.snapshot = data
                    self.error = ""
                    if first:
                        self.trigger_advice(force=False, lang="en")
                    self.wake.wait(3.0)
                    self.wake.clear()
            except Exception as exc:
                self.error = f"SSH ({ssh_host}) reconnecting: {type(exc).__name__}"
            finally:
                if proc:
                    try:
                        if proc.stdin:
                            proc.stdin.close()
                        proc.wait(1.5)
                    except Exception:
                        proc.kill()
            if not self.stop.is_set():
                self.wake.wait(4.0)
                self.wake.clear()

    def start_sampler(self) -> None:
        if self.args.demo:
            return
        target = self._run_ssh_loop if self.args.ssh else self._run_local_loop
        t_args = (self.args.ssh,) if self.args.ssh else ()
        threading.Thread(target=target, args=t_args, daemon=True).start()


def make_handler(runtime: OfficeRuntime, host_header: str):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args: Any) -> None:
            pass

        def _send_json(self, code: int, obj: Any) -> None:
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _check_origin(self) -> bool:
            h = self.headers.get("Host", "")
            if h not in (host_header, f"localhost:{runtime.args.port}", f"127.0.0.1:{runtime.args.port}"):
                self.send_error(403)
                return False
            return True

        def do_GET(self) -> None:
            if not self._check_origin():
                return
            parsed = urllib.parse.urlparse(self.path)
            path = parsed.path
            qs = urllib.parse.parse_qs(parsed.query)

            if path == "/health":
                self._send_json(200, {"ok": True, "version": __version__, "demo": bool(runtime.args.demo)})
                return
            if path == "/api/snapshot":
                if self.headers.get("X-Office") == "refresh":
                    runtime.wake.set()
                self._send_json(200, {"data": runtime.snapshot, "error": runtime.error, "demo": bool(runtime.args.demo)})
                return
            if path == "/api/config":
                self._send_json(200, runtime.store.public_view())
                return
            if path == "/api/advice":
                force = qs.get("refresh", ["0"])[0] == "1"
                lang = qs.get("lang", ["zh"])[0]
                if force or (runtime.adv_state["status"] == "idle" and runtime.snapshot):
                    runtime.trigger_advice(force=force, lang=lang)
                with runtime.adv_lock:
                    self._send_json(200, runtime.adv_state)
                return

            # Static files under web/
            rel = "index.html" if path == "/" else path.lstrip("/")
            if ".." in rel or "\\" in rel:
                self.send_error(404)
                return
            file_path = (WEB_DIR / rel).resolve()
            if not str(file_path).startswith(str(WEB_DIR.resolve())) or not file_path.is_file():
                self.send_error(404)
                return
            mime = MIME_TYPES.get(file_path.suffix.lower(), "application/octet-stream")
            body = file_path.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", f"{mime}; charset=utf-8" if mime.startswith("text/") or mime.endswith("xml") else mime)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self) -> None:
            if not self._check_origin():
                return
            parsed = urllib.parse.urlparse(self.path)
            length = min(65536, int(self.headers.get("Content-Length") or 0))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(raw.decode("utf-8", "replace"))
            except Exception:
                self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                return

            if parsed.path == "/api/config":
                runtime.store.save(body)
                self._send_json(200, {"ok": True, "config": runtime.store.public_view()})
                return
            if parsed.path == "/api/report":
                try:
                    entry = runtime.report_webhook(body)
                    self._send_json(200, {"ok": True, "agent": entry})
                except ValueError as exc:
                    self._send_json(400, {"ok": False, "error": str(exc)})
                return
            if parsed.path == "/api/advice":
                lang = str(body.get("lang") or "zh")
                runtime.trigger_advice(force=True, lang=lang)
                with runtime.adv_lock:
                    self._send_json(200, runtime.adv_state)
                return

            self.send_error(404)

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser(description="Agent Office — Visual Command Center & AI COO for Local AI")
    parser.add_argument("--port", type=int, default=18942, help="Local web server port (default: 18942)")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--ssh", default="", help="Optional SSH host alias to monitor a remote Mac/Linux AI server")
    parser.add_argument("--demo", action="store_true", help="Launch interactive demo mode with 4 hardware presets")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser")
    args = parser.parse_args()

    runtime = OfficeRuntime(args)
    runtime.start_sampler()

    host_header = f"{args.host}:{args.port}"
    url = f"http://{host_header}/" + ("?demo=1" if args.demo else "")
    server = ThreadingHTTPServer((args.host, args.port), make_handler(runtime, host_header))

    print(f"\n  Agent Office v{__version__} is live -> {url}")
    if args.ssh:
        print(f"  Mode: Remote SSH read-only probe ({args.ssh})")
    elif args.demo:
        print("  Mode: Interactive Demo (switch between 16GB / 64GB / 512GB / 4090 presets)")
    else:
        print("  Mode: Local auto-discovery (Ollama / LM Studio / Claude Code / Codex / OpenClaw / Webhook)")
    print("  Webhook check-in: POST /api/report  |  Press Ctrl+C to stop.\n")

    if not args.no_browser:
        threading.Timer(0.45, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        runtime.stop.set()
        runtime.wake.set()
        server.server_close()


if __name__ == "__main__":
    main()
