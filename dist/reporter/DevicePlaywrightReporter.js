"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DevicePlaywrightReporter = void 0;
const http = __importStar(require("http"));
const https = __importStar(require("https"));
function suiteName(testFilePath) {
    // e.g. /path/to/tests/e2e/eventMonitor.test.ts → eventMonitor.test.ts
    return testFilePath.split('/').pop() ?? testFilePath;
}
class DevicePlaywrightReporter {
    constructor(_globalConfig, options = {}) {
        this.dashboardUrl = (options.dashboardUrl ??
            process.env.DEVICE_PLAYWRIGHT_DASHBOARD_URL ??
            'http://localhost:3333');
    }
    onRunStart(_results) {
        this.post({ type: 'run_start', timestamp: Date.now() });
    }
    onTestFileStart(test) {
        this.post({
            type: 'suite_start',
            suiteName: suiteName(test.path),
            timestamp: Date.now(),
        });
    }
    onTestCaseStart(test, testCaseStartInfo) {
        this.post({
            type: 'test_start',
            suiteName: suiteName(test.path),
            testName: testCaseStartInfo.fullName,
            timestamp: Date.now(),
        });
    }
    onTestFileResult(test, testResult) {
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
    onRunComplete(_contexts, results) {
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
    post(event) {
        const body = JSON.stringify(event);
        const url = new URL('/api/reporter', this.dashboardUrl);
        const lib = url.protocol === 'https:' ? https : http;
        const req = lib.request({ hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, () => { });
        req.on('error', () => { }); // silent fail if dashboard not running
        req.write(body);
        req.end();
    }
}
exports.DevicePlaywrightReporter = DevicePlaywrightReporter;
module.exports = DevicePlaywrightReporter;
exports.default = DevicePlaywrightReporter;
//# sourceMappingURL=DevicePlaywrightReporter.js.map