"""Zero-dependency SQLite 7-day time-series blackbox for Agent Office.

Stores window-accurate hardware & per-model samples so queries over the last N hours
never mix stale 8-day-old model stats or misreport idle duration.
"""
from __future__ import annotations

from contextlib import contextmanager
import sqlite3
import threading
import time
from pathlib import Path
from typing import Any, Dict, Iterator


class HistoryStore:
    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        self._lock = threading.Lock()
        self._last_record_ts = 0.0
        self._init_db()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(str(self.db_path), timeout=5.0)
        try:
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA synchronous=NORMAL;")
            yield conn
            conn.commit()
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._lock, self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS metrics (
                    ts REAL PRIMARY KEY,
                    cpu REAL,
                    gpu REAL,
                    ram_pct REAL,
                    gpu_pct REAL,
                    busy_count INTEGER,
                    total_count INTEGER,
                    pressure INTEGER
                );
                CREATE TABLE IF NOT EXISTS model_samples (
                    ts REAL,
                    model_id TEXT,
                    title TEXT,
                    gb REAL,
                    is_busy INTEGER,
                    PRIMARY KEY (ts, model_id)
                );
                CREATE INDEX IF NOT EXISTS idx_model_samples_ts ON model_samples(ts);
                CREATE TABLE IF NOT EXISTS incidents (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ts REAL,
                    kind TEXT,
                    detail TEXT
                );
                """
            )

    def record_snapshot(self, snapshot: Dict[str, Any], cap: Dict[str, Any]) -> None:
        now = float(snapshot.get("at") or time.time())
        with self._lock:
            if now - self._last_record_ts < 20.0:
                return
            self._last_record_ts = now

            m = snapshot.get("machine") or {}
            staff = snapshot.get("staff") or []
            busy_n = sum(1 for o in staff if o.get("state") in ("busy", "loading", "waiting"))
            cutoff = now - 7 * 86400

            with self._connect() as conn:
                conn.execute(
                    "INSERT OR REPLACE INTO metrics VALUES (?,?,?,?,?,?,?,?)",
                    (
                        now,
                        float(m.get("cpu") or 0.0),
                        float(m.get("gpu") or 0.0) if m.get("gpu") is not None else None,
                        float(cap.get("ram_pct") or 0.0),
                        float(cap.get("gpu_pct") or 0.0),
                        busy_n,
                        len(staff),
                        int(m.get("pressure") or 1),
                    ),
                )
                for o in staff:
                    if o.get("kind") != "model":
                        continue
                    mid = str(o.get("model_id") or o.get("id"))
                    is_busy = 1 if o.get("state") in ("busy", "loading") else 0
                    conn.execute(
                        "INSERT OR REPLACE INTO model_samples VALUES (?,?,?,?,?)",
                        (now, mid, str(o.get("title") or mid), float(o.get("gb") or 0.0), is_busy),
                    )
                if int(m.get("pressure") or 1) >= 2 or float(cap.get("ram_pct") or 0) >= 88:
                    conn.execute(
                        "INSERT INTO incidents (ts, kind, detail) VALUES (?,?,?)",
                        (now, "memory_pressure", f"RAM {cap.get('ram_pct')}% / GPU {cap.get('gpu_pct')}%"),
                    )
                conn.execute("DELETE FROM metrics WHERE ts < ?", (cutoff,))
                conn.execute("DELETE FROM model_samples WHERE ts < ?", (cutoff,))
                conn.execute("DELETE FROM incidents WHERE ts < ?", (cutoff,))

    def get_summary(self, hours: int = 24) -> Dict[str, Any]:
        now = time.time()
        since = now - hours * 3600
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT ts, cpu, gpu, ram_pct, gpu_pct, busy_count FROM metrics WHERE ts >= ? ORDER BY ts ASC",
                (since,),
            ).fetchall()
            step = max(1, len(rows) // 48) if rows else 1
            series = [
                {
                    "ts": round(r[0], 0),
                    "cpu": round(r[1] or 0, 1),
                    "gpu": round(r[2], 1) if r[2] is not None else None,
                    "ram_pct": round(r[3] or 0, 1),
                    "busy": int(r[5] or 0),
                }
                for r in rows[::step]
            ]
            peak_ram = max((r[3] or 0 for r in rows), default=0.0)
            peak_cpu = max((r[1] or 0 for r in rows), default=0.0)
            avg_cpu = round(sum((r[1] or 0 for r in rows)) / len(rows), 1) if rows else 0.0

            model_rows = conn.execute(
                """
                SELECT
                    model_id,
                    MAX(title) AS title,
                    MAX(gb) AS gb,
                    COUNT(*) AS seen_samples,
                    SUM(is_busy) AS busy_samples,
                    MIN(ts) AS first_seen,
                    MAX(CASE WHEN is_busy = 1 THEN ts ELSE NULL END) AS last_busy
                FROM model_samples
                WHERE ts >= ?
                GROUP BY model_id
                ORDER BY gb DESC
                """,
                (since,),
            ).fetchall()
            models = []
            for mid, title, gb, seen, busy, first_seen, last_busy in model_rows:
                # If never busy in this window, idle time is measured since first_seen (never falsely 0!)
                ref_ts = last_busy if last_busy is not None else first_seen
                idle_min = round(max(0.0, (now - ref_ts) / 60.0), 1)
                models.append(
                    {
                        "model_id": mid,
                        "title": title,
                        "gb": round(gb or 0.0, 1),
                        "seen_samples": int(seen),
                        "busy_samples": int(busy or 0),
                        "busy_ratio": round(100.0 * (busy or 0) / max(seen, 1), 1),
                        "idle_min": idle_min,
                    }
                )
            inc_count = conn.execute(
                "SELECT COUNT(*) FROM incidents WHERE ts >= ?", (since,)
            ).fetchone()[0]

        return {
            "hours": hours,
            "samples": len(rows),
            "avg_cpu": avg_cpu,
            "peak_cpu": round(peak_cpu, 1),
            "peak_ram_pct": round(peak_ram, 1),
            "pressure_incidents": int(inc_count),
            "series": series,
            "models": models,
        }
