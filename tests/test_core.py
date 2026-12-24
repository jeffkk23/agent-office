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
        rt = OfficeRuntime(DummyArgs())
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


if __name__ == "__main__":
    unittest.main()
