from __future__ import annotations

import argparse
import sys
import unittest
from collections import Counter, defaultdict
from typing import Dict, Iterable, Optional, Sequence, Set

try:
    from .dashboard_bridge import (
        DashboardClient,
        SuiteStats,
        clamp_text,
        now_ms,
        split_unittest_id,
    )
except ImportError:
    from dashboard_bridge import (
        DashboardClient,
        SuiteStats,
        clamp_text,
        now_ms,
        split_unittest_id,
    )


def iter_tests(suite: unittest.TestSuite) -> Iterable[unittest.TestCase]:
    for test in suite:
        if isinstance(test, unittest.TestSuite):
            yield from iter_tests(test)
        else:
            yield test


def build_suite(
    loader: unittest.TestLoader,
    start_dir: str,
    pattern: str,
    top_level_dir: Optional[str],
    test_names: Sequence[str],
) -> unittest.TestSuite:
    if test_names:
        return loader.loadTestsFromNames(list(test_names))
    if top_level_dir:
        return loader.discover(start_dir=start_dir, pattern=pattern, top_level_dir=top_level_dir)
    return loader.discover(start_dir=start_dir, pattern=pattern)


def extend_sys_path(paths: Sequence[str]) -> None:
    for raw in paths:
        path = raw.strip()
        if path and path not in sys.path:
            sys.path.insert(0, path)


class DashboardTextResult(unittest.TextTestResult):
    def __init__(
        self,
        *args,
        dashboard: DashboardClient,
        suite_totals: Dict[str, int],
        emit_trace: bool,
        **kwargs,
    ) -> None:
        super().__init__(*args, **kwargs)
        self.dashboard = dashboard
        self.suite_totals = suite_totals
        self.emit_trace = emit_trace
        self.passed_count = 0
        self.failed_count = 0
        self.skipped_count = 0
        self._suite_stats: Dict[str, SuiteStats] = {}
        self._suite_done: Set[str] = set()
        self._suite_completed = defaultdict(int)
        self._test_start_ms: Dict[str, int] = {}
        self._finished_tests: Set[str] = set()

    def startTest(self, test: unittest.case.TestCase) -> None:
        super().startTest(test)
        test_id = test.id()
        suite_name, test_name = split_unittest_id(test_id)
        timestamp = now_ms()

        if suite_name not in self._suite_stats:
            self._suite_stats[suite_name] = SuiteStats(start_time_ms=timestamp)
            self.dashboard.post_reporter(
                {"type": "suite_start", "suiteName": suite_name, "timestamp": timestamp}
            )

        self._test_start_ms[test_id] = timestamp
        self.dashboard.post_reporter(
            {
                "type": "test_start",
                "suiteName": suite_name,
                "testName": test_name,
                "timestamp": timestamp,
            }
        )

    def addSuccess(self, test: unittest.case.TestCase) -> None:
        super().addSuccess(test)
        self._complete_test(test, "passed", None)

    def addFailure(self, test: unittest.case.TestCase, err) -> None:
        super().addFailure(test, err)
        self._complete_test(test, "failed", self._exc_info_to_string(err, test))

    def addError(self, test: unittest.case.TestCase, err) -> None:
        super().addError(test, err)
        self._complete_test(test, "failed", self._exc_info_to_string(err, test))

    def addSkip(self, test: unittest.case.TestCase, reason: str) -> None:
        super().addSkip(test, reason)
        detail = f"skipped: {reason}" if reason else "skipped"
        self._complete_test(test, "skipped", detail)

    def addExpectedFailure(self, test: unittest.case.TestCase, err) -> None:
        super().addExpectedFailure(test, err)
        self._complete_test(test, "skipped", "expected failure")

    def addUnexpectedSuccess(self, test: unittest.case.TestCase) -> None:
        super().addUnexpectedSuccess(test)
        self._complete_test(test, "failed", "unexpected success")

    def addSubTest(self, test: unittest.case.TestCase, subtest, err) -> None:
        super().addSubTest(test, subtest, err)
        if err is None:
            return

        test_id = test.id()
        if test_id in self._finished_tests:
            return

        detail = self._exc_info_to_string(err, test)
        label = str(subtest).strip()
        if label:
            detail = f"{label}\n{detail}"
        self._complete_test(test, "failed", detail)

    def stopTestRun(self) -> None:
        self.finalize_open_suites()
        super().stopTestRun()

    def finalize_open_suites(self, timestamp: Optional[int] = None) -> None:
        done_at = timestamp if timestamp is not None else now_ms()
        for suite_name, stats in self._suite_stats.items():
            if suite_name in self._suite_done:
                continue
            stats.duration_ms = max(0, done_at - stats.start_time_ms)
            self._emit_suite_done(suite_name, stats, done_at)

    def _complete_test(
        self,
        test: unittest.case.TestCase,
        status: str,
        error: Optional[str],
    ) -> None:
        test_id = test.id()
        if test_id in self._finished_tests:
            return
        self._finished_tests.add(test_id)

        suite_name, test_name = split_unittest_id(test_id)
        end_ts = now_ms()
        start_ts = self._test_start_ms.pop(test_id, end_ts)
        duration_ms = max(0, end_ts - start_ts)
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
                {"kind": "action", "offsetMs": 0, "name": "unittest.start", "detail": test_id},
                {
                    "kind": "assert",
                    "offsetMs": duration_ms,
                    "name": "unittest.result",
                    "passed": status == "passed",
                    "detail": status,
                },
            ]
            if status == "failed" and error_text:
                entries.append(
                    {
                        "kind": "error",
                        "offsetMs": duration_ms,
                        "name": "unittest.error",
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
        expected = self.suite_totals.get(suite_name, 0)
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
        description="Run unittest with device_playwright dashboard reporter/trace bridge."
    )
    parser.add_argument("tests", nargs="*", help="Optional dotted test names to run.")
    parser.add_argument("-s", "--start-dir", default=".", help="Discovery start directory.")
    parser.add_argument("-p", "--pattern", default="test*.py", help="Discovery filename pattern.")
    parser.add_argument("-t", "--top-level-dir", help="Project top-level directory for discovery.")
    parser.add_argument("-v", "--verbosity", type=int, default=1, help="unittest verbosity level.")
    parser.add_argument("--failfast", action="store_true", help="Stop on first failure/error.")
    parser.add_argument("--buffer", action="store_true", help="Buffer stdout/stderr during tests.")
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
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    extend_sys_path(args.add_path)

    loader = unittest.TestLoader()
    suite = build_suite(
        loader=loader,
        start_dir=args.start_dir,
        pattern=args.pattern,
        top_level_dir=args.top_level_dir,
        test_names=args.tests,
    )

    suite_totals = Counter()
    for test in iter_tests(suite):
        suite_name, _ = split_unittest_id(test.id())
        suite_totals[suite_name] += 1

    dashboard = DashboardClient(
        dashboard_url=args.dashboard_url,
        enabled=not args.no_dashboard,
    )

    run_start = now_ms()
    dashboard.post_reporter({"type": "run_start", "timestamp": run_start})

    def result_factory(*factory_args, **factory_kwargs):
        return DashboardTextResult(
            *factory_args,
            dashboard=dashboard,
            suite_totals=dict(suite_totals),
            emit_trace=not args.no_trace,
            **factory_kwargs,
        )

    runner = unittest.TextTestRunner(
        verbosity=args.verbosity,
        failfast=args.failfast,
        buffer=args.buffer,
        resultclass=result_factory,
    )
    result: DashboardTextResult = runner.run(suite)
    result.finalize_open_suites()

    run_end = now_ms()
    dashboard.post_reporter(
        {
            "type": "run_complete",
            "passed": result.passed_count,
            "failed": result.failed_count,
            "skipped": result.skipped_count,
            "duration": max(0, run_end - run_start),
            "timestamp": run_end,
        }
    )

    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main())
