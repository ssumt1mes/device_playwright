"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceEventExpect = void 0;
const eventCodes_1 = require("../utils/eventCodes");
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
class DeviceEventExpect {
    constructor(event) {
        this.event = event;
    }
    /** Assert that an event was received (not null/timeout) */
    toBeEvent() {
        if (this.event === null) {
            throw new Error('Expected an event to be received, but got null (timeout)');
        }
        return this;
    }
    /** Assert that no event was received (timeout) */
    toBeTimeout() {
        if (this.event !== null) {
            const code = (0, eventCodes_1.fullCode)(this.event.eventCode, this.event.subCode);
            throw new Error(`Expected no event (timeout), but received: ${(0, eventCodes_1.getEventDescription)(code)}`);
        }
        return this;
    }
    /** Assert the full event code (eventCode | subCode) */
    toHaveEventCode(expected) {
        this.toBeEvent();
        const actual = (0, eventCodes_1.fullCode)(this.event.eventCode, this.event.subCode);
        if (actual !== expected) {
            throw new Error(`Expected event code 0x${expected.toString(16).toUpperCase()} (${(0, eventCodes_1.getEventDescription)(expected)}), ` +
                `but got 0x${actual.toString(16).toUpperCase()} (${(0, eventCodes_1.getEventDescription)(actual)})`);
        }
        return this;
    }
    /** Assert the user ID field */
    toHaveUserId(expected) {
        this.toBeEvent();
        if (this.event.userId !== expected) {
            throw new Error(`Expected userId "${expected}", but got "${this.event.userId}"`);
        }
        return this;
    }
    /** Assert the device ID field */
    toHaveDeviceId(expected) {
        this.toBeEvent();
        if (this.event.deviceId !== expected) {
            throw new Error(`Expected deviceId ${expected}, but got ${this.event.deviceId}`);
        }
        return this;
    }
    /** Assert the entity ID (e.g., door ID) field */
    toHaveEntityId(expected) {
        this.toBeEvent();
        if (this.event.entityId !== expected) {
            throw new Error(`Expected entityId ${expected}, but got ${this.event.entityId}`);
        }
        return this;
    }
    /** Get the raw event for further inspection */
    get value() {
        return this.event;
    }
}
exports.DeviceEventExpect = DeviceEventExpect;
//# sourceMappingURL=matchers.js.map