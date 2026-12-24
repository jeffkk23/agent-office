"""Zero-install read-only SSH probe streamed to a remote macOS or Linux host.

Never writes or installs anything on the remote machine. Auto-discovers hardware,
Ollama, LM Studio, ComfyUI, Claude Code, Codex, OpenClaw, and active scripts.
"""
import ctypes as C, json, os, platform, re, shutil, subprocess, sys, time, urllib.request
from pathlib import Path

IS_MAC = platform.system() == "Darwin"
PREV_TICKS = None
PREV_LIN = None


def run(*args, timeout=3):
    return subprocess.check_output(args, timeout=timeout, stderr=subprocess.DEVNULL).decode("utf8", "replace")


def http_json(url, timeout=1.0):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.loads(r.read().decode("utf8", "replace"))


def machine():
    global PREV_TICKS, PREV_LIN
    cores = os.cpu_count() or 8
    if IS_MAC:
        ram = int(run("sysctl", "-n", "hw.memsize")) / 2**30
        chip = run("sysctl", "-n", "machdep.cpu.brand_string").strip()
        cpu = 0.0
        try:
            lib = C.CDLL("/usr/lib/libSystem.B.dylib")
            a = (C.c_uint * 4)()
            if not lib.host_statistics(lib.mach_host_self(), 3, C.byref(a), C.byref(C.c_uint(4))):
                cur = list(a)
                if PREV_TICKS is not None:
                    d = [(x - y) % 2**32 for x, y in zip(cur, PREV_TICKS)]
                    if sum(d):
                        cpu = round(100 * (1 - d[2] / sum(d)), 1)
                PREV_TICKS = cur
        except Exception:
            pass
        vm = run("vm_stat")
        ps_m = re.search(r"page size of (\d+)", vm)
        psize = int(ps_m.group(1)) if ps_m else 16384
        pg = lambda lbl: (int(m.group(1)) if (m := re.search(r"%s:\s+(\d+)" % re.escape(lbl), vm)) else 0) * psize / 2**30
        free_gb, wired_gb, anon_gb, comp_gb, file_gb, act_gb = (
            pg("Pages free"),
            pg("Pages wired down"),
            pg("Anonymous pages"),
            pg("Pages occupied by compressor"),
            pg("File-backed pages"),
            pg("Pages active"),
        )
        used_gb = min(ram, max(0.0, (anon_gb if anon_gb > 0 else act_gb) + wired_gb + comp_gb))
        avail_gb = max(0.0, ram - used_gb)
        gpu_limit = 384 if ram >= 480 else round(ram * 0.75, 1)
        gpu_safe = 355 if ram >= 480 else round(ram * 0.68, 1)
        gpu = pressure = None
        try:
            gpu = int(re.search(r'"Device Utilization %"=(\d+)', run("/usr/sbin/ioreg", "-r", "-d", "1", "-c", "AGXAccelerator"))[1])
        except Exception:
            pass
        try:
            pressure = int(run("sysctl", "-n", "kern.memorystatus_vm_pressure_level"))
        except Exception:
            pressure = 1
        return dict(
            os="macOS", unified=True, cores=cores, ram=round(ram, 1), chip=chip, cpu=cpu,
            free=round(free_gb, 2), used=round(used_gb, 1), avail=round(avail_gb, 1),
            wired=round(wired_gb, 1), cached=round(file_gb, 1),
            gpu_limit=gpu_limit, gpu_safe=gpu_safe, gpu=gpu, gpu_name=chip + " GPU", pressure=pressure,
        )

    # Linux remote host
    mem = {}
    for ln in Path("/proc/meminfo").read_text().splitlines():
        if ":" in ln:
            k, v = ln.split(":", 1)
            mem[k.strip()] = float(v.strip().split()[0]) / (1024 * 1024)
    ram = mem.get("MemTotal", 16.0)
    avail = mem.get("MemAvailable", mem.get("MemFree", 4.0))
    used = max(0.0, ram - avail)
    cpu = 0.0
    try:
        parts = [int(x) for x in Path("/proc/stat").read_text().splitlines()[0].split()[1:8]]
        idle, total = parts[3] + parts[4], sum(parts)
        if PREV_LIN:
            di, dt = idle - PREV_LIN[0], total - PREV_LIN[1]
            if dt > 0:
                cpu = round(100 * (1 - di / dt), 1)
        PREV_LIN = (idle, total)
    except Exception:
        pass
    nv = None
    if shutil.which("nvidia-smi"):
        try:
            out = run("nvidia-smi", "--query-gpu=name,utilization.gpu,memory.used,memory.total", "--format=csv,noheader,nounits")
            rows = [[p.strip() for p in r.split(",")] for r in out.splitlines() if len(r.split(",")) >= 4]
            if rows:
                nv = (rows[0][0], round(sum(float(r[1]) for r in rows) / len(rows), 1), round(sum(float(r[2]) for r in rows) / 1024, 1), round(sum(float(r[3]) for r in rows) / 1024, 1))
        except Exception:
            pass
    return dict(
        os="Linux", unified=nv is None, cores=cores, ram=round(ram, 1), chip=platform.machine(), cpu=cpu,
        free=round(avail, 2), used=round(used, 1), avail=round(avail, 1),
        wired=nv[2] if nv else None, cached=round(mem.get("Cached", 0.0), 1),
        gpu_limit=nv[3] if nv else round(ram * 0.65, 1), gpu_safe=round(nv[3] * 0.9, 1) if nv else round(ram * 0.55, 1),
        gpu=nv[1] if nv else None, gpu_name=nv[0] if nv else "CPU / Shared RAM",
        pressure=4 if used / max(ram, 1) >= 0.92 else 2 if used / max(ram, 1) >= 0.82 else 1,
    )


def title_of(mid):
    low = mid.lower()
    if "embed" in low or "nomic" in low:
        return "Embeddings"
    if "coder" in low or "code" in low:
        return "Code LLM"
    if any(k in low for k in ("70b", "72b", "95b", "122b", "235b")):
        return "Flagship"
    if any(k in low for k in ("mini", "nano", "3b", "4b", "7b", "8b", "flash", "fast")):
        return "Fast Model"
    return "Local LLM"


OLLAMA_TRACK = {}


def models(ps=None):
    out, engines = [], []
    now = time.time()
    ol_cpu = sum(r[0] for r in (ps or {}).values() if "ollama" in r[3].lower())
    ol_ok = False
    try:
        resp = http_json("http://127.0.0.1:11434/api/ps", 0.9)
        ol_ok = True
        for m in resp.get("models") or []:
            mid = m.get("name") or "ollama"
            exp = str(m.get("expires_at") or "")
            prev_exp, last_at = OLLAMA_TRACK.get(mid, (exp, now))
            busy = (prev_exp != "" and exp != prev_exp) or ol_cpu >= 15.0
            if busy:
                last_at = now
            OLLAMA_TRACK[mid] = (exp, last_at)
            out.append(dict(
                id="ollama:" + mid, title=title_of(mid), detail=mid + " · Ollama", engine="ollama",
                model_id=mid, kind="model", state="busy" if busy else "idle", raw="generating" if busy else "idle",
                queue=0, slots=2, gb=round((m.get("size_vram") or m.get("size") or 0) / 2**30, 1), last=last_at,
            ))
    except Exception:
        pass
    engines.append(["Ollama", ol_ok])

    lms_ok = False
    lms = shutil.which("lms") or str(Path.home() / ".lmstudio/bin/lms")
    if Path(lms).exists():
        try:
            res = json.loads(run(lms, "ps", "--json", timeout=4))
            if isinstance(res, list):
                lms_ok = True
                for x in res:
                    mid = x.get("identifier") or "lms"
                    s, q = str(x.get("status") or ""), x.get("queued") or 0
                    st = "loading" if s in ("loading", "loadingModel", "unloading") or q else "busy" if s in ("generating", "generatingTokens", "processingPrompt", "busy", "embedding") else "idle"
                    out.append(dict(
                        id="lms:" + mid, title=title_of(mid), detail=(x.get("displayName") or mid) + " · LM Studio",
                        engine="lmstudio", model_id=mid, kind="model", state=st, raw=s or "idle", queue=q,
                        slots=x.get("parallel") or 1, gb=round((x.get("sizeBytes") or 0) / 2**30, 1),
                        context=x.get("contextLength"), last=(x.get("lastUsedTime") or 0) / 1000,
                    ))
        except Exception:
            pass
    engines.append(["LM Studio", lms_ok])
    return out, engines


def sample():
    m = machine()
    ps = {}
    for ln in run("ps", "-axww", "-o", "pid=,pcpu=,rss=,etime=,args=").splitlines():
        a = ln.split(None, 4)
        if len(a) == 5:
            try:
                ps[int(a[0])] = (float(a[1]), round(int(a[2]) / 1024), a[3], a[4])
            except ValueError:
                pass
    ms, engines = models(ps)
    staff = list(ms)
    patterns = [
        ("claude-code", "Claude Code", "AI coding agent", "task", r"(?:^|/)claude(?:\s|$)"),
        ("codex", "Codex CLI", "OpenAI Codex agent", "task", r"(?:^|/)codex(?:\s|$)"),
        ("openclaw", "OpenClaw", "Autonomous AI gateway", "bot", r"openclaw"),
        ("comfyui", "ComfyUI", "Visual generation pipeline", "art", r"comfyui|main\.py.*8188"),
    ]
    used = {os.getpid()}
    for aid, title, detail, kind, pat in patterns:
        rx = re.compile(pat, re.I)
        hits = [(pid, row) for pid, row in ps.items() if pid not in used and rx.search(row[3])]
        if hits:
            for pid, _ in hits:
                used.add(pid)
            cpu = round(sum(r[0] for _, r in hits), 1)
            mb = sum(r[1] for _, r in hits)
            staff.append(dict(id=aid, title=title, detail=detail, kind=kind, state="busy" if cpu >= 3 else "idle", cpu=cpu, mb=mb, pid=hits[0][0], age=hits[0][2], last=time.time()))

    top = []
    for pid, row in sorted(ps.items(), key=lambda kv: -kv[1][0])[:6]:
        if pid != os.getpid() and row[0] >= 0.1:
            top.append([pid, os.path.basename(row[3].split()[0])[:36], row[0], "%"])

    return dict(
        machine=m, staff=staff, jobs=[], plans=[], infra=engines + [["SSH Probe", True]],
        top=top, modelsOk=True, at=time.time(), gateway=dict(ok=False, total=0, errors=0, last=None),
        ssh=dict(sessions=1, cpu=0.0),
    )


machine()
time.sleep(0.45)
for _ in sys.stdin:
    try:
        print(json.dumps(sample()), flush=True)
    except Exception as e:
        print(json.dumps(dict(error=type(e).__name__)), flush=True)
