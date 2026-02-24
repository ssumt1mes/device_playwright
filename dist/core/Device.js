"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Device = void 0;
const EventMonitor_1 = require("../monitor/EventMonitor");
/**
 * Represents a single connected Suprema device.
 * Analogous to Playwright's Page object.
 *
 * ```ts
 * const event = await device.waitForEvent({ eventCode: 0x1006, userId: 'alice' });
 * ```
 */
class Device {
    constructor(deviceId, eventSvc, deviceSvc, userSvc, authSvc) {
        this.deviceId = deviceId;
        this.eventSvc = eventSvc;
        this.deviceSvc = deviceSvc;
        this.userSvc = userSvc;
        this.authSvc = authSvc;
        this._capability = null;
    }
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
    waitForEvent(options = {}) {
        const { timeout = 5000, ...filter } = options;
        const monitor = new EventMonitor_1.EventMonitor(this.eventSvc, [this.deviceId], {
            ...filter,
            deviceId: this.deviceId,
        });
        // Start monitor and return a promise that cleans up after resolution
        return monitor.start().then(() => monitor.waitForEvent(timeout).then(async (event) => {
            await monitor.stop();
            return event;
        }));
    }
    /**
     * Create a persistent EventMonitor for long-running assertions.
     * Remember to call monitor.stop() or use `await using`.
     */
    createEventMonitor(options = {}) {
        const { timeout: _t, ...filter } = options;
        return new EventMonitor_1.EventMonitor(this.eventSvc, [this.deviceId], {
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
    async detectCard(cardData) {
        // Uses the device service detectCard RPC
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await this.deviceSvc.client.detectCard?.({ deviceId: this.deviceId, cardData });
    }
    /**
     * Simulate a fingerprint scan on the device.
     *
     * @param fingerprintTemplate - raw fingerprint template bytes
     */
    async detectFingerprint(fingerprintTemplate) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await this.deviceSvc.client.detectFingerprint?.({
            deviceId: this.deviceId,
            templateData: fingerprintTemplate,
        });
    }
    // ─── Device Info ──────────────────────────────────────────────────────────
    async getCapability() {
        if (!this._capability) {
            this._capability = await this.deviceSvc.getDeviceCapability(this.deviceId);
        }
        return this._capability;
    }
    async getInfo() {
        return this.deviceSvc.getDeviceInfo(this.deviceId);
    }
    // ─── User Management ──────────────────────────────────────────────────────
    async enrollUsers(users) {
        await this.userSvc.enrollUsers(this.deviceId, users);
    }
    async getUsers(userIds) {
        return this.userSvc.getUsers(this.deviceId, userIds);
    }
    async removeUsers(userIds) {
        await this.userSvc.removeUsers(this.deviceId, userIds);
    }
    async removeAllUsers() {
        await this.userSvc.removeAllUsers(this.deviceId);
    }
    // ─── Auth Config ──────────────────────────────────────────────────────────
    async getAuthConfig() {
        return this.authSvc.getAuthConfig(this.deviceId);
    }
    async setAuthConfig(config) {
        await this.authSvc.setAuthConfig(this.deviceId, config);
    }
}
exports.Device = Device;
//# sourceMappingURL=Device.js.map