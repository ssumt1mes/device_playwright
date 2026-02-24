/**
 * EventMonitor unit tests (no real device required).
 * Tests the filtering and promise resolution logic using a mock stream.
 */

import { EventEmitter } from 'events';
import * as grpc from '@grpc/grpc-js';
import { EventMonitor } from '../../src/monitor/EventMonitor';
import { EventService } from '../../src/services/EventService';
import { EventLog, EventCode } from '../../src/types/events';
import { matchesFilter } from '../../src/monitor/EventFilter';

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeEventLog(overrides: Partial<EventLog> = {}): EventLog {
  return {
    id: 1,
    timestamp: Math.floor(Date.now() / 1000),
    deviceId: 100,
    userId: 'user1',
    entityId: 0,
    eventCode: 0x1006,
    subCode: 0,
    hasImage: false,
    changedOnDevice: false,
    temperature: 0,
    cardData: null,
    ...overrides,
  };
}

// ─── matchesFilter unit tests ────────────────────────────────────────────────

describe('matchesFilter', () => {
  it('passes with empty filter (match any)', () => {
    expect(matchesFilter(makeEventLog(), {})).toBe(true);
  });

  it('filters by deviceId', () => {
    const event = makeEventLog({ deviceId: 100 });
    expect(matchesFilter(event, { deviceId: 100 })).toBe(true);
    expect(matchesFilter(event, { deviceId: 999 })).toBe(false);
  });

  it('filters by eventCode (eventCode | subCode)', () => {
    const event = makeEventLog({ eventCode: 0x1006, subCode: 0 });
    expect(matchesFilter(event, { eventCode: 0x1006 })).toBe(true);
    expect(matchesFilter(event, { eventCode: 0x1802 })).toBe(false);
  });

  it('0x0000 eventCode matches any event', () => {
    const event = makeEventLog({ eventCode: 0x5000, subCode: 0 });
    expect(matchesFilter(event, { eventCode: EventCode.ANY })).toBe(true);
  });

  it('filters by userId', () => {
    const event = makeEventLog({ userId: 'alice' });
    expect(matchesFilter(event, { userId: 'alice' })).toBe(true);
    expect(matchesFilter(event, { userId: 'bob' })).toBe(false);
  });

  it('filters by entityId', () => {
    const event = makeEventLog({ entityId: 42 });
    expect(matchesFilter(event, { entityId: 42 })).toBe(true);
    expect(matchesFilter(event, { entityId: 99 })).toBe(false);
  });

  it('combined filters: all must match', () => {
    const event = makeEventLog({ deviceId: 100, userId: 'alice', eventCode: 0x1006 });
    expect(matchesFilter(event, { deviceId: 100, userId: 'alice', eventCode: 0x1006 })).toBe(true);
    expect(matchesFilter(event, { deviceId: 100, userId: 'bob', eventCode: 0x1006 })).toBe(false);
  });
});

// ─── EventMonitor integration tests (mocked stream) ──────────────────────────

class MockStream extends EventEmitter {
  cancel() {
    this.emit('error', Object.assign(new Error('Cancelled'), { code: grpc.status.CANCELLED }));
  }
}

function createMockEventService(stream: MockStream): EventService {
  return {
    enableMonitoringMulti: jest.fn().mockResolvedValue(undefined),
    disableMonitoringMulti: jest.fn().mockResolvedValue(undefined),
    subscribeRealtimeLog: jest.fn().mockReturnValue(stream),
    close: jest.fn(),
  } as unknown as EventService;
}

describe('EventMonitor', () => {
  it('resolves waitForEvent when a matching event arrives', async () => {
    const stream = new MockStream();
    const svc = createMockEventService(stream);
    const monitor = new EventMonitor(svc, [100], { eventCode: 0x1006, deviceId: 100 });

    await monitor.start();

    const promise = monitor.waitForEvent(1000);
    // Emit matching event
    stream.emit('data', makeEventLog({ deviceId: 100, eventCode: 0x1006 }));

    const result = await promise;
    expect(result).not.toBeNull();
    expect(result!.eventCode).toBe(0x1006);

    await monitor.stop();
  });

  it('returns null when timeout elapses without matching event', async () => {
    const stream = new MockStream();
    const svc = createMockEventService(stream);
    const monitor = new EventMonitor(svc, [100], { eventCode: 0x1006, deviceId: 100 });

    await monitor.start();

    const result = await monitor.waitForEvent(50); // 50ms timeout
    expect(result).toBeNull();

    await monitor.stop();
  });

  it('ignores events that do not match the filter', async () => {
    const stream = new MockStream();
    const svc = createMockEventService(stream);
    const monitor = new EventMonitor(svc, [100], { eventCode: 0x1006, deviceId: 100 });

    await monitor.start();

    const promise = monitor.waitForEvent(100);
    // Emit non-matching event (wrong eventCode)
    stream.emit('data', makeEventLog({ deviceId: 100, eventCode: 0x1802 }));

    const result = await promise;
    expect(result).toBeNull(); // timed out without matching

    await monitor.stop();
  });
});
