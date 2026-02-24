import { Device } from './Device';
import { EventService } from '../services/EventService';
import { ConnectService } from '../services/ConnectService';
import { DeviceService } from '../services/DeviceService';
import { UserService } from '../services/UserService';
import { AuthService } from '../services/AuthService';
import { DeviceConnectOptions } from '../types/config';
import * as grpc from '@grpc/grpc-js';

const DEFAULT_DEVICE_PORT = 51211;

/**
 * A DeviceContext manages a set of devices within a session.
 * Analogous to Playwright's BrowserContext.
 *
 * Created via DeviceBrowser.newContext().
 */
export class DeviceContext {
  private connectedDevices = new Map<number, Device>();

  constructor(
    private readonly addr: string,
    private readonly creds: grpc.ChannelCredentials,
    private readonly connectSvc: ConnectService,
    private readonly eventSvc: EventService,
    private readonly deviceSvc: DeviceService,
    private readonly userSvc: UserService,
    private readonly authSvc: AuthService
  ) {}

  /**
   * Connect to a Suprema device.
   * Analogous to Playwright's context.newPage() / page.goto().
   *
   * ```ts
   * const device = await context.connectDevice({ ipAddr: '192.168.1.100' });
   * ```
   */
  async connectDevice(options: DeviceConnectOptions): Promise<Device> {
    const deviceId = await this.connectSvc.connect({
      ipAddr: options.ipAddr,
      port: options.port ?? DEFAULT_DEVICE_PORT,
      useSSL: options.useSSL ?? false,
    });

    const device = new Device(deviceId, this.eventSvc, this.deviceSvc, this.userSvc, this.authSvc);
    this.connectedDevices.set(deviceId, device);
    return device;
  }

  /**
   * Get already-connected devices (from Gateway's device list).
   */
  async getDevices(): Promise<Device[]> {
    const infos = await this.connectSvc.getDeviceList();
    return infos.map((info) => {
      const existing = this.connectedDevices.get(info.deviceId);
      if (existing) return existing;

      const device = new Device(
        info.deviceId,
        this.eventSvc,
        this.deviceSvc,
        this.userSvc,
        this.authSvc
      );
      this.connectedDevices.set(info.deviceId, device);
      return device;
    });
  }

  async disconnectDevice(deviceId: number): Promise<void> {
    await this.connectSvc.disconnect([deviceId]);
    this.connectedDevices.delete(deviceId);
  }

  async close(): Promise<void> {
    const ids = [...this.connectedDevices.keys()];
    if (ids.length > 0) {
      await this.connectSvc.disconnect(ids);
    }
    this.connectedDevices.clear();
  }
}
