"""Zero-dependency cross-platform local collector (macOS / Windows / Linux).

Auto-discovers:
- Hardware metrics: CPU, Activity-Monitor-accurate macOS Unified Memory, Apple Silicon GPU,
  NVIDIA GPU via nvidia-smi, Windows/Linux RAM & CPU.
- Local LLM engines: Ollama (11434), LM Studio (lms ps / 1234), llama.cpp / vLLM / MLX servers.
- AI Agents & tools: Claude Code, Codex, OpenClaw, Aider, ComfyUI, custom agents from agents.json,
  and live webhook-reported agents.
"""
from __future__ import annotations

import ctypes
import json
import os
import platform
import queue
import re
import shutil
import subprocess
import threading
import time
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


IS_MAC = platform.system() == "Darwin"
IS_WIN = platform.system() == "Windows"
IS_LINUX = platform.system() == "Linux"

_PREV_MAC_TICKS: Optional[List[int]] = None
_PREV_LIN_CPU: Optional[Tuple[int, int]] = None
_PREV_WIN_CPU: Optional[Tuple[int, int]] = None
_PREV_WIN_PROC_TICKS: Dict[int, Tuple[int, float]] = {}
_OLLAMA_TRACKER: Dict[str, Tuple[str, float]] = {}
_CPU_BRAND_CACHE: Optional[str] = None
_WIN_PS_PROC: Optional[subprocess.Popen] = None
_WIN_PS_PID: int = 0
_WIN_PS_QUEUE: Optional[queue.Queue] = None


def shutdown_collectors() -> None:
    """Cleanly terminate any persistent helper process on server exit."""
    global _WIN_PS_PROC, _WIN_PS_PID, _WIN_PS_QUEUE
    if _WIN_PS_PROC is not None:
        try:
            if _WIN_PS_PROC.stdin:
                _WIN_PS_PROC.stdin.close()
            _WIN_PS_PROC.wait(timeout=1.0)
        except Exception:
            try:
                _WIN_PS_PROC.kill()
            except Exception:
                pass
        _WIN_PS_PROC = None
        _WIN_PS_PID = 0
        _WIN_PS_QUEUE = None


def _recent_session_activity(agent_id: str, window_sec: float = 12.0) -> bool:
    """Read-only mtime check for Claude Code / Codex local session logs (never reads file contents).

    Detects streaming API activity even when local CLI CPU stays < 1%.
    """
    now = time.time()
    home = Path.home()
    roots: List[Path] = []
    if agent_id == "claude-code":
        roots = [home / ".claude" / "projects"]
    elif agent_id == "codex":
        roots = [home / ".codex" / "sessions"]
    else:
        return False

    checked = 0
    for root in roots:
        if not root.is_dir():
            continue
        try:
            # Check top-level and 2 levels deep with strict budget so sampling stays <2ms
            stack = [(root, 0)]
            while stack and checked < 120:
                cur, depth = stack.pop()
                try:
                    with os.scandir(cur) as it:
                        for entry in it:
                            checked += 1
                            if checked >= 120:
                                break
                            try:
                                st = entry.stat(follow_symlinks=False)
                            except OSError:
                                continue
                            if entry.is_file(follow_symlinks=False):
                                if entry.name.endswith(".jsonl") and (now - st.st_mtime) <= window_sec:
                                    return True
                            elif entry.is_dir(follow_symlinks=False) and depth < 3:
                                if (now - st.st_mtime) <= 86400:
                                    stack.append((Path(entry.path), depth + 1))
                except OSError:
                    continue
        except OSError:
            continue
    return False


def _run(args: List[str], timeout: float = 3.0) -> str:
    kwargs: Dict[str, Any] = {
        "timeout": timeout,
        "stderr": subprocess.DEVNULL,
    }
    if IS_WIN:
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    return subprocess.check_output(args, **kwargs).decode("utf-8", "replace")


def _http_json(url: str, timeout: float = 1.2) -> Any:
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def _nvidia_gpu() -> Optional[Dict[str, Any]]:
    if not shutil.which("nvidia-smi"):
        return None
    try:
        out = _run(
            [
                "nvidia-smi",
                "--query-gpu=name,utilization.gpu,memory.used,memory.total",
                "--format=csv,noheader,nounits",
            ],
            timeout=2.5,
        )
        gpus = []
        for ln in out.splitlines():
            parts = [p.strip() for p in ln.split(",")]
            if len(parts) >= 4:
                gpus.append(
                    (
                        parts[0],
                        float(parts[1]),
                        float(parts[2]) / 1024.0,
                        float(parts[3]) / 1024.0,
                    )
                )
        if not gpus:
            return None
        total_vram = sum(g[3] for g in gpus)
        used_vram = sum(g[2] for g in gpus)
        avg_util = round(sum(g[1] for g in gpus) / len(gpus), 1)
        name = gpus[0][0] if len(gpus) == 1 else f"{len(gpus)}x {gpus[0][0]}"
        return {
            "name": name,
            "util": avg_util,
            "vram_used": round(used_vram, 1),
            "vram_total": round(total_vram, 1),
        }
    except Exception:
        return None


def _mac_machine() -> Dict[str, Any]:
    global _PREV_MAC_TICKS, _CPU_BRAND_CACHE
    cores = os.cpu_count() or 8
    ram = float(_run(["sysctl", "-n", "hw.memsize"]).strip()) / (2**30)
    if not _CPU_BRAND_CACHE:
        try:
            _CPU_BRAND_CACHE = _run(["sysctl", "-n", "machdep.cpu.brand_string"]).strip()
        except Exception:
            _CPU_BRAND_CACHE = "Apple Silicon"

    cpu = None
    try:
        lib = ctypes.CDLL("/usr/lib/libSystem.B.dylib")
        a = (ctypes.c_uint * 4)()
        if not lib.host_statistics(lib.mach_host_self(), 3, ctypes.byref(a), ctypes.byref(ctypes.c_uint(4))):
            cur = list(a)
            if _PREV_MAC_TICKS is not None:
                d = [(x - y) % (2**32) for x, y in zip(cur, _PREV_MAC_TICKS)]
                if sum(d):
                    cpu = round(100.0 * (1.0 - d[2] / sum(d)), 1)
            _PREV_MAC_TICKS = cur
    except Exception:
        pass

    vm = _run(["vm_stat"])
    ps_m = re.search(r"page size of (\d+)", vm)
    page_size = int(ps_m.group(1)) if ps_m else 16384

    def pages(label: str) -> float:
        m = re.search(r"%s:\s+(\d+)" % re.escape(label), vm)
        return (int(m.group(1)) if m else 0) * page_size / (2**30)

    free_gb = pages("Pages free")
    wired_gb = pages("Pages wired down")
    anon_gb = pages("Anonymous pages")
    comp_gb = pages("Pages occupied by compressor")
    file_gb = pages("File-backed pages")
    active_gb = pages("Pages active")

    # Matches macOS Activity Monitor "Memory Used" = App (Anonymous) + Wired + Compressed
    used_gb = (anon_gb if anon_gb > 0 else active_gb) + wired_gb + comp_gb
    used_gb = min(ram, max(0.0, used_gb))
    avail_gb = max(0.0, ram - used_gb)

    gpu_limit = 384 if ram >= 480 else round(ram * 0.75, 1)
    gpu_safe = 355 if ram >= 480 else round(ram * 0.68, 1)

    gpu = pressure = None
    try:
        m = re.search(
            r'"Device Utilization %"=(\d+)',
            _run(["/usr/sbin/ioreg", "-r", "-d", "1", "-c", "AGXAccelerator"]),
        )
        if m:
            gpu = int(m.group(1))
    except Exception:
        pass
    try:
        pressure = int(_run(["sysctl", "-n", "kern.memorystatus_vm_pressure_level"]).strip())
    except Exception:
        pressure = 1 if avail_gb / max(ram, 1) > 0.2 else 2

    return {
        "os": "macOS",
        "unified": True,
        "cores": cores,
        "ram": round(ram, 1),
        "chip": _CPU_BRAND_CACHE,
        "cpu": cpu if cpu is not None else 0.0,
        "free": round(free_gb, 2),
        "used": round(used_gb, 1),
        "avail": round(avail_gb, 1),
        "wired": round(wired_gb, 1),
        "cached": round(file_gb, 1),
        "gpu_limit": gpu_limit,
        "gpu_safe": gpu_safe,
        "gpu": gpu,
        "gpu_name": _CPU_BRAND_CACHE + " GPU",
        "pressure": pressure,
    }


def _win_machine() -> Dict[str, Any]:
    global _PREV_WIN_CPU, _CPU_BRAND_CACHE
    cores = os.cpu_count() or 8

    # Fast native Win32 RAM + CPU ticks via ctypes (zero PowerShell overhead)
    class MEMORYSTATUSEX(ctypes.Structure):
        _fields_ = [
            ("dwLength", ctypes.c_ulong),
            ("dwMemoryLoad", ctypes.c_ulong),
            ("ullTotalPhys", ctypes.c_ulonglong),
            ("ullAvailPhys", ctypes.c_ulonglong),
            ("ullTotalPageFile", ctypes.c_ulonglong),
            ("ullAvailPageFile", ctypes.c_ulonglong),
            ("ullTotalVirtual", ctypes.c_ulonglong),
            ("ullAvailVirtual", ctypes.c_ulonglong),
            ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
        ]

    class FILETIME(ctypes.Structure):
        _fields_ = [("dwLowDateTime", ctypes.c_ulong), ("dwHighDateTime", ctypes.c_ulong)]

    mem = MEMORYSTATUSEX()
    mem.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
    ram = mem.ullTotalPhys / (2**30)
    avail_gb = mem.ullAvailPhys / (2**30)
    used_gb = max(0.0, ram - avail_gb)

    cpu = 0.0
    try:
        idle, kernel, user = FILETIME(), FILETIME(), FILETIME()
        if ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user)):
            to_i = lambda ft: (ft.dwHighDateTime << 32) | ft.dwLowDateTime
            id_v = to_i(idle)
            tot_v = to_i(kernel) + to_i(user)
            if _PREV_WIN_CPU is not None:
                di = id_v - _PREV_WIN_CPU[0]
                dt = tot_v - _PREV_WIN_CPU[1]
                if dt > 0:
                    cpu = round(max(0.0, min(100.0, 100.0 * (1.0 - di / dt))), 1)
            _PREV_WIN_CPU = (id_v, tot_v)
    except Exception:
        pass

    if not _CPU_BRAND_CACHE:
        try:
            import winreg

            with winreg.OpenKey(
                winreg.HKEY_LOCAL_MACHINE,
                r"HARDWARE\DESCRIPTION\System\CentralProcessor\0",
            ) as k:
                _CPU_BRAND_CACHE = str(winreg.QueryValueEx(k, "ProcessorNameString")[0]).strip()
        except Exception:
            _CPU_BRAND_CACHE = platform.processor() or "Windows PC"

    nv = _nvidia_gpu()
    unified = False
    if nv:
        gpu_limit = nv["vram_total"]
        gpu_safe = round(nv["vram_total"] * 0.90, 1)
        gpu_util = nv["util"]
        wired = nv["vram_used"]
        gpu_name = nv["name"]
    else:
        gpu_limit = round(ram * 0.60, 1)
        gpu_safe = round(ram * 0.50, 1)
        gpu_util = None
        wired = None
        gpu_name = "Shared System RAM"

    ratio = used_gb / max(ram, 1.0)
    pressure = 4 if ratio >= 0.92 else 2 if ratio >= 0.82 else 1

    return {
        "os": "Windows",
        "unified": unified,
        "cores": cores,
        "ram": round(ram, 1),
        "chip": _CPU_BRAND_CACHE,
        "cpu": cpu,
        "free": round(avail_gb, 2),
        "used": round(used_gb, 1),
        "avail": round(avail_gb, 1),
        "wired": wired,
        "cached": 0.0,
        "gpu_limit": gpu_limit,
        "gpu_safe": gpu_safe,
        "gpu": gpu_util,
        "gpu_name": gpu_name,
        "pressure": pressure,
    }


def _linux_machine() -> Dict[str, Any]:
    global _PREV_LIN_CPU, _CPU_BRAND_CACHE
    cores = os.cpu_count() or 8
    meminfo: Dict[str, float] = {}
    try:
        for ln in Path("/proc/meminfo").read_text().splitlines():
            if ":" in ln:
                k, v = ln.split(":", 1)
                meminfo[k.strip()] = float(v.strip().split()[0]) / (1024.0 * 1024.0)
    except Exception:
        pass
    ram = meminfo.get("MemTotal", 16.0)
    avail_gb = meminfo.get("MemAvailable", meminfo.get("MemFree", 4.0))
    cached_gb = meminfo.get("Cached", 0.0) + meminfo.get("Buffers", 0.0)
    used_gb = max(0.0, ram - avail_gb)

    cpu = 0.0
    try:
        parts = [int(x) for x in Path("/proc/stat").read_text().splitlines()[0].split()[1:8]]
        idle = parts[3] + parts[4]
        total = sum(parts)
        if _PREV_LIN_CPU is not None:
            di = idle - _PREV_LIN_CPU[0]
            dt = total - _PREV_LIN_CPU[1]
            if dt > 0:
                cpu = round(100.0 * (1.0 - di / dt), 1)
        _PREV_LIN_CPU = (idle, total)
    except Exception:
        pass

    if not _CPU_BRAND_CACHE:
        try:
            for ln in Path("/proc/cpuinfo").read_text().splitlines():
                if ln.lower().startswith("model name"):
                    _CPU_BRAND_CACHE = ln.split(":", 1)[1].strip()
                    break
        except Exception:
            pass
        _CPU_BRAND_CACHE = _CPU_BRAND_CACHE or platform.machine() or "Linux Host"

    nv = _nvidia_gpu()
    unified = nv is None
    if nv:
        gpu_limit = nv["vram_total"]
        gpu_safe = round(nv["vram_total"] * 0.90, 1)
        gpu_util = nv["util"]
        wired = nv["vram_used"]
        gpu_name = nv["name"]
    else:
        gpu_limit = round(ram * 0.65, 1)
        gpu_safe = round(ram * 0.55, 1)
        gpu_util = None
        wired = None
        gpu_name = "CPU / Shared RAM"

    ratio = used_gb / max(ram, 1.0)
    pressure = 4 if ratio >= 0.92 else 2 if ratio >= 0.82 else 1

    return {
        "os": "Linux",
        "unified": unified,
        "cores": cores,
        "ram": round(ram, 1),
        "chip": _CPU_BRAND_CACHE,
        "cpu": cpu,
        "free": round(avail_gb, 2),
        "used": round(used_gb, 1),
        "avail": round(avail_gb, 1),
        "wired": wired,
        "cached": round(cached_gb, 1),
        "gpu_limit": gpu_limit,
        "gpu_safe": gpu_safe,
        "gpu": gpu_util,
        "gpu_name": gpu_name,
        "pressure": pressure,
    }


def collect_machine() -> Dict[str, Any]:
    if IS_MAC:
        return _mac_machine()
    if IS_WIN:
        return _win_machine()
    return _linux_machine()


def _stage(status: Any, queue: Any) -> str:
    s = str(status or "").lower()
    if s in ("loading", "loadingmodel", "initializing", "unloading"):
        return "loading"
    if s in (
        "generating",
        "generatingtokens",
        "processingprompt",
        "generatingresponse",
        "busy",
        "processing",
        "predicting",
        "running",
        "embedding",
    ):
        return "busy"
    if queue or s in ("queued", "waiting"):
        return "loading"
    return "idle" if s in ("idle", "loaded", "ready", "") else "unknown"


def _pretty_model_title(model_id: str) -> str:
    low = model_id.lower()
    if "embed" in low or "bge" in low or "nomic" in low:
        return "Embeddings"
    if "coder" in low or "code" in low:
        return "Code LLM"
    if "vl" in low or "vision" in low or "llava" in low:
        return "Vision LLM"
    if "r1" in low or "think" in low or "reason" in low or "qwq" in low:
        return "Reasoner"
    if any(k in low for k in ("70b", "72b", "95b", "122b", "120b", "405b", "235b")):
        return "Flagship"
    if any(k in low for k in ("mini", "nano", "3b", "4b", "7b", "8b", "flash", "fast")):
        return "Fast Model"
    return "Local LLM"


def collect_models(procs: Optional[List[Dict[str, Any]]] = None) -> Tuple[List[Dict[str, Any]], List[List[Any]]]:
    """Auto-discover loaded models across Ollama, LM Studio, and OpenAI-compatible local servers."""
    found: List[Dict[str, Any]] = []
    seen_ids = set()
    engines: List[List[Any]] = []
    now = time.time()
    ollama_runner_cpu = sum(
        p["cpu"] for p in (procs or []) if "ollama" in p["name"].lower() or "ollama" in p["cmd"].lower()
    )

    # 1) Ollama (/api/ps) — track expires_at shifts + per-runner CPU without misflagging long generations idle
    ollama_ok = False
    ollama_procs = [
        p for p in (procs or []) if "ollama" in p["name"].lower() or "ollama" in p["cmd"].lower()
    ]
    try:
        ps = _http_json("http://127.0.0.1:11434/api/ps", timeout=0.9)
        ollama_ok = True
        ol_models = ps.get("models") or []
        single_ol = len(ol_models) == 1
        runner_hot = ollama_runner_cpu >= 15.0
        # Identify most recently active non-embedding model as fallback owner during long generation when expires_at hasn't ticked yet
        fallback_busy_mid = ""
        if runner_hot and not single_ol and ol_models:
            non_embed = [m for m in ol_models if "embed" not in str(m.get("name") or "").lower()]
            pool = non_embed or ol_models
            pool.sort(
                key=lambda x: (
                    _OLLAMA_TRACKER.get(str(x.get("name") or x.get("model") or ""), ("", 0.0))[1],
                    float(x.get("size_vram") or x.get("size") or 0),
                ),
                reverse=True,
            )
            fallback_busy_mid = str(pool[0].get("name") or pool[0].get("model") or "")

        for item in ol_models:
            mid = item.get("name") or item.get("model") or "ollama-model"
            digest = str(item.get("digest") or "")[:12]
            vram_bytes = item.get("size_vram") or item.get("size") or 0
            gb = round(vram_bytes / (2**30), 1)
            key = f"ollama:{mid}"
            if key in seen_ids:
                continue
            seen_ids.add(key)
            exp = str(item.get("expires_at") or "")
            prev_exp, last_active = _OLLAMA_TRACKER.get(mid, (exp, now))
            exp_changed = prev_exp != "" and exp != prev_exp
            direct_runner_cpu = sum(
                p["cpu"]
                for p in ollama_procs
                if (digest and digest in p["cmd"]) or (mid.split(":")[0].lower() in p["cmd"].lower())
            )
            is_busy = (
                exp_changed
                or direct_runner_cpu >= 10.0
                or (single_ol and runner_hot)
                or (runner_hot and mid == fallback_busy_mid)
            )
            if is_busy:
                last_active = now
            elif runner_hot:
                # While Ollama runner is actively computing, don't let long generation trigger false idle-hog unload
                last_active = max(last_active, now - 300.0)
            _OLLAMA_TRACKER[mid] = (exp, last_active)
            found.append(
                {
                    "id": key,
                    "title": _pretty_model_title(mid),
                    "detail": f"{mid} · Ollama",
                    "engine": "ollama",
                    "model_id": mid,
                    "kind": "model",
                    "state": "busy" if is_busy else "idle",
                    "raw": "generating" if is_busy else "idle",
                    "queue": 0,
                    "slots": 2,
                    "gb": gb,
                    "context": item.get("context_length"),
                    "last": last_active,
                }
            )
    except Exception:
        pass
    engines.append(["Ollama", ollama_ok])

    # 2) LM Studio (`lms ps --json` or REST `/api/v1/models`)
    lms_ok = False
    lms_bin = shutil.which("lms") or str(Path.home() / ".lmstudio" / "bin" / ("lms.exe" if IS_WIN else "lms"))
    if Path(lms_bin).exists():
        try:
            res = json.loads(_run([lms_bin, "ps", "--json"], timeout=3.0))
            if isinstance(res, list):
                lms_ok = True
                for x in res:
                    mid = x.get("identifier") or x.get("modelKey") or "lms-model"
                    key = f"lms:{mid}"
                    if key in seen_ids:
                        continue
                    seen_ids.add(key)
                    s = x.get("status")
                    q = x.get("queued") or 0
                    found.append(
                        {
                            "id": key,
                            "title": _pretty_model_title(mid),
                            "detail": f"{x.get('displayName') or mid} · LM Studio",
                            "engine": "lmstudio",
                            "model_id": mid,
                            "kind": "model",
                            "state": _stage(s, q),
                            "raw": s or "idle",
                            "queue": q,
                            "slots": x.get("parallel") or 1,
                            "gb": round((x.get("sizeBytes") or 0) / (2**30), 1),
                            "context": x.get("contextLength"),
                            "last": (x.get("lastUsedTime") or 0) / 1000.0,
                        }
                    )
        except Exception:
            pass
    if not lms_ok:
        try:
            res = _http_json("http://127.0.0.1:1234/api/v1/models", timeout=0.9)
            lms_ok = True
            for m in res.get("models") or []:
                for inst in m.get("loaded_instances") or []:
                    mid = inst.get("id") or m.get("key") or "lms-model"
                    key = f"lms:{mid}"
                    if key in seen_ids:
                        continue
                    seen_ids.add(key)
                    found.append(
                        {
                            "id": key,
                            "title": _pretty_model_title(mid),
                            "detail": f"{m.get('display_name') or mid} · LM Studio",
                            "engine": "lmstudio",
                            "model_id": mid,
                            "kind": "model",
                            "state": "idle",
                            "raw": "loaded",
                            "queue": 0,
                            "slots": inst.get("config", {}).get("parallel") or 1,
                            "gb": round((m.get("size_bytes") or 0) / (2**30), 1),
                            "context": inst.get("config", {}).get("context_length"),
                            "last": time.time(),
                        }
                    )
        except Exception:
            pass
    engines.append(["LM Studio", lms_ok])

    # 3) Generic OpenAI-compatible local inference server (vLLM / llama.cpp / MLX on 8000 or 8080)
    for port, label in ((8000, "vLLM / Local API"), (8080, "llama.cpp")):
        try:
            res = _http_json(f"http://127.0.0.1:{port}/v1/models", timeout=0.6)
            data_list = res.get("data") or []
            if data_list:
                engines.append([label, True])
                for m in data_list[:4]:
                    mid = m.get("id") or f"local-{port}"
                    key = f"port{port}:{mid}"
                    if key in seen_ids:
                        continue
                    seen_ids.add(key)
                    found.append(
                        {
                            "id": key,
                            "title": _pretty_model_title(mid),
                            "detail": f"{mid} · :{port}",
                            "engine": label.lower(),
                            "model_id": mid,
                            "kind": "model",
                            "state": "idle",
                            "raw": "serving",
                            "queue": 0,
                            "slots": 4,
                            "gb": 0.0,
                            "last": time.time(),
                        }
                    )
        except Exception:
            pass

    return found, engines


def _win_poll_processes(timeout: float = 4.5) -> List[Dict[str, Any]]:
    """Reuse a single persistent hidden PowerShell worker with strict read timeout to avoid hangs & 3s CPU spikes."""
    global _WIN_PS_PROC, _WIN_PS_PID, _WIN_PS_QUEUE
    loop_script = (
        "[Console]::OutputEncoding=[Text.Encoding]::UTF8; "
        "while(($l=[Console]::In.ReadLine()) -ne $null){ "
        "  try { "
        "    $j = Get-CimInstance Win32_Process | Select-Object ProcessId,Name,CommandLine,WorkingSetSize,KernelModeTime,UserModeTime | ConvertTo-Json -Compress; "
        "    if(-not $j){ $j = '[]' }; "
        "    [Console]::Out.WriteLine($j); [Console]::Out.Flush() "
        "  } catch { [Console]::Out.WriteLine('[]'); [Console]::Out.Flush() } "
        "}"
    )

    def _stdout_reader(proc: subprocess.Popen, q: queue.Queue) -> None:
        assert proc.stdout is not None
        try:
            for ln in proc.stdout:
                q.put(ln)
        except Exception:
            pass
        q.put(None)

    for _ in range(2):
        if _WIN_PS_PROC is None or _WIN_PS_PROC.poll() is not None or _WIN_PS_QUEUE is None:
            shutdown_collectors()
            proc = subprocess.Popen(
                ["powershell", "-NoProfile", "-NonInteractive", "-Command", loop_script],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            q: queue.Queue = queue.Queue()
            threading.Thread(target=_stdout_reader, args=(proc, q), daemon=True).start()
            _WIN_PS_PROC = proc
            _WIN_PS_PID = proc.pid
            _WIN_PS_QUEUE = q
        try:
            assert _WIN_PS_PROC.stdin is not None and _WIN_PS_QUEUE is not None
            # Drain any stale buffered lines before requesting a fresh sample
            while not _WIN_PS_QUEUE.empty():
                try:
                    _WIN_PS_QUEUE.get_nowait()
                except queue.Empty:
                    break
            _WIN_PS_PROC.stdin.write(b"go\n")
            _WIN_PS_PROC.stdin.flush()
            line = _WIN_PS_QUEUE.get(timeout=timeout)
            if not line:
                shutdown_collectors()
                continue
            items = json.loads(line.decode("utf-8", "replace"))
            if isinstance(items, dict):
                items = [items]
            return items if isinstance(items, list) else []
        except Exception:
            shutdown_collectors()
    return []


def _list_processes() -> List[Dict[str, Any]]:
    """Lightweight process table across macOS, Linux, and Windows."""
    procs: List[Dict[str, Any]] = []
    if IS_WIN:
        try:
            items = _win_poll_processes()
            now_mono = time.monotonic()
            next_ticks: Dict[int, Tuple[int, float]] = {}
            for it in items:
                pid = int(it.get("ProcessId") or 0)
                if pid == _WIN_PS_PID:
                    continue
                name = str(it.get("Name") or "")
                cmd = str(it.get("CommandLine") or name)
                mb = round(int(it.get("WorkingSetSize") or 0) / (1024 * 1024))
                ticks = int(it.get("KernelModeTime") or 0) + int(it.get("UserModeTime") or 0)
                cpu = 0.0
                if pid in _PREV_WIN_PROC_TICKS:
                    prev_t, prev_ts = _PREV_WIN_PROC_TICKS[pid]
                    dt = max(0.1, now_mono - prev_ts)
                    # KernelModeTime + UserModeTime are in 100-nanosecond intervals (1e7 per sec)
                    cpu = round(max(0.0, (ticks - prev_t) / (dt * 1e7) * 100.0), 1)
                next_ticks[pid] = (ticks, now_mono)
                procs.append({"pid": pid, "name": name, "cmd": cmd, "cpu": cpu, "mb": mb, "age": ""})
            _PREV_WIN_PROC_TICKS.clear()
            _PREV_WIN_PROC_TICKS.update(next_ticks)
        except Exception:
            pass
    else:
        try:
            out = _run(["ps", "-axww", "-o", "pid=,pcpu=,rss=,etime=,args="], timeout=3.0)
            for ln in out.splitlines():
                parts = ln.split(None, 4)
                if len(parts) != 5:
                    continue
                try:
                    pid = int(parts[0])
                    cpu = float(parts[1])
                    mb = round(int(parts[2]) / 1024)
                    age = parts[3]
                    cmd = parts[4]
                    name = os.path.basename(cmd.split()[0])
                    procs.append({"pid": pid, "name": name, "cmd": cmd, "cpu": cpu, "mb": mb, "age": age})
                except ValueError:
                    continue
        except Exception:
            pass
    return procs


KNOWN_AGENTS = [
    ("claude-code", "Claude Code", "AI coding agent session", "task", re.compile(r"(?:^|[/\\])claude(?:\.exe|\.cmd)?(?:\s|$)|@anthropic-ai[/\\]claude-code", re.I)),
    ("codex", "Codex CLI", "OpenAI Codex coding agent", "task", re.compile(r"(?:^|[/\\])codex(?:\.exe|\.cmd)?(?:\s|$)|@openai[/\\]codex", re.I)),
    ("openclaw", "OpenClaw", "Autonomous AI assistant gateway", "bot", re.compile(r"openclaw", re.I)),
    ("aider", "Aider", "AI pair programming CLI", "task", re.compile(r"(?:^|[/\\])aider(?:\.exe)?(?:\s|$)", re.I)),
    ("cursor-agent", "Cursor Agent", "Cursor AI workspace worker", "task", re.compile(r"cursor-agent", re.I)),
    ("comfyui", "ComfyUI", "Local image & video generation pipeline", "art", re.compile(r"comfyui|main\.py.*8188", re.I)),
    ("n8n", "n8n Workflow", "Local workflow automation engine", "bot", re.compile(r"(?:^|[/\\])n8n(?:\s|$)", re.I)),
    ("dify", "Dify Worker", "AI workflow & RAG runner", "bot", re.compile(r"dify", re.I)),
]


def collect_agents(
    procs: List[Dict[str, Any]],
    custom_agents: List[Dict[str, Any]],
    webhook_agents: Dict[str, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    staff: List[Dict[str, Any]] = []
    used_pids = {os.getpid()}
    now = time.time()

    # 1) Custom agents configured in agents.json / config.local.json
    for idx, cfg in enumerate(custom_agents or []):
        aid = str(cfg.get("id") or f"custom-{idx}")
        title = str(cfg.get("title") or aid)
        detail = str(cfg.get("detail") or "Custom agent")
        kind = str(cfg.get("kind") or "bot")
        pattern = str(cfg.get("match") or "")
        matched = []
        if pattern:
            rx = re.compile(pattern, re.I)
            matched = [p for p in procs if p["pid"] not in used_pids and (rx.search(p["cmd"]) or rx.search(p["name"]))]
        if matched:
            for p in matched:
                used_pids.add(p["pid"])
            cpu = round(sum(p["cpu"] for p in matched), 1)
            mb = sum(p["mb"] for p in matched)
            state = "busy" if cpu >= float(cfg.get("busy_cpu", 3.0)) else "idle"
            staff.append(
                {
                    "id": aid,
                    "title": title,
                    "detail": detail,
                    "kind": kind,
                    "state": state,
                    "cpu": cpu,
                    "mb": mb,
                    "pid": matched[0]["pid"],
                    "age": matched[0]["age"],
                    "last": now,
                }
            )
        else:
            staff.append(
                {
                    "id": aid,
                    "title": title,
                    "detail": detail,
                    "kind": kind,
                    "state": "offline",
                    "cpu": None,
                    "mb": None,
                    "pid": 0,
                    "last": None,
                }
            )

    # 2) Auto-discovered popular AI agents
    for aid, title, detail, kind, rx in KNOWN_AGENTS:
        if any(s["id"] == aid for s in staff):
            continue
        matched = [
            p
            for p in procs
            if p["pid"] not in used_pids
            and "agent-office" not in p["cmd"].lower()
            and "office.py" not in p["cmd"].lower()
            and rx.search(p["cmd"])
        ]
        if not matched:
            continue
        for p in matched:
            used_pids.add(p["pid"])
        cpu = round(sum(p["cpu"] for p in matched), 1)
        mb = sum(p["mb"] for p in matched)
        state = "busy" if (cpu >= 3.0 or _recent_session_activity(aid)) else "idle"
        extra = {}
        if aid == "comfyui":
            try:
                q = _http_json("http://127.0.0.1:8188/prompt", timeout=0.6)["exec_info"]["queue_remaining"]
                extra["queue"] = q
                state = "busy" if q else "idle"
            except Exception:
                pass
        staff.append(
            {
                "id": aid,
                "title": title if len(matched) == 1 else f"{title} ×{len(matched)}",
                "detail": detail,
                "kind": kind,
                "state": state,
                "cpu": cpu,
                "mb": mb,
                "pid": matched[0]["pid"],
                "age": matched[0]["age"],
                "last": now,
                **extra,
            }
        )

    # 3) Active webhook-reported agents (pushed via POST /api/report)
    for wid, w in list(webhook_agents.items()):
        ttl = float(w.get("ttl") or 300)
        age_sec = now - float(w.get("at") or 0)
        if age_sec > ttl:
            continue
        existing = next((s for s in staff if s["id"] == wid), None)
        if existing:
            existing["state"] = w.get("state") or existing["state"]
            if w.get("task"):
                existing["detail"] = str(w["task"])
            existing["last"] = w.get("at")
        else:
            staff.append(
                {
                    "id": wid,
                    "title": str(w.get("title") or wid)[:28],
                    "detail": str(w.get("task") or w.get("detail") or "Webhook Agent")[:80],
                    "kind": str(w.get("kind") or "bot"),
                    "state": str(w.get("state") or "busy"),
                    "cpu": w.get("cpu"),
                    "mb": w.get("mb"),
                    "via": str(w.get("via") or "Webhook")[:24],
                    "last": w.get("at"),
                }
            )

    # 4) Fallback: surface notable running Python/Node automation scripts (up to 4)
    extra_scripts = 0
    for p in sorted(procs, key=lambda x: (-x["cpu"], -x["mb"])):
        if extra_scripts >= 4:
            break
        if p["pid"] in used_pids:
            continue
        cmd = p["cmd"]
        if any(skip in cmd.lower() for skip in ("office.py", "agent-office", "node_modules", "vscode", "electron", "chrome")):
            continue
        m = re.search(r"(?:python[0-9.]*|node|bun|deno)\s+(?:-[uB]\s+)?(?:\S*[/\\])?([^/\\\s]+\.(?:py|js|mjs|ts))\b", cmd, re.I)
        if not m:
            continue
        label = m.group(1)[:24]
        used_pids.add(p["pid"])
        extra_scripts += 1
        staff.append(
            {
                "id": f"proc-{p['pid']}",
                "title": label,
                "detail": f"Script · {label}",
                "kind": "task",
                "state": "busy" if p["cpu"] >= 3.0 else "idle",
                "cpu": p["cpu"],
                "mb": p["mb"],
                "pid": p["pid"],
                "age": p["age"],
                "last": now,
            }
        )

    return staff


def collect_local_snapshot(
    custom_agents: Optional[List[Dict[str, Any]]] = None,
    webhook_agents: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    machine = collect_machine()
    procs = _list_processes()
    models, engines = collect_models(procs)
    agents = collect_agents(procs, custom_agents or [], webhook_agents or {})
    staff = models + agents

    # Top CPU/memory processes
    if IS_WIN:
        top_procs = sorted(procs, key=lambda p: -p["mb"])[:6]
        top = [[p["pid"], p["name"][:36], round(p["mb"] / 1024.0, 1), "GiB"] for p in top_procs if p["mb"] > 30]
    else:
        top_procs = sorted(procs, key=lambda p: -p["cpu"])[:6]
        top = [[p["pid"], p["name"][:36], p["cpu"], "%"] for p in top_procs if p["cpu"] >= 0.1]

    return {
        "machine": machine,
        "staff": staff,
        "jobs": [],
        "plans": [],
        "infra": engines + [["Webhook API", True]],
        "top": top,
        "modelsOk": True,
        "at": time.time(),
        "received": time.time(),
        "route": "local",
        "gateway": {"ok": False, "total": 0, "errors": 0, "last": None},
        "ssh": {"sessions": 0, "cpu": 0.0},
    }
