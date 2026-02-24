import { DeviceBrowser } from './DeviceBrowser';
import { ConnectService } from '../services/ConnectService';
import { EventService } from '../services/EventService';
import { DeviceService } from '../services/DeviceService';
import { UserService } from '../services/UserService';
import { AuthService } from '../services/AuthService';
import { GatewayConfig } from '../types/config';
import { createCredentials } from '../utils/grpc';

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
export class DevicePlaywright {
  private constructor(private readonly _browser: DeviceBrowser) {}

  /**
   * Connect to a BioStar Device Gateway.
   * Returns a DevicePlaywright instance wrapping a DeviceBrowser.
   */
  static async connect(config: GatewayConfig): Promise<DevicePlaywright> {
    const addr = `${config.ipAddr}:${config.port}`;
    const creds = createCredentials(config.certPath);

    const connectSvc = new ConnectService(addr, creds);
    const eventSvc = new EventService(addr, creds);
    const deviceSvc = new DeviceService(addr, creds);
    const userSvc = new UserService(addr, creds);
    const authSvc = new AuthService(addr, creds);

    const browser = new DeviceBrowser(addr, creds, connectSvc, eventSvc, deviceSvc, userSvc, authSvc);
    return new DevicePlaywright(browser);
  }

  /** Access the underlying browser (for advanced usage) */
  get browser(): DeviceBrowser {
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
  newDevice(ipAddr: string, port = 51211, useSSL = false) {
    return this._browser.newDevice(ipAddr, port, useSSL);
  }

  async close(): Promise<void> {
    await this._browser.close();
  }
}
