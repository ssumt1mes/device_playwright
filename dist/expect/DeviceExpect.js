"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expect = expect;
const matchers_1 = require("./matchers");
/**
 * Entry point for device-playwright assertions.
 *
 * ```ts
 * import { expect } from 'device-playwright';
 *
 * const event = await device.waitForEvent({ eventCode: 0x1006 });
 * expect(event)
 *   .toBeEvent()
 *   .toHaveEventCode(0x1006)
 *   .toHaveUserId('alice');
 * ```
 */
function expect(event) {
    return new matchers_1.DeviceEventExpect(event);
}
//# sourceMappingURL=DeviceExpect.js.map