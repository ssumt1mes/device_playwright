/** Shared types for Jest reporter ↔ DashboardServer communication */

export type TestStatus = 'pending' | 'running' | 'passed' | 'failed' | 'skipped';

export interface TestReporterEvent {
  type:
    | 'run_start'
    | 'suite_start'
    | 'test_start'
    | 'test_done'
    | 'suite_done'
    | 'run_complete';
  timestamp: number;
  suiteName?: string;
  testName?: string;
  status?: TestStatus;
  duration?: number;      // ms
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

// ── Trace types ──────────────────────────────────────────────────────────────

export type TraceEntryKind = 'action' | 'event' | 'assert' | 'error';

export interface TraceEntry {
  kind: TraceEntryKind;
  offsetMs: number;       // ms from test start
  name: string;
  detail?: string;
  passed?: boolean;       // for assert
  eventCode?: number;     // for event
  userId?: string;        // for event
}

export interface TestTrace {
  testName: string;
  suiteName: string;
  startTime: number;      // unix ms
  endTime: number;
  result: 'passed' | 'failed';
  duration: number;       // ms
  deviceIds: number[];
  entries: TraceEntry[];
  error?: string;
}
