import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import { EventMonitor } from '../monitor/EventMonitor';
import { matchesFilter } from '../monitor/EventFilter';
import { EventService } from '../services/EventService';
import { EventLog, EventFilter } from '../types/events';
import { fullCode, getEventDescription } from '../utils/eventCodes';
import { TestTrace, TraceEntry } from './types';

/**
 * Records the action→event→assert chain during a single test.
 *
 * Usage in tests:
 * ```ts
 * const tracer = new TestTracer(eventService, [deviceId], 'should grant card access');
 * await tracer.start();
 *
 * tracer.logAction('detectCard', 'alice');
 * const event = await tracer.waitForEvent({ eventCode: 0x1006 });
 * tracer.logAssert('toHaveEventCode(0x1006)', event !== null);
 *
 * await tracer.finish('passed', {
 *   traceDir: './traces',
 *   dashboardUrl: 'http://localhost:3333',
 * }); // saves file + notifies dashboard
 * ```
 */
export class TestTracer {
  private entries: TraceEntry[] = [];
  private startTime = 0;
  private monitor: EventMonitor | null = null;

  constructor(
    private readonly eventService: EventService,
    private readonly deviceIds: number[],
    private readonly testName: string,
    private readonly suiteName: string = '',
  ) {}

  async start(): Promise<void> {
    this.startTime = Date.now();
    this.entries = [];

    // Auto-subscribe to device events and record them
    this.monitor = new EventMonitor(this.eventService, this.deviceIds, {
      onEvent: (event) => this.recordDeviceEvent(event),
    });
    await this.monitor.start();
  }

  private recordDeviceEvent(event: EventLog): void {
    const code = fullCode(event.eventCode, event.subCode);
    this.entries.push({
      kind: 'event',
      offsetMs: Date.now() - this.startTime,
      name: getEventDescription(code),
      detail: `dev:${event.deviceId}`,
      eventCode: code,
      userId: event.userId || undefined,
    });
  }

  /** Record a device action (e.g., detectCard, detectFinger) */
  logAction(name: string, detail?: string): void {
    this.entries.push({
      kind: 'action',
      offsetMs: Date.now() - this.startTime,
      name,
      detail,
    });
  }

  /** Record an assertion result */
  logAssert(name: string, passed: boolean, detail?: string): void {
    this.entries.push({
      kind: 'assert',
      offsetMs: Date.now() - this.startTime,
      name,
      passed,
      detail,
    });
  }

  /**
   * Wait for a matching event within timeout.
   * Events are still recorded to trace even when they do not match this filter.
   */
  async waitForEvent(filter: EventFilter = {}, timeoutMs = 5000): Promise<EventLog | null> {
    if (!this.monitor) throw new Error('TestTracer not started');

    const deadline = Date.now() + timeoutMs;
    while (true) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return null;

      const event = await this.monitor.waitForEvent(remaining);
      if (!event) return null;
      if (matchesFilter(event, filter)) return event;
    }
  }

  /**
   * Finish tracing: stop monitor, optionally save trace file and notify dashboard.
   */
  async finish(
    result: 'passed' | 'failed',
    options: { traceDir?: string; dashboardUrl?: string; error?: string } = {}
  ): Promise<TestTrace> {
    await this.monitor?.stop();
    this.monitor = null;

    const endTime = Date.now();
    const trace: TestTrace = {
      testName: this.testName,
      suiteName: this.suiteName,
      startTime: this.startTime,
      endTime,
      result,
      duration: endTime - this.startTime,
      deviceIds: this.deviceIds,
      entries: this.entries,
      error: options.error,
    };

    if (options.traceDir) {
      this.saveTrace(trace, options.traceDir);
    }

    if (options.dashboardUrl) {
      this.postTrace(trace, options.dashboardUrl);
    }

    return trace;
  }

  private saveTrace(trace: TestTrace, traceDir: string): void {
    fs.mkdirSync(traceDir, { recursive: true });
    const safe = this.testName.replace(/[^a-z0-9_-]/gi, '_').slice(0, 80);
    const filename = `${safe}_${trace.startTime}.json`;
    fs.writeFileSync(path.join(traceDir, filename), JSON.stringify(trace, null, 2));
  }

  private postTrace(trace: TestTrace, dashboardUrl: string): void {
    const body = JSON.stringify(trace);
    const url = new URL('/api/trace', dashboardUrl);
    const req = http.request(
      { hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      () => {}
    );
    req.on('error', () => {});
    req.write(body);
    req.end();
  }
}
