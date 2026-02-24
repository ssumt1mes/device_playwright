import { EventService } from '../services/EventService';
import { EventLog, EventFilter } from '../types/events';
import { TestTrace } from './types';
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
export declare class TestTracer {
    private readonly eventService;
    private readonly deviceIds;
    private readonly testName;
    private readonly suiteName;
    private entries;
    private startTime;
    private monitor;
    constructor(eventService: EventService, deviceIds: number[], testName: string, suiteName?: string);
    start(): Promise<void>;
    private recordDeviceEvent;
    /** Record a device action (e.g., detectCard, detectFinger) */
    logAction(name: string, detail?: string): void;
    /** Record an assertion result */
    logAssert(name: string, passed: boolean, detail?: string): void;
    /**
     * Wait for a matching event within timeout.
     * Events are still recorded to trace even when they do not match this filter.
     */
    waitForEvent(filter?: EventFilter, timeoutMs?: number): Promise<EventLog | null>;
    /**
     * Finish tracing: stop monitor, optionally save trace file and notify dashboard.
     */
    finish(result: 'passed' | 'failed', options?: {
        traceDir?: string;
        dashboardUrl?: string;
        error?: string;
    }): Promise<TestTrace>;
    private saveTrace;
    private postTrace;
}
//# sourceMappingURL=TestTracer.d.ts.map