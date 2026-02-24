"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DevicePlaywright = void 0;
const DeviceBrowser_1 = require("./DeviceBrowser");
const ConnectService_1 = require("../services/ConnectService");
const EventService_1 = require("../services/EventService");
const DeviceService_1 = require("../services/DeviceService");
const UserService_1 = require("../services/UserService");
const AuthService_1 = require("../services/AuthService");
const grpc_1 = require("../utils/grpc");
/**
 * Main entry point for device-playwright.
 * Analogous to Playwright's `playwright.chromium`.
 *
 * ```ts
 * import { DevicePlaywright } from 'device-playwright';
 *
 * const dp = await DevicePlaywright.connect({
 *   ipAddr: '192.168.28.111',
 *   port: 4000,
 *   certPath: './cert/ca.crt',   // omit for insecure (dev/test)
 * });
 *
 * const device = await dp.newDevice('192.168.28.150');
 *
 * const eventPromise = device.waitForEvent({ eventCode: 0x1006, userId: 'alice' });
 * await device.detectCard(myCard);
 * const event = await eventPromise;
 *
 * await dp.close();
 * ```
 */
class DevicePlaywright {
    constructor(_browser) {
        this._browser = _browser;
    }
    /**
     * Connect to a BioStar Device Gateway.
     * Returns a DevicePlaywright instance wrapping a DeviceBrowser.
     */
    static async connect(config) {
        const addr = `${config.ipAddr}:${config.port}`;
        const creds = (0, grpc_1.createCredentials)(config.certPath);
        const connectSvc = new ConnectService_1.ConnectService(addr, creds);
        const eventSvc = new EventService_1.EventService(addr, creds);
        const deviceSvc = new DeviceService_1.DeviceService(addr, creds);
        const userSvc = new UserService_1.UserService(addr, creds);
        const authSvc = new AuthService_1.AuthService(addr, creds);
        const browser = new DeviceBrowser_1.DeviceBrowser(addr, creds, connectSvc, eventSvc, deviceSvc, userSvc, authSvc);
        return new DevicePlaywright(browser);
    }
    /** Access the underlying browser (for advanced usage) */
    get browser() {
        return this._browser;
    }
    /**
     * Create a new device session context.
     * Analogous to playwright.chromium.launchPersistentContext().
     */
    newContext() {
        return this._browser.newContext();
    }
    /**
     * Shortcut: connect to a device and return it directly.
     * Analogous to Playwright's browser.newPage().
     */
    newDevice(ipAddr, port = 51211, useSSL = false) {
        return this._browser.newDevice(ipAddr, port, useSSL);
    }
    async close() {
        await this._browser.close();
    }
}
exports.DevicePlaywright = DevicePlaywright;
//# sourceMappingURL=DevicePlaywright.js.map