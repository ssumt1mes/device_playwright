import { DeviceBrowser } from './DeviceBrowser';
import { GatewayConfig } from '../types/config';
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
export declare class DevicePlaywright {
    private readonly _browser;
    private constructor();
    /**
     * Connect to a BioStar Device Gateway.
     * Returns a DevicePlaywright instance wrapping a DeviceBrowser.
     */
    static connect(config: GatewayConfig): Promise<DevicePlaywright>;
    /** Access the underlying browser (for advanced usage) */
    get browser(): DeviceBrowser;
    /**
     * Create a new device session context.
     * Analogous to playwright.chromium.launchPersistentContext().
     */
    newContext(): import("./DeviceContext").DeviceContext;
    /**
     * Shortcut: connect to a device and return it directly.
     * Analogous to Playwright's browser.newPage().
     */
    newDevice(ipAddr: string, port?: number, useSSL?: boolean): Promise<import("./Device").Device>;
    close(): Promise<void>;
}
//# sourceMappingURL=DevicePlaywright.d.ts.map