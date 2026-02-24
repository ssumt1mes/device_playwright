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
export class Device {
  private _capability: DeviceCapability | null = null;

  constructor(
    readonly deviceId: number,
    private readonly eventSvc: EventService,
    private readonly deviceSvc: DeviceService,
    private readonly userSvc: UserService,
    private readonly authSvc: AuthService
  ) {}

  // ─── Event Monitoring ────────────────────────────────────────────────────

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
  waitForEvent(options: WaitForEventOptions = {}): Promise<EventLog | null> {
    const { timeout = 5000, ...filter } = options;
    const monitor = new EventMonitor(this.eventSvc, [this.deviceId], {
      ...filter,
      deviceId: this.deviceId,
    });

    // Start monitor and return a promise that cleans up after resolution
    return monitor.start().then(() =>
      monitor.waitForEvent(timeout).then(async (event) => {
        await monitor.stop();
        return event;
      })
    );
  }

  /**
   * Create a persistent EventMonitor for long-running assertions.
   * Remember to call monitor.stop() or use `await using`.
   */
  createEventMonitor(options: WaitForEventOptions = {}): EventMonitor {
    const { timeout: _t, ...filter } = options;
    return new EventMonitor(this.eventSvc, [this.deviceId], {
      ...filter,
      deviceId: this.deviceId,
    });
  }

  // ─── Device Actions ───────────────────────────────────────────────────────

  /**
   * Simulate a card scan on the device.
   * The Gateway will send this to the device and fire an auth event.
   *
   * @param cardData - raw card bytes (32-byte buffer matching BioStar card format)
   */
  async detectCard(cardData: Buffer): Promise<void> {
    // Uses the device service detectCard RPC
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (this.deviceSvc as any).client.detectCard?.({ deviceId: this.deviceId, cardData });
  }

  /**
   * Simulate a fingerprint scan on the device.
   *
   * @param fingerprintTemplate - raw fingerprint template bytes
   */
  async detectFingerprint(fingerprintTemplate: Buffer): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (this.deviceSvc as any).client.detectFingerprint?.({
      deviceId: this.deviceId,
      templateData: fingerprintTemplate,
    });
  }

  // ─── Device Info ──────────────────────────────────────────────────────────

  async getCapability(): Promise<DeviceCapability> {
    if (!this._capability) {
      this._capability = await this.deviceSvc.getDeviceCapability(this.deviceId);
    }
    return this._capability;
  }

  async getInfo() {
    return this.deviceSvc.getDeviceInfo(this.deviceId);
  }

  // ─── User Management ──────────────────────────────────────────────────────

  async enrollUsers(users: UserInfo[]): Promise<void> {
    await this.userSvc.enrollUsers(this.deviceId, users);
  }

  async getUsers(userIds?: string[]): Promise<UserInfo[]> {
    return this.userSvc.getUsers(this.deviceId, userIds);
  }

  async removeUsers(userIds: string[]): Promise<void> {
    await this.userSvc.removeUsers(this.deviceId, userIds);
  }

  async removeAllUsers(): Promise<void> {
    await this.userSvc.removeAllUsers(this.deviceId);
  }

  // ─── Auth Config ──────────────────────────────────────────────────────────

  async getAuthConfig(): Promise<AuthConfig> {
    return this.authSvc.getAuthConfig(this.deviceId);
  }

  async setAuthConfig(config: AuthConfig): Promise<void> {
    await this.authSvc.setAuthConfig(this.deviceId, config);
  }
}
