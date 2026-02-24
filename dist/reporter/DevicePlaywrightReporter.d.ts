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
interface ReporterOptions {
    dashboardUrl?: string;
}
interface JestTestCaseResult {
    fullName: string;
    status: 'passed' | 'failed' | 'pending' | 'skipped';
    duration?: number;
    failureMessages: string[];
}
interface JestTestResult {
    testFilePath: string;
    testResults: JestTestCaseResult[];
    testExecError?: {
        message: string;
    };
    perfStats: {
        start: number;
        end: number;
    };
}
interface JestAggregatedResult {
    numPassedTests: number;
    numFailedTests: number;
    numPendingTests: number;
    startTime: number;
}
export declare class DevicePlaywrightReporter {
    private readonly dashboardUrl;
    constructor(_globalConfig: unknown, options?: ReporterOptions);
    onRunStart(_results: JestAggregatedResult): void;
    onTestFileStart(test: {
        path: string;
    }): void;
    onTestCaseStart(test: {
        path: string;
    }, testCaseStartInfo: {
        fullName: string;
    }): void;
    onTestFileResult(test: {
        path: string;
    }, testResult: JestTestResult): void;
    onRunComplete(_contexts: unknown, results: JestAggregatedResult): void;
    /** Fire-and-forget HTTP POST to dashboard /api/reporter */
    private post;
}
export default DevicePlaywrightReporter;
//# sourceMappingURL=DevicePlaywrightReporter.d.ts.map