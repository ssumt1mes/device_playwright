"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceBrowser = void 0;
const DeviceContext_1 = require("./DeviceContext");
/**
 * DeviceBrowser represents an active connection to a Device Gateway.
 * Analogous to Playwright's Browser object.
 *
 * Created via DevicePlaywright.connect().
 */
class DeviceBrowser {
    constructor(addr, creds, connectSvc, eventSvc, deviceSvc, userSvc, authSvc) {
        this.addr = addr;
        this.creds = creds;
        this.connectSvc = connectSvc;
        this.eventSvc = eventSvc;
        this.deviceSvc = deviceSvc;
        this.userSvc = userSvc;
        this.authSvc = authSvc;
        this.contexts = [];
    }
    /**
     * Create a new device session context.
     * Analogous to Playwright's browser.newContext().
     */
    newContext() {
        const ctx = new DeviceContext_1.DeviceContext(this.addr, this.creds, this.connectSvc, this.eventSvc, this.deviceSvc, this.userSvc, this.authSvc);
        this.contexts.push(ctx);
        return ctx;
    }
    /**
     * Convenience: create context and connect a device in one step.
     * Analogous to browser.newPage() in Playwright.
     */
    async newDevice(ipAddr, port = 51211, useSSL = false) {
        const ctx = this.newContext();
        return ctx.connectDevice({ ipAddr, port, useSSL });
    }
    /** Close all contexts and disconnect all devices */
    async close() {
        await Promise.all(this.contexts.map((c) => c.close()));
        this.contexts = [];
        this.connectSvc.close();
        this.eventSvc.close();
        this.deviceSvc.close();
        this.userSvc.close();
        this.authSvc.close();
    }
    isConnected() {
        return true; // gRPC channels reconnect automatically
    }
}
exports.DeviceBrowser = DeviceBrowser;
//# sourceMappingURL=DeviceBrowser.js.map