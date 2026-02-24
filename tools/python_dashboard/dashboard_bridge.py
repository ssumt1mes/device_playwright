from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Dict, Optional, Tuple


def now_ms() -> int:
    return int(time.time() * 1000)


def split_unittest_id(test_id: str) -> Tuple[str, str]:
    parts = test_id.split(".")
    if len(parts) <= 1:
        return "(root)", test_id
    return ".".join(parts[:-1]), parts[-1]


def split_pytest_nodeid(nodeid: str) -> Tuple[str, str]:
    parts = nodeid.split("::")
    if len(parts) <= 1:
        return nodeid, nodeid
    return "::".join(parts[:-1]), parts[-1]


def clamp_text(text: Optional[str], limit: int = 4000) -> Optional[str]:
    if text is None:
        return None
    if len(text) <= limit:
        return text
    return text[: limit - 12] + "\n...<trimmed>"


@dataclass
class SuiteStats:
    start_time_ms: int
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    duration_ms: int = 0


class DashboardClient:
    def __init__(
        self,
        dashboard_url: Optional[str] = None,
        timeout_sec: float = 2.0,
        enabled: bool = True,
    ) -> None:
        self.dashboard_url = (
            dashboard_url
            or os.environ.get("DEVICE_PLAYWRIGHT_DASHBOARD_URL")
            or "http://localhost:3333"
        ).rstrip("/")
        self.timeout_sec = timeout_sec
        self.enabled = enabled

    def post_reporter(self, event: Dict[str, object]) -> None:
        self._post_json("/api/reporter", event)

    def post_trace(self, trace: Dict[str, object]) -> None:
        self._post_json("/api/trace", trace)

    def _post_json(self, path: str, payload: Dict[str, object]) -> None:
        if not self.enabled:
            return

        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            self.dashboard_url + path,
            data=body,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Content-Length": str(len(body)),
            },
        )

        try:
            with urllib.request.urlopen(req, timeout=self.timeout_sec) as resp:
                if resp.status >= 400:
                    raise RuntimeError(f"HTTP {resp.status} for {path}")
        except (urllib.error.URLError, TimeoutError, RuntimeError):
            # Dashboard should never break test execution.
            pass
