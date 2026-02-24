import * as grpc from '@grpc/grpc-js';
import { EventLog, EventFilter } from '../types/events';
import { EventService } from '../services/EventService';
import { matchesFilter } from './EventFilter';
import { fullCode, getEventDescription } from '../utils/eventCodes';

const DEFAULT_QUEUE_SIZE = 16;
const DEFAULT_TIMEOUT_MS = 5000;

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
export class EventMonitor {
  private stream: grpc.ClientReadableStream<EventLog> | null = null;
  private pendingResolvers: Array<{
    resolve: (event: EventLog | null) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];
  private started = false;

  constructor(
    private readonly eventService: EventService,
    private readonly deviceIds: number[],
    private readonly filter: EventMonitorOptions = {}
  ) {}

  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;

    await this.eventService.enableMonitoringMulti(this.deviceIds);

    this.stream = this.eventService.subscribeRealtimeLog(
      this.filter.queueSize ?? DEFAULT_QUEUE_SIZE
    );

    this.stream.on('data', (event: EventLog) => this.onEvent(event));
    this.stream.on('error', (err: grpc.ServiceError) => {
      if (err.code !== grpc.status.CANCELLED) {
        console.error('[EventMonitor] stream error:', err.message);
      }
      this.drainPending(null);
    });
    this.stream.on('end', () => {
      this.drainPending(null);
    });
  }

  async stop(): Promise<void> {
    if (!this.started) return;
    this.started = false;

    this.stream?.cancel();
    this.stream = null;
    this.drainPending(null);

    await this.eventService.disableMonitoringMulti(this.deviceIds);
  }

  /**
   * Wait until a matching event arrives or the timeout elapses.
   * Returns the EventLog on success, null on timeout.
   */
  waitForEvent(timeoutMs = DEFAULT_TIMEOUT_MS): Promise<EventLog | null> {
    return new Promise<EventLog | null>((resolve) => {
      const timer = setTimeout(() => {
        const idx = this.pendingResolvers.findIndex((r) => r.timer === timer);
        if (idx !== -1) {
          this.pendingResolvers.splice(idx, 1);
        }
        resolve(null);
      }, timeoutMs);

      this.pendingResolvers.push({ resolve, timer });
    });
  }

  private onEvent(event: EventLog): void {
    const code = fullCode(event.eventCode, event.subCode);

    if (!this.filter.quiet) {
      console.log(`[EventMonitor] => ${getEventDescription(code)}`);
      console.log(`\x1b[90m${JSON.stringify(event)}\x1b[0m`);
    }

    const matched = matchesFilter(event, this.filter);
    try {
      this.filter.onEvent?.(event, matched);
    } catch (err) {
      console.error('[EventMonitor] onEvent callback error:', err);
    }

    if (!matched) {
      return;
    }

    // Matched – resolve first pending waiter
    if (this.filter.quiet) {
      console.log(`[EventMonitor] => ${getEventDescription(code)}`);
      console.log(`\x1b[90m${JSON.stringify(event)}\x1b[0m`);
    }

    if (this.pendingResolvers.length > 0) {
      const waiter = this.pendingResolvers.shift()!;
      clearTimeout(waiter.timer);
      waiter.resolve(event);
    }
  }

  private drainPending(value: EventLog | null): void {
    for (const waiter of this.pendingResolvers) {
      clearTimeout(waiter.timer);
      waiter.resolve(value);
    }
    this.pendingResolvers = [];
  }

  // TypeScript 5.2+ explicit resource management
  async [Symbol.asyncDispose](): Promise<void> {
    await this.stop();
  }
}
