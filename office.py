#!/usr/bin/env python3
"""Agent Office v2.0 — Visual Command Center, GPU Saturation War Mode, Memory Physics Engine & AI COO for Local AI.

Usage:
    python office.py                    # Monitor THIS machine (macOS / Windows / Linux)
    python office.py --ssh my-mac       # Monitor a remote Mac Studio / Linux GPU host over SSH
    python office.py --demo             # Launch interactive demo mode (4 hardware presets)
    python office.py --install-hooks    # Install non-blocking Claude Code white-box hooks
    python office.py --uninstall-hooks  # Remove Claude Code hooks cleanly
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import queue
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from agent_office import __version__
from agent_office.advisor import compute_capacity, run_coo_advice
from agent_office.collector import collect_local_snapshot, shutdown_collectors
from agent_office.config import ConfigStore
from agent_office.history import HistoryStore
from agent_office.hooks import install_claude_hooks, parse_claude_hook_event, uninstall_claude_hooks
from agent_office.physics import KV_BYTES, MODEL_CATALOG, QUANT_BITS, simulate_model_fit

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
MODEL_ID_RE = re.compile(r"^[A-Za-z0-9._:/@-]{1,120}$")


def safe_unload_local_model(engine: str, model_id: str) -> Tuple[bool, str]:
    """Safely unload a local Ollama or LM Studio model via strict argument list (no shell)."""
    eng = str(engine or "").lower().strip()
    mid = str(model_id or "").strip()
    if eng not in ("ollama", "lmstudio"):
        return False, "Unsupported engine (only ollama / lmstudio allowed)"
    if not MODEL_ID_RE.match(mid) or mid.startswith("-"):
        return False, "Invalid model identifier"

    kwargs: Dict[str, Any] = {"capture_output": True, "timeout": 15}
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)

    if eng == "ollama":
        bin_path = shutil.which("ollama")
        if not bin_path:
            return False, "ollama CLI not found on PATH"
        res = subprocess.run([bin_path, "stop", mid], **kwargs)
    else:
        lms_bin = shutil.which("lms") or str(Path.home() / ".lmstudio" / "bin" / ("lms.exe" if os.name == "nt" else "lms"))
        if not Path(lms_bin).exists():
            return False, "lms CLI not found"
        res = subprocess.run([lms_bin, "unload", mid], **kwargs)

    if res.returncode == 0:
        return True, f"Unloaded {mid} via {eng}"
    err = (res.stderr or res.stdout or b"").decode("utf-8", "replace").strip()[:160]
    return False, err or f"{eng} exited with code {res.returncode}"


class OfficeRuntime:
    def __init__(self, args: argparse.Namespace, root: Optional[Path] = None) -> None:
        base_root = Path(root) if root is not None else ROOT
        self.args = args
        self.store = ConfigStore(base_root)
        self.history = HistoryStore(base_root / "office_history.db")
        self.stop = threading.Event()
        self.wake = threading.Event()
        self.lock = threading.Lock()
        self.snapshot: Optional[Dict[str, Any]] = None
        self.error: str = ""
        self.webhook_agents: Dict[str, Dict[str, Any]] = {}
        self.adv_lock = threading.Lock()
        self.adv_states: Dict[str, Dict[str, Any]] = {
            "en": self._empty_adv("en"),
            "zh": self._empty_adv("zh"),
        }
        self.adv_gen: Dict[str, int] = {"en": 0, "zh": 0}
        self.last_advice_auto = 0.0

    @staticmethod
    def _empty_adv(lang: str) -> Dict[str, Any]:
        return {
            "status": "idle",
            "mode": "",
            "lang": lang,
            "model_full": "",
            "data": None,
            "at": 0,
            "elapsed": 0,
            "error": "",
        }

    def get_advice_state(self, lang: str = "en") -> Dict[str, Any]:
        norm = "zh" if str(lang).lower().startswith("zh") else "en"
        with self.adv_lock:
            return dict(self.adv_states[norm])

    def trigger_advice(self, force: bool = False, lang: str = "en") -> None:
        norm_lang = "zh" if str(lang).lower().startswith("zh") else "en"
        with self.lock:
            snap_copy = dict(self.snapshot) if self.snapshot else None
        if not snap_copy:
            return
        with self.adv_lock:
            cur = self.adv_states[norm_lang]
            if cur["status"] == "loading":
                return
            if not force and cur["data"] and time.time() - cur["at"] < 600:
                return
            self.adv_gen[norm_lang] += 1
            my_gen = self.adv_gen[norm_lang]
            self.adv_states[norm_lang] = dict(cur, status="loading", lang=norm_lang, error="")

        cfg = self.store.load()
        hist_summary = self.history.get_summary(hours=24)

        def _worker() -> None:
            res = run_coo_advice(snap_copy, cfg["ai_coo"], lang=norm_lang, history_summary=hist_summary)
            res["lang"] = norm_lang
            with self.adv_lock:
                if self.adv_gen[norm_lang] == my_gen:
                    self.adv_states[norm_lang] = res

        threading.Thread(target=_worker, daemon=True).start()

    def report_webhook(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        wid = re.sub(r"[^A-Za-z0-9_-]", "", str(payload.get("id") or ""))[:40]
        if not wid:
            raise ValueError("Missing valid 'id'")
        state = str(payload.get("state") or "busy").lower()
        if state not in ("busy", "idle", "loading", "waiting", "offline", "unknown"):
            state = "busy"
        entry = {
            "id": wid,
            "title": str(payload.get("title") or wid)[:32],
            "task": str(payload.get("task") or payload.get("detail") or "")[:100],
            "kind": str(payload.get("kind") or "bot") if payload.get("kind") in ("bot", "task", "art") else "bot",
            "state": state,
            "cpu": payload.get("cpu"),
            "mb": payload.get("mb"),
            "via": str(payload.get("via") or "Webhook")[:24],
            "ttl": max(15, min(86400, int(payload.get("ttl") or 300))),
            "at": time.time(),
        }
        with self.lock:
            self.webhook_agents[wid] = entry
            if self.snapshot and isinstance(self.snapshot.get("staff"), list):
                staff = [dict(s) for s in self.snapshot["staff"]]
                existing = next((s for s in staff if s.get("id") == wid), None)
                if existing:
                    existing["state"] = entry["state"]
                    existing["title"] = entry["title"]
                    if entry["task"]:
                        existing["detail"] = entry["task"]
                    existing["via"] = entry["via"]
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
                        "via": entry["via"],
                        "last": entry["at"],
                    })
                self.snapshot = dict(self.snapshot, staff=staff, received=time.time())
        self.wake.set()
        return entry

    def _record_and_maybe_advise(self, data: Dict[str, Any], cfg: Dict[str, Any]) -> None:
        with self.lock:
            first = self.snapshot is None
            self.snapshot = data
            self.error = ""
        try:
            cap = compute_capacity(data)
            self.history.record_snapshot(data, cap)
        except Exception:
            pass
        if first:
            self.trigger_advice(force=False, lang="zh" if cfg.get("language") == "zh" else "en")
        else:
            interval = int(cfg["ai_coo"].get("auto_interval_min") or 0)
            if interval > 0 and time.time() - self.last_advice_auto >= interval * 60:
                self.last_advice_auto = time.time()
                self.trigger_advice(force=True, lang="zh" if cfg.get("language") == "zh" else "en")

    def _run_local_loop(self) -> None:
        while not self.stop.is_set():
            try:
                cfg = self.store.load()
                with self.lock:
                    hooks = dict(self.webhook_agents)
                data = collect_local_snapshot(cfg.get("custom_agents"), hooks)
                self._record_and_maybe_advise(data, cfg)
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
                        ssh_bin, "-T", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
                        "-o", "ServerAliveInterval=5", "-o", "ServerAliveCountMax=2",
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
                    with self.lock:
                        now = time.time()
                        for wid, w in self.webhook_agents.items():
                            if now - w["at"] <= w["ttl"]:
                                existing = next((s for s in data["staff"] if s.get("id") == wid), None)
                                if existing:
                                    existing["state"] = w["state"]
                                    if w.get("task"):
                                        existing["detail"] = w["task"]
                                    existing["via"] = w.get("via") or "Webhook"
                                    existing["last"] = w["at"]
                                else:
                                    data["staff"].append({
                                        "id": wid,
                                        "title": w["title"],
                                        "detail": w["task"] or "Webhook Agent",
                                        "kind": w["kind"],
                                        "state": w["state"],
                                        "via": w.get("via") or "Webhook",
                                        "last": w["at"],
                                    })
                    self._record_and_maybe_advise(data, self.store.load())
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

        def _check_origin(self, require_json_csrf: bool = False) -> bool:
            h = self.headers.get("Host", "")
            allowed_hosts = {host_header, f"localhost:{runtime.args.port}", f"127.0.0.1:{runtime.args.port}"}
            if h not in allowed_hosts:
                self.send_error(403)
                return False
            sfs = self.headers.get("Sec-Fetch-Site", "")
            if sfs and sfs not in ("same-origin", "none"):
                self.send_error(403)
                return False
            origin = self.headers.get("Origin", "")
            if origin:
                allowed_origins = {f"http://{ah}" for ah in allowed_hosts}
                if origin not in allowed_origins:
                    self.send_error(403)
                    return False
            if require_json_csrf:
                ctype = (self.headers.get("Content-Type") or "").lower()
                if "application/json" not in ctype:
                    self.send_error(415)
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
                with runtime.lock:
                    snap_out = runtime.snapshot
                    err_out = runtime.error
                self._send_json(200, {"data": snap_out, "error": err_out, "demo": bool(runtime.args.demo)})
                return
            if path == "/api/config":
                self._send_json(200, runtime.store.public_view())
                return
            if path == "/api/history":
                hours = max(1, min(168, int(qs.get("hours", ["24"])[0] or 24)))
                self._send_json(200, runtime.history.get_summary(hours=hours))
                return
            if path == "/api/physics/catalog":
                self._send_json(200, {"models": MODEL_CATALOG, "quants": list(QUANT_BITS.keys()), "kv_quants": list(KV_BYTES.keys())})
                return
            if path == "/api/advice":
                force = qs.get("refresh", ["0"])[0] == "1"
                lang = "zh" if qs.get("lang", ["en"])[0].lower().startswith("zh") else "en"
                st = runtime.get_advice_state(lang)
                if force or (st["status"] == "idle" and runtime.snapshot):
                    runtime.trigger_advice(force=force, lang=lang)
                self._send_json(200, runtime.get_advice_state(lang))
                return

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
            if not self._check_origin(require_json_csrf=True):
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
            if parsed.path == "/api/hook/claude":
                try:
                    normalized = parse_claude_hook_event(body)
                    entry = runtime.report_webhook(normalized)
                    self._send_json(200, {"ok": True, "agent": entry})
                except Exception as exc:
                    self._send_json(400, {"ok": False, "error": str(exc)})
                return
            if parsed.path == "/api/physics/simulate":
                m = (runtime.snapshot or {}).get("machine") or {}
                cap = compute_capacity(runtime.snapshot) if runtime.snapshot else {"gpu_avail": 16.0}
                res = simulate_model_fit(
                    model_id=str(body.get("model_id") or "qwen3-8b"),
                    quant=str(body.get("quant") or "Q4_K_M"),
                    context_k=int(body.get("context_k") or 16),
                    slots=int(body.get("slots") or 2),
                    kv_quant=str(body.get("kv_quant") or "FP16"),
                    avail_vram_gb=float(body.get("avail_vram_gb") if body.get("avail_vram_gb") is not None else cap.get("gpu_avail", 16.0)),
                    chip=str(body.get("chip") or m.get("chip") or ""),
                    gpu_name=str(body.get("gpu_name") or m.get("gpu_name") or ""),
                )
                self._send_json(200, {"ok": True, "result": res})
                return
            if parsed.path == "/api/action/unload":
                if runtime.args.ssh or runtime.args.demo:
                    self._send_json(400, {"ok": False, "error": "Local unload only available in direct local mode"})
                    return
                ok, msg = safe_unload_local_model(str(body.get("engine") or ""), str(body.get("model_id") or ""))
                if ok:
                    runtime.wake.set()
                self._send_json(200 if ok else 400, {"ok": ok, "message": msg})
                return
            if parsed.path == "/api/advice":
                lang = "zh" if str(body.get("lang") or "en").lower().startswith("zh") else "en"
                runtime.trigger_advice(force=True, lang=lang)
                self._send_json(200, runtime.get_advice_state(lang))
                return

            self.send_error(404)

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser(description="Agent Office — Visual Command Center, Memory Physics & AI COO")
    parser.add_argument("--port", type=int, default=18942, help="Local web server port (default: 18942)")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--ssh", default="", help="Optional SSH host alias to monitor a remote Mac/Linux AI server")
    parser.add_argument("--demo", action="store_true", help="Launch interactive demo mode with 4 hardware presets")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser")
    parser.add_argument("--install-hooks", action="store_true", help="Install non-blocking Claude Code white-box hooks and exit")
    parser.add_argument("--uninstall-hooks", action="store_true", help="Remove Agent Office Claude Code hooks and exit")
    args = parser.parse_args()

    if args.install_hooks:
        ok, msg = install_claude_hooks(port=args.port)
        print(("✓ " if ok else "✗ ") + msg)
        return
    if args.uninstall_hooks:
        ok, msg = uninstall_claude_hooks()
        print(("✓ " if ok else "✗ ") + msg)
        return

    runtime = OfficeRuntime(args)
    runtime.start_sampler()

    host_header = f"{args.host}:{args.port}"
    url = f"http://{host_header}/" + ("?demo=1" if args.demo else "")
    server = ThreadingHTTPServer((args.host, args.port), make_handler(runtime, host_header))

    print(f"\n  Agent Office v{__version__} is live -> {url}")
    if args.ssh:
        print(f"  Mode: Remote SSH read-only probe ({args.ssh})")
    elif args.demo:
        print("  Mode: Interactive Demo (4 hardware presets + Memory Physics Lab)")
    else:
        print("  Mode: Local auto-discovery + SQLite 7-day history + White-box Claude Hooks")
    print("  Tip: Run `python office.py --install-hooks` for live Claude Code approval alerts.\n")

    if not args.no_browser:
        threading.Timer(0.45, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        runtime.stop.set()
        runtime.wake.set()
        shutdown_collectors()
        server.server_close()


if __name__ == "__main__":
    main()
