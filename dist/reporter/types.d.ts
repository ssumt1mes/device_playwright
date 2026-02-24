/** Shared types for Jest reporter ↔ DashboardServer communication */
export type TestStatus = 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
export interface TestReporterEvent {
    type: 'run_start' | 'suite_start' | 'test_start' | 'test_done' | 'suite_done' | 'run_complete';
    timestamp: number;
    suiteName?: string;
    testName?: string;
    status?: TestStatus;
    duration?: number;
    error?: string;
    passed?: number;
    failed?: number;
    skipped?: number;
}
export interface TestRecord {
    suiteName: string;
    testName: string;
    status: TestStatus;
    startTime: number;
    duration?: number;
    error?: string;
}
export interface SuiteRecord {
    suiteName: string;
    status: 'running' | 'done';
    tests: TestRecord[];
    startTime: number;
    duration?: number;
}
export type TraceEntryKind = 'action' | 'event' | 'assert' | 'error';
export interface TraceEntry {
    kind: TraceEntryKind;
    offsetMs: number;
    name: string;
    detail?: string;
    passed?: boolean;
    eventCode?: number;
    userId?: string;
}
export interface TestTrace {
    testName: string;
    suiteName: string;
    startTime: number;
    endTime: number;
    result: 'passed' | 'failed';
    duration: number;
    deviceIds: number[];
    entries: TraceEntry[];
    error?: string;
}
//# sourceMappingURL=types.d.ts.map