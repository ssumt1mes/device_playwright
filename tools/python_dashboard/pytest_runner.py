from __future__ import annotations

import argparse
import sys
from collections import Counter, defaultdict
from typing import Dict, Optional, Sequence, Set, Tuple

try:
    from .dashboard_bridge import (
        DashboardClient,
        SuiteStats,
        clamp_text,
        now_ms,
        split_pytest_nodeid,
    )
except ImportError:
    from dashboard_bridge import (
        DashboardClient,
        SuiteStats,
        clamp_text,
        now_ms,
        split_pytest_nodeid,
    )


def extend_sys_path(paths: Sequence[str]) -> None:
    for raw in paths:
        path = raw.strip()
        if path and path not in sys.path:
            sys.path.insert(0, path)


class DashboardPytestPlugin:
    def __init__(self, dashboard: DashboardClient, emit_trace: bool = True) -> None:
        self.dashboard = dashboard
        self.emit_trace = emit_trace
        self.run_start_ms = 0
        self.passed_count = 0
        self.failed_count = 0
        self.skipped_count = 0

        self._suite_totals: Dict[str, int] = {}
        self._suite_stats: Dict[str, SuiteStats] = {}
        self._suite_done: Set[str] = set()
        self._suite_completed = defaultdict(int)
        self._test_start_ms: Dict[str, int] = {}
        self._finished_tests: Set[str] = set()

    def pytest_collection_modifyitems(self, session, config, items) -> None:
        counts = Counter()
        for item in items:
            suite_name, _ = split_pytest_nodeid(item.nodeid)
            counts[suite_name] += 1
        self._suite_totals = dict(counts)

    def pytest_sessionstart(self, session) -> None:
        self.run_start_ms = now_ms()
        self.dashboard.post_reporter({"type": "run_start", "timestamp": self.run_start_ms})

    def pytest_runtest_logstart(self, nodeid: str, location) -> None:
        timestamp = now_ms()
        suite_name, test_name = split_pytest_nodeid(nodeid)

        if suite_name not in self._suite_stats:
            self._suite_stats[suite_name] = SuiteStats(start_time_ms=timestamp)
            self.dashboard.post_reporter(
                {"type": "suite_start", "suiteName": suite_name, "timestamp": timestamp}
            )

        self._test_start_ms[nodeid] = timestamp
        self.dashboard.post_reporter(
            {
                "type": "test_start",
                "suiteName": suite_name,
                "testName": test_name,
                "timestamp": timestamp,
            }
        )

    def pytest_runtest_logreport(self, report) -> None:
        status, error = self._status_from_report(report)
        if status is None:
            return
        self._complete_test(report, status, error)

    def pytest_sessionfinish(self, session, exitstatus) -> None:
        finished_at = now_ms()
        self.finalize_open_suites(finished_at)
        self.dashboard.post_reporter(
            {
                "type": "run_complete",
                "passed": self.passed_count,
                "failed": self.failed_count,
                "skipped": self.skipped_count,
                "duration": max(0, finished_at - self.run_start_ms),
                "timestamp": finished_at,
            }
        )

    def finalize_open_suites(self, timestamp: Optional[int] = None) -> None:
        done_at = timestamp if timestamp is not None else now_ms()
        for suite_name, stats in self._suite_stats.items():
            if suite_name in self._suite_done:
                continue
            stats.duration_ms = max(0, done_at - stats.start_time_ms)
            self._emit_suite_done(suite_name, stats, done_at)

    def _status_from_report(self, report) -> Tuple[Optional[str], Optional[str]]:
        nodeid = report.nodeid
        if nodeid in self._finished_tests:
            return None, None

        was_xfail = getattr(report, "wasxfail", False)
        when = report.when

        if when == "call":
            if was_xfail:
                if report.outcome == "passed":
                    return "failed", "unexpected pass (XPASS)"
                return "skipped", f"expected failure: {was_xfail}"
            if report.passed:
                return "passed", None
            if report.failed:
                return "failed", self._format_longrepr(report)
            if report.skipped:
                return "skipped", self._format_longrepr(report)

        if when == "setup":
            if report.skipped:
                return "skipped", self._format_longrepr(report)
            if report.failed:
                return "failed", self._format_longrepr(report)

        if when == "teardown" and report.failed:
            return "failed", self._format_longrepr(report)

        return None, None

    def _format_longrepr(self, report) -> Optional[str]:
        text = None
        longrepr_text = getattr(report, "longreprtext", None)
        if longrepr_text:
            text = longrepr_text
        else:
            longrepr = getattr(report, "longrepr", None)
            if longrepr is not None:
                text = str(longrepr)
        return clamp_text(text)

    def _complete_test(self, report, status: str, error: Optional[str]) -> None:
        nodeid = report.nodeid
        if nodeid in self._finished_tests:
            return
        self._finished_tests.add(nodeid)

        suite_name, test_name = split_pytest_nodeid(nodeid)
        end_ts = now_ms()
        start_ts = self._test_start_ms.pop(nodeid, end_ts)
        report_duration = int(max(0.0, getattr(report, "duration", 0.0)) * 1000)
        duration_ms = report_duration if report_duration > 0 else max(0, end_ts - start_ts)
        error_text = clamp_text(error)

        suite_stats = self._suite_stats.setdefault(suite_name, SuiteStats(start_time_ms=start_ts))

        if status == "passed":
            suite_stats.passed += 1
            self.passed_count += 1
        elif status == "failed":
            suite_stats.failed += 1
            self.failed_count += 1
        else:
            suite_stats.skipped += 1
            self.skipped_count += 1

        self.dashboard.post_reporter(
            {
                "type": "test_done",
                "suiteName": suite_name,
                "testName": test_name,
                "status": status,
                "duration": duration_ms,
                "error": error_text,
                "timestamp": end_ts,
            }
        )

        if self.emit_trace and status in {"passed", "failed"}:
            entries = [
                {"kind": "action", "offsetMs": 0, "name": "pytest.start", "detail": nodeid},
                {
                    "kind": "assert",
                    "offsetMs": duration_ms,
                    "name": "pytest.result",
                    "passed": status == "passed",
                    "detail": status,
                },
            ]
            if status == "failed" and error_text:
                entries.append(
                    {
                        "kind": "error",
                        "offsetMs": duration_ms,
                        "name": "pytest.error",
                        "detail": clamp_text(error_text, 2000),
                    }
                )

            self.dashboard.post_trace(
                {
                    "testName": test_name,
                    "suiteName": suite_name,
                    "startTime": start_ts,
                    "endTime": end_ts,
                    "result": "passed" if status == "passed" else "failed",
                    "duration": duration_ms,
                    "deviceIds": [],
                    "entries": entries,
                    "error": error_text if status == "failed" else None,
                }
            )

        self._suite_completed[suite_name] += 1
        expected = self._suite_totals.get(suite_name, 0)
        if (
            expected > 0
            and self._suite_completed[suite_name] >= expected
            and suite_name not in self._suite_done
        ):
            suite_stats.duration_ms = max(0, end_ts - suite_stats.start_time_ms)
            self._emit_suite_done(suite_name, suite_stats, end_ts)

    def _emit_suite_done(self, suite_name: str, stats: SuiteStats, timestamp: int) -> None:
        self._suite_done.add(suite_name)
        self.dashboard.post_reporter(
            {
                "type": "suite_done",
                "suiteName": suite_name,
                "passed": stats.passed,
                "failed": stats.failed,
                "skipped": stats.skipped,
                "duration": max(0, stats.duration_ms),
                "timestamp": timestamp,
            }
        )


def parse_args(argv: Optional[Sequence[str]]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run pytest with device_playwright dashboard reporter/trace bridge."
    )
    parser.add_argument("--dashboard-url", help="Dashboard base URL, e.g. http://localhost:3333")
    parser.add_argument(
        "--no-dashboard",
        action="store_true",
        help="Disable dashboard POST calls (run tests only).",
    )
    parser.add_argument(
        "--no-trace",
        action="store_true",
        help="Disable /api/trace uploads for pass/fail tests.",
    )
    parser.add_argument(
        "--add-path",
        action="append",
        default=[],
        help="Prepend path to sys.path (repeatable).",
    )
    parser.add_argument(
        "pytest_args",
        nargs=argparse.REMAINDER,
        help="Arguments forwarded to pytest (prefix with -- to avoid parser conflicts).",
    )
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    extend_sys_path(args.add_path)

    pytest_args = list(args.pytest_args)
    if pytest_args and pytest_args[0] == "--":
        pytest_args = pytest_args[1:]

    try:
        import pytest
    except ImportError:
        print("pytest is not installed. Install it with: pip install pytest", file=sys.stderr)
        return 2

    dashboard = DashboardClient(
        dashboard_url=args.dashboard_url,
        enabled=not args.no_dashboard,
    )
    plugin = DashboardPytestPlugin(dashboard=dashboard, emit_trace=not args.no_trace)
    return int(pytest.main(pytest_args, plugins=[plugin]))


if __name__ == "__main__":
    raise SystemExit(main())
