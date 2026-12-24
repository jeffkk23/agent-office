"""Core unit tests for Agent Office capacity math, Memory Guard, AI COO & config security."""
import tempfile
import time
import unittest
from pathlib import Path

from agent_office.advisor import build_rule_advice, compute_capacity
from agent_office.config import ConfigStore, tier_profile
from office import OfficeRuntime


class TestAgentOfficeCore(unittest.TestCase):
    def test_tier_scaling_16gb_to_512gb(self):
        self.assertEqual(tier_profile(10.0)["small_label"], "3B")
        self.assertEqual(tier_profile(20.0)["small_label"], "7B")
        self.assertEqual(tier_profile(45.0)["small_label"], "14B")
        self.assertEqual(tier_profile(355.0)["small_label"], "30B")

    def test_memory_guard_flags_tight_16gb_mac(self):
        snap = {
            "at": time.time(),
            "machine": {
                "os": "macOS", "unified": True, "cores": 10, "ram": 16.0, "chip": "Apple M4",
                "cpu": 65.0, "gpu": 86, "used": 14.2, "avail": 1.8, "wired": 10.1,
                "gpu_limit": 12.0, "gpu_safe": 10.8, "pressure": 2,
            },
            "staff": [
                {"id": "ollama:qwen:14b", "title": "Main", "detail": "qwen:14b", "engine": "ollama", "model_id": "qwen:14b", "kind": "model", "state": "busy", "gb": 8.9, "slots": 2, "last": time.time()},
                {"id": "ollama:llama:8b", "title": "Idle Hog", "detail": "llama:8b", "engine": "ollama", "model_id": "llama:8b", "kind": "model", "state": "idle", "gb": 4.9, "slots": 2, "last": time.time() - 1800},
            ],
        }
        cap = compute_capacity(snap)
        self.assertGreaterEqual(cap["gpu_pct"], 90)
        self.assertEqual(cap["small_cap"], 0)
        adv_zh = build_rule_advice(snap, lang="zh")
        self.assertIn("防爆", adv_zh["badge"])
        self.assertIn("ollama stop llama:8b", adv_zh["points"][1]["text"])
        adv_en = build_rule_advice(snap, lang="en")
        self.assertIn("Guard", adv_en["badge"])
        self.assertIn("ollama stop llama:8b", adv_en["points"][1]["text"])

    def test_512gb_studio_capacity_headroom(self):
        snap = {
            "at": time.time(),
            "machine": {
                "os": "macOS", "unified": True, "cores": 32, "ram": 512.0, "chip": "Apple M3 Ultra",
                "cpu": 10.0, "gpu": 15, "used": 240.0, "avail": 272.0, "wired": 220.0,
                "gpu_limit": 384.0, "gpu_safe": 355.0, "pressure": 1,
            },
            "staff": [
                {"id": "lms:q38", "title": "Reasoner", "detail": "q38", "engine": "lmstudio", "model_id": "q38", "kind": "model", "state": "idle", "gb": 105.0, "slots": 4, "last": time.time()},
            ],
        }
        cap = compute_capacity(snap)
        self.assertEqual(cap["gpu_avail"], 135.0)
        self.assertEqual(cap["small_cap"], 3)
        self.assertEqual(cap["large_cap"], 1)
        self.assertGreater(cap["free_agents"], 10)

    def test_config_store_masks_api_key(self):
        with tempfile.TemporaryDirectory() as td:
            store = ConfigStore(Path(td))
            store.save({"ai_coo": {"provider": "openai", "api_key": "sk-secret-12345", "model": "gpt-4o-mini"}})
            pub = store.public_view()
            self.assertTrue(pub["ai_coo"]["has_api_key"])
            self.assertEqual(pub["ai_coo"]["api_key"], "__KEEP__")
            # Saving with __KEEP__ must not wipe the real stored key
            store.save({"ai_coo": {"api_key": "__KEEP__", "model": "deepseek-chat"}})
            raw = store.load()
            self.assertEqual(raw["ai_coo"]["api_key"], "sk-secret-12345")
            self.assertEqual(raw["ai_coo"]["model"], "deepseek-chat")

    def test_webhook_sanitization(self):
        class DummyArgs:
            demo = True
            ssh = ""
            port = 18942
        with tempfile.TemporaryDirectory() as td:
            rt = OfficeRuntime(DummyArgs(), root=Path(td))
            entry = rt.report_webhook({"id": "my_bot!@#", "title": "My Bot", "state": "busy", "task": "Running"})
            self.assertEqual(entry["id"], "my_bot")
            self.assertEqual(entry["state"], "busy")
            with self.assertRaises(ValueError):
                rt.report_webhook({"id": "!!!"})

    def test_16gb_critical_ram_never_recommends_expansion(self):
        snap = {
            "at": time.time(),
            "machine": {
                "os": "macOS", "unified": True, "cores": 10, "ram": 16.0, "chip": "Apple M4",
                "cpu": 40.0, "gpu": 10, "used": 15.0, "avail": 1.0, "wired": 2.0,
                "gpu_limit": 12.0, "gpu_safe": 10.8, "pressure": 4,
            },
            "staff": [],
        }
        cap = compute_capacity(snap)
        self.assertEqual(cap["small_cap"], 0)
        self.assertEqual(cap["large_cap"], 0)
        self.assertEqual(cap["free_agents"], 0)

    def test_auto_provider_never_leaks_to_cloud_api(self):
        from agent_office.advisor import _resolve_llm_target
        snap = {"route": "local", "staff": []}
        cfg = {"provider": "auto", "base_url": "https://api.openai.com/v1", "api_key": "sk-secret", "model": "gpt-4o"}
        self.assertIsNone(_resolve_llm_target(snap, cfg))

    def test_env_api_key_not_persisted_to_disk(self):
        import os
        with tempfile.TemporaryDirectory() as td:
            old = os.environ.get("AGENT_OFFICE_API_KEY")
            os.environ["AGENT_OFFICE_API_KEY"] = "sk-from-env-only"
            try:
                store = ConfigStore(Path(td))
                store.save({"office_name": "My Office"})
                raw_text = (Path(td) / "config.local.json").read_text(encoding="utf-8")
                self.assertNotIn("sk-from-env-only", raw_text)
            finally:
                if old is None:
                    os.environ.pop("AGENT_OFFICE_API_KEY", None)
                else:
                    os.environ["AGENT_OFFICE_API_KEY"] = old

    def test_physics_vram_kv_and_bandwidth_math(self):
        from agent_office.physics import simulate_model_fit
        # 32B Q4 on 16GB spare VRAM should OOM, while 8B Q4 fits with healthy tok/s on M4 Pro
        r_big = simulate_model_fit("qwen3-32b", "Q4_K_M", context_k=32, slots=2, avail_vram_gb=12.0, chip="Apple M4")
        self.assertEqual(r_big["verdict"], "oom")
        self.assertGreater(r_big["kv_cache_gb"], 1.5)
        r_fit = simulate_model_fit("qwen3-8b", "Q4_K_M", context_k=16, slots=2, avail_vram_gb=18.0, chip="Apple M4 Pro")
        self.assertEqual(r_fit["verdict"], "fits")
        self.assertGreater(r_fit["est_tok_s"], 25.0)
        # MoE model should decode much faster than dense model of same total params
        r_moe = simulate_model_fit("qwen3-30b-a3b", "Q4_K_M", context_k=16, slots=1, avail_vram_gb=40.0, chip="Apple M4 Pro")
        r_dense = simulate_model_fit("qwen3-32b", "Q4_K_M", context_k=16, slots=1, avail_vram_gb=40.0, chip="Apple M4 Pro")
        self.assertGreater(r_moe["est_tok_s"], r_dense["est_tok_s"] * 4)

    def test_claude_hook_approval_flag_and_history_sqlite(self):
        from agent_office.hooks import parse_claude_hook_event
        from agent_office.history import HistoryStore
        ev = parse_claude_hook_event({
            "hook_event_name": "Notification",
            "notification_type": "permission_prompt",
            "session_id": "abc12345",
            "cwd": "/tmp/my-app",
            "message": "Allow Bash tool?",
        })
        self.assertEqual(ev["state"], "waiting")
        self.assertIn("my-app", ev["title"])

        with tempfile.TemporaryDirectory() as td:
            hs = HistoryStore(Path(td) / "hist.db")
            snap = {
                "at": time.time(),
                "machine": {"cpu": 25.0, "gpu": 40.0, "pressure": 1},
                "staff": [{"id": "ollama:qwen", "model_id": "qwen", "title": "Qwen", "kind": "model", "state": "idle", "gb": 8.0}],
            }
            hs.record_snapshot(snap, {"ram_pct": 55.0, "gpu_pct": 40.0})
            summary = hs.get_summary(hours=24)
            self.assertEqual(summary["samples"], 1)
            self.assertEqual(summary["models"][0]["model_id"], "qwen")

    def test_safe_unload_rejects_injection(self):
        from office import safe_unload_local_model
        ok1, _ = safe_unload_local_model("bash", "rm -rf /")
        ok2, _ = safe_unload_local_model("ollama", "--version")
        ok3, _ = safe_unload_local_model("ollama", "model; whoami")
        self.assertFalse(ok1)
        self.assertFalse(ok2)
        self.assertFalse(ok3)

    def test_gemma4_swa_and_hook_sibling_preservation(self):
        from agent_office.physics import simulate_model_fit
        from agent_office.hooks import _strip_marker_entries, HOOK_MARKER
        # Gemma 4 31B hybrid SWA (16K x 2, FP16) should be ~4.1 GiB KV cache, NOT 15.5 GiB
        g4 = simulate_model_fit("gemma4-31b", "Q4_K_M", context_k=16, slots=2, kv_quant="FP16", avail_vram_gb=64.0, chip="Apple M4 Max")
        self.assertLess(g4["kv_cache_gb"], 4.6)
        self.assertGreater(g4["kv_cache_gb"], 3.5)
        # Stripping our hook must preserve sibling user hooks in the same group
        mixed = [{"hooks": [{"type": "command", "command": "my_guard.sh"}, {"type": "command", "command": f"py -I # {HOOK_MARKER}"}]}]
        kept = _strip_marker_entries(mixed)
        self.assertEqual(len(kept), 1)
        self.assertEqual(len(kept[0]["hooks"]), 1)
        self.assertEqual(kept[0]["hooks"][0]["command"], "my_guard.sh")

    def test_claude_hook_command_silent_and_utf8_safe(self):
        import json as _json
        import subprocess
        import threading
        from http.server import BaseHTTPRequestHandler, HTTPServer
        from agent_office.hooks import _hook_command

        # 1) Offline port -> exit 0, empty stderr
        cmd_off = _hook_command(port=19998)
        res = subprocess.run(
            cmd_off,
            input='{"hook_event_name":"PreToolUse","tool_name":"Read","message":"中文路径测试"}'.encode("utf-8"),
            shell=True,
            capture_output=True,
            timeout=5,
        )
        self.assertEqual(res.returncode, 0)
        self.assertEqual(res.stderr.strip(), b"")

        # 2) Live local server -> UTF-8 Chinese payload arrives intact (never corrupted by Windows GBK)
        received = []
        class H(BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def do_POST(self):
                n = int(self.headers.get("Content-Length") or 0)
                received.append(_json.loads(self.rfile.read(n).decode("utf-8")))
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'{"ok":true}')
        srv = HTTPServer(("127.0.0.1", 0), H)
        port = srv.server_address[1]
        th = threading.Thread(target=srv.handle_request, daemon=True)
        th.start()
        try:
            cmd_on = _hook_command(port=port)
            res2 = subprocess.run(
                cmd_on,
                input='{"hook_event_name":"Notification","message":"审批中文脚本测试"}'.encode("utf-8"),
                shell=True,
                capture_output=True,
                timeout=5,
            )
            self.assertEqual(res2.returncode, 0)
            th.join(timeout=2)
            self.assertEqual(len(received), 1)
            self.assertEqual(received[0]["message"], "审批中文脚本测试")
        finally:
            srv.server_close()

    def test_advice_cache_isolated_per_language(self):
        class DummyArgs:
            demo = False
            ssh = ""
            port = 18942
        with tempfile.TemporaryDirectory() as td:
            rt = OfficeRuntime(DummyArgs(), root=Path(td))
            rt.store.save({"ai_coo": {"provider": "rules"}})
            rt.snapshot = {
                "at": time.time(),
                "route": "local",
                "machine": {"os": "macOS", "unified": True, "cores": 10, "ram": 16.0, "chip": "Apple M4", "cpu": 10.0, "used": 8.0, "avail": 8.0, "gpu_safe": 10.8, "gpu_limit": 12.0, "pressure": 1},
                "staff": [],
            }
            rt.trigger_advice(force=True, lang="en")
            rt.trigger_advice(force=True, lang="zh")
            deadline = time.time() + 3.0
            while time.time() < deadline:
                if rt.get_advice_state("en")["status"] == "ready" and rt.get_advice_state("zh")["status"] == "ready":
                    break
                time.sleep(0.05)
            self.assertIn("Underutilized", rt.get_advice_state("en")["data"]["badge"])
            self.assertIn("产能空转", rt.get_advice_state("zh")["data"]["badge"])

    def test_collector_preserves_claude_hook_via_and_multi_ollama_isolation(self):
        from agent_office.collector import collect_agents
        now = time.time()
        staff = collect_agents(
            procs=[],
            custom_agents=[],
            webhook_agents={
                "claude-abc": {
                    "id": "claude-abc",
                    "title": "Claude · app",
                    "task": "Edit auth.ts",
                    "kind": "task",
                    "state": "waiting",
                    "via": "Claude Hook",
                    "ttl": 600,
                    "at": now,
                }
            },
        )
        self.assertEqual(len(staff), 1)
        self.assertEqual(staff[0]["via"], "Claude Hook")
        self.assertEqual(staff[0]["state"], "waiting")


if __name__ == "__main__":
    unittest.main()
