import { EventLog } from '../types/events';
import { getEventDescription, fullCode } from '../utils/eventCodes';

/**
 * Assertion helpers for device events.
 * Use via expect(event):
 *
 * ```ts
 * import { expect } from 'device-playwright';
 * const event = await device.waitForEvent({ eventCode: 0x1006 });
 * expect(event).toBeEvent();
 * expect(event).toHaveEventCode(0x1006);
 * expect(event).toHaveUserId('alice');
 * ```
 */
export class DeviceEventExpect {
  constructor(private readonly event: EventLog | null) {}

  /** Assert that an event was received (not null/timeout) */
  toBeEvent(): this {
    if (this.event === null) {
      throw new Error('Expected an event to be received, but got null (timeout)');
    }
    return this;
  }

  /** Assert that no event was received (timeout) */
  toBeTimeout(): this {
    if (this.event !== null) {
      const code = fullCode(this.event.eventCode, this.event.subCode);
      throw new Error(
        `Expected no event (timeout), but received: ${getEventDescription(code)}`
      );
    }
    return this;
  }

  /** Assert the full event code (eventCode | subCode) */
  toHaveEventCode(expected: number): this {
    this.toBeEvent();
    const actual = fullCode(this.event!.eventCode, this.event!.subCode);
    if (actual !== expected) {
      throw new Error(
        `Expected event code 0x${expected.toString(16).toUpperCase()} (${getEventDescription(expected)}), ` +
        `but got 0x${actual.toString(16).toUpperCase()} (${getEventDescription(actual)})`
      );
    }
    return this;
  }

  /** Assert the user ID field */
  toHaveUserId(expected: string): this {
    this.toBeEvent();
    if (this.event!.userId !== expected) {
      throw new Error(
        `Expected userId "${expected}", but got "${this.event!.userId}"`
      );
    }
    return this;
  }

  /** Assert the device ID field */
  toHaveDeviceId(expected: number): this {
    this.toBeEvent();
    if (this.event!.deviceId !== expected) {
      throw new Error(
        `Expected deviceId ${expected}, but got ${this.event!.deviceId}`
      );
    }
    return this;
  }

  /** Assert the entity ID (e.g., door ID) field */
  toHaveEntityId(expected: number): this {
    this.toBeEvent();
    if (this.event!.entityId !== expected) {
      throw new Error(
        `Expected entityId ${expected}, but got ${this.event!.entityId}`
      );
    }
    return this;
  }

  /** Get the raw event for further inspection */
  get value(): EventLog | null {
    return this.event;
  }
}
