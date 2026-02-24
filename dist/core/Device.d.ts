import { EventService } from '../services/EventService';
import { DeviceService, DeviceCapability } from '../services/DeviceService';
import { UserService, UserInfo } from '../services/UserService';
import { AuthService, AuthConfig } from '../services/AuthService';
import { EventMonitor } from '../monitor/EventMonitor';
import { EventLog } from '../types/events';
import { WaitForEventOptions } from '../types/config';
/**
 * Represents a single connected Suprema device.
 * Analogous to Playwright's Page object.
 *
 * ```ts
 * const event = await device.waitForEvent({ eventCode: 0x1006, userId: 'alice' });
 * ```
 */
export declare class Device {
    readonly deviceId: number;
    private readonly eventSvc;
    private readonly deviceSvc;
    private readonly userSvc;
    private readonly authSvc;
    private _capability;
    constructor(deviceId: number, eventSvc: EventService, deviceSvc: DeviceService, userSvc: UserService, authSvc: AuthService);
    /**
     * Wait for a matching event from this device.
     * Analogous to Playwright's page.waitForEvent().
     *
     * ```ts
     * // Start waiting BEFORE the action
     * const eventPromise = device.waitForEvent({ eventCode: 0x1006, userId: 'u1' });
     * await device.detectCard(card);
     * const event = await eventPromise;  // null = timeout
     * ```
     */
    waitForEvent(options?: WaitForEventOptions): Promise<EventLog | null>;
    /**
     * Create a persistent EventMonitor for long-running assertions.
     * Remember to call monitor.stop() or use `await using`.
     */
    createEventMonitor(options?: WaitForEventOptions): EventMonitor;
    /**
     * Simulate a card scan on the device.
     * The Gateway will send this to the device and fire an auth event.
     *
     * @param cardData - raw card bytes (32-byte buffer matching BioStar card format)
     */
    detectCard(cardData: Buffer): Promise<void>;
    /**
     * Simulate a fingerprint scan on the device.
     *
     * @param fingerprintTemplate - raw fingerprint template bytes
     */
    detectFingerprint(fingerprintTemplate: Buffer): Promise<void>;
    getCapability(): Promise<DeviceCapability>;
    getInfo(): Promise<import("../services/DeviceService").DeviceInfo>;
    enrollUsers(users: UserInfo[]): Promise<void>;
    getUsers(userIds?: string[]): Promise<UserInfo[]>;
    removeUsers(userIds: string[]): Promise<void>;
    removeAllUsers(): Promise<void>;
    getAuthConfig(): Promise<AuthConfig>;
    setAuthConfig(config: AuthConfig): Promise<void>;
}
//# sourceMappingURL=Device.d.ts.map