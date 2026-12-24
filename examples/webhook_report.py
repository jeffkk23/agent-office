"""Minimal zero-dependency Python helper to report agent status to Agent Office."""
import json
import urllib.request


def report(agent_id: str, title: str, state: str = "busy", task: str = "", url: str = "http://127.0.0.1:18942/api/report"):
    payload = json.dumps({"id": agent_id, "title": title, "state": state, "task": task}).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=2) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    print(report("eval-runner", "Batch Eval", "busy", "Scoring 100 prompts"))
