import * as grpc from '@grpc/grpc-js';
import { DeviceContext } from './DeviceContext';
import { ConnectService } from '../services/ConnectService';
import { EventService } from '../services/EventService';
import { DeviceService } from '../services/DeviceService';
import { UserService } from '../services/UserService';
import { AuthService } from '../services/AuthService';

/**
 * DeviceBrowser represents an active connection to a Device Gateway.
 * Analogous to Playwright's Browser object.
 *
 * Created via DevicePlaywright.connect().
 */
export class DeviceBrowser {
  private contexts: DeviceContext[] = [];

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
   * Create a new device session context.
   * Analogous to Playwright's browser.newContext().
   */
  newContext(): DeviceContext {
    const ctx = new DeviceContext(
      this.addr,
      this.creds,
      this.connectSvc,
      this.eventSvc,
      this.deviceSvc,
      this.userSvc,
      this.authSvc
    );
    this.contexts.push(ctx);
    return ctx;
  }

  /**
   * Convenience: create context and connect a device in one step.
   * Analogous to browser.newPage() in Playwright.
   */
  async newDevice(ipAddr: string, port = 51211, useSSL = false) {
    const ctx = this.newContext();
    return ctx.connectDevice({ ipAddr, port, useSSL });
  }

  /** Close all contexts and disconnect all devices */
  async close(): Promise<void> {
    await Promise.all(this.contexts.map((c) => c.close()));
    this.contexts = [];

    this.connectSvc.close();
    this.eventSvc.close();
    this.deviceSvc.close();
    this.userSvc.close();
    this.authSvc.close();
  }

  isConnected(): boolean {
    return true; // gRPC channels reconnect automatically
  }
}
