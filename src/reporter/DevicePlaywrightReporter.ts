/**
 * Jest custom reporter for device-playwright.
 *
 * Sends test lifecycle events to the DashboardServer in real-time.
 * Add to jest config:
 *
 * ```json
 * "reporters": ["default", ["<rootDir>/src/reporter/DevicePlaywrightReporter.ts", {
 *   "dashboardUrl": "http://localhost:3333"
 * }]]
 * ```
 *
 * Or in package.json jest config:
 * ```json
 * "reporters": ["default", "<rootDir>/dist/reporter/DevicePlaywrightReporter.js"]
 * ```
 */

import * as http from 'http';
import * as https from 'https';
import { TestReporterEvent } from './types';

interface ReporterOptions {
  dashboardUrl?: string;  // default: http://localhost:3333
}

// Jest test result shape (minimal)
interface JestTestCaseResult {
  fullName: string;
  status: 'passed' | 'failed' | 'pending' | 'skipped';
  duration?: number;
  failureMessages: string[];
}

interface JestTestResult {
  testFilePath: string;
  testResults: JestTestCaseResult[];
  testExecError?: { message: string };
  perfStats: { start: number; end: number };
}

interface JestAggregatedResult {
  numPassedTests: number;
  numFailedTests: number;
  numPendingTests: number;
  startTime: number;
}

function suiteName(testFilePath: string): string {
  // e.g. /path/to/tests/e2e/eventMonitor.test.ts → eventMonitor.test.ts
  return testFilePath.split('/').pop() ?? testFilePath;
}

export class DevicePlaywrightReporter {
  private readonly dashboardUrl: string;

  constructor(_globalConfig: unknown, options: ReporterOptions = {}) {
    this.dashboardUrl = (
      options.dashboardUrl ??
      process.env.DEVICE_PLAYWRIGHT_DASHBOARD_URL ??
      'http://localhost:3333'
    );
  }

  onRunStart(_results: JestAggregatedResult): void {
    this.post({ type: 'run_start', timestamp: Date.now() });
  }

  onTestFileStart(test: { path: string }): void {
    this.post({
      type: 'suite_start',
      suiteName: suiteName(test.path),
      timestamp: Date.now(),
    });
  }

  onTestCaseStart(test: { path: string }, testCaseStartInfo: { fullName: string }): void {
    this.post({
      type: 'test_start',
      suiteName: suiteName(test.path),
      testName: testCaseStartInfo.fullName,
      timestamp: Date.now(),
    });
  }

  onTestFileResult(test: { path: string }, testResult: JestTestResult): void {
    const suite = suiteName(test.path);

    for (const tc of testResult.testResults) {
      this.post({
        type: 'test_done',
        suiteName: suite,
        testName: tc.fullName,
        status: tc.status === 'pending' ? 'skipped' : tc.status,
        duration: tc.duration ?? 0,
        error: tc.failureMessages[0],
        timestamp: Date.now(),
      });
    }

    const passed = testResult.testResults.filter(t => t.status === 'passed').length;
    const failed = testResult.testResults.filter(t => t.status === 'failed').length;
    const duration = testResult.perfStats.end - testResult.perfStats.start;

    this.post({
      type: 'suite_done',
      suiteName: suite,
      passed,
      failed,
      duration,
      timestamp: Date.now(),
    });
  }

  onRunComplete(_contexts: unknown, results: JestAggregatedResult): void {
    this.post({
      type: 'run_complete',
      passed: results.numPassedTests,
      failed: results.numFailedTests,
      skipped: results.numPendingTests,
      duration: Date.now() - results.startTime,
      timestamp: Date.now(),
    });
  }

  /** Fire-and-forget HTTP POST to dashboard /api/reporter */
  private post(event: TestReporterEvent): void {
    const body = JSON.stringify(event);
    const url = new URL('/api/reporter', this.dashboardUrl);
    const lib = url.protocol === 'https:' ? https : http;

    const req = lib.request(
      { hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      () => {}
    );
    req.on('error', () => {}); // silent fail if dashboard not running
    req.write(body);
    req.end();
  }
}

module.exports = DevicePlaywrightReporter;
export default DevicePlaywrightReporter;
