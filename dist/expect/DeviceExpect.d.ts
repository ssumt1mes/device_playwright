import { EventLog } from '../types/events';
import { DeviceEventExpect } from './matchers';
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
export declare function expect(event: EventLog | null): DeviceEventExpect;
//# sourceMappingURL=DeviceExpect.d.ts.map