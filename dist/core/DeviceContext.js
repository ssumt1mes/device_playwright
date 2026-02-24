"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceContext = void 0;
const Device_1 = require("./Device");
const DEFAULT_DEVICE_PORT = 51211;
/**
 * A DeviceContext manages a set of devices within a session.
 * Analogous to Playwright's BrowserContext.
 *
 * Created via DeviceBrowser.newContext().
 */
class DeviceContext {
    constructor(addr, creds, connectSvc, eventSvc, deviceSvc, userSvc, authSvc) {
        this.addr = addr;
        this.creds = creds;
        this.connectSvc = connectSvc;
        this.eventSvc = eventSvc;
        this.deviceSvc = deviceSvc;
        this.userSvc = userSvc;
        this.authSvc = authSvc;
        this.connectedDevices = new Map();
    }
    /**
     * Connect to a Suprema device.
     * Analogous to Playwright's context.newPage() / page.goto().
     *
     * ```ts
     * const device = await context.connectDevice({ ipAddr: '192.168.1.100' });
     * ```
     */
    async connectDevice(options) {
        const deviceId = await this.connectSvc.connect({
            ipAddr: options.ipAddr,
            port: options.port ?? DEFAULT_DEVICE_PORT,
            useSSL: options.useSSL ?? false,
        });
        const device = new Device_1.Device(deviceId, this.eventSvc, this.deviceSvc, this.userSvc, this.authSvc);
        this.connectedDevices.set(deviceId, device);
        return device;
    }
    /**
     * Get already-connected devices (from Gateway's device list).
     */
    async getDevices() {
        const infos = await this.connectSvc.getDeviceList();
        return infos.map((info) => {
            const existing = this.connectedDevices.get(info.deviceId);
            if (existing)
                return existing;
            const device = new Device_1.Device(info.deviceId, this.eventSvc, this.deviceSvc, this.userSvc, this.authSvc);
            this.connectedDevices.set(info.deviceId, device);
            return device;
        });
    }
    async disconnectDevice(deviceId) {
        await this.connectSvc.disconnect([deviceId]);
        this.connectedDevices.delete(deviceId);
    }
    async close() {
        const ids = [...this.connectedDevices.keys()];
        if (ids.length > 0) {
            await this.connectSvc.disconnect(ids);
        }
        this.connectedDevices.clear();
    }
}
exports.DeviceContext = DeviceContext;
//# sourceMappingURL=DeviceContext.js.map