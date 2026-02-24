import { EventLog, EventFilter } from '../types/events';
import { EventService } from '../services/EventService';
export interface EventMonitorOptions extends EventFilter {
    /** Whether to suppress unmatched event logs (default: false) */
    quiet?: boolean;
    /** gRPC stream queue size (default: 16) */
    queueSize?: number;
    /** Hook called for every incoming event */
    onEvent?: (event: EventLog, matched: boolean) => void;
}
/**
 * TypeScript port of Python util.py EventMonitor.
 *
 * Usage (Playwright-style):
 * ```ts
 * const monitor = new EventMonitor(eventService, deviceIds, filter);
 * await monitor.start();
 *
 * await device.detectCard(card);
 * const event = await monitor.waitForEvent(5000);
 * // event is null on timeout
 *
 * await monitor.stop();
 * ```
 *
 * Or with async using/dispose (TypeScript 5.2+):
 * ```ts
 * await using monitor = new EventMonitor(eventService, deviceIds, filter);
 * ```
 */
export declare class EventMonitor {
    private readonly eventService;
    private readonly deviceIds;
    private readonly filter;
    private stream;
    private pendingResolvers;
    private started;
    constructor(eventService: EventService, deviceIds: number[], filter?: EventMonitorOptions);
    start(): Promise<void>;
    stop(): Promise<void>;
    /**
     * Wait until a matching event arrives or the timeout elapses.
     * Returns the EventLog on success, null on timeout.
     */
    waitForEvent(timeoutMs?: number): Promise<EventLog | null>;
    private onEvent;
    private drainPending;
    [Symbol.asyncDispose](): Promise<void>;
}
//# sourceMappingURL=EventMonitor.d.ts.map