import { EventLog } from '../types/events';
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
export declare class DeviceEventExpect {
    private readonly event;
    constructor(event: EventLog | null);
    /** Assert that an event was received (not null/timeout) */
    toBeEvent(): this;
    /** Assert that no event was received (timeout) */
    toBeTimeout(): this;
    /** Assert the full event code (eventCode | subCode) */
    toHaveEventCode(expected: number): this;
    /** Assert the user ID field */
    toHaveUserId(expected: string): this;
    /** Assert the device ID field */
    toHaveDeviceId(expected: number): this;
    /** Assert the entity ID (e.g., door ID) field */
    toHaveEntityId(expected: number): this;
    /** Get the raw event for further inspection */
    get value(): EventLog | null;
}
//# sourceMappingURL=matchers.d.ts.map