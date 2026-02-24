import { Device } from './Device';
import { EventService } from '../services/EventService';
import { ConnectService } from '../services/ConnectService';
import { DeviceService } from '../services/DeviceService';
import { UserService } from '../services/UserService';
import { AuthService } from '../services/AuthService';
import { DeviceConnectOptions } from '../types/config';
import * as grpc from '@grpc/grpc-js';
/**
 * A DeviceContext manages a set of devices within a session.
 * Analogous to Playwright's BrowserContext.
 *
 * Created via DeviceBrowser.newContext().
 */
export declare class DeviceContext {
    private readonly addr;
    private readonly creds;
    private readonly connectSvc;
    private readonly eventSvc;
    private readonly deviceSvc;
    private readonly userSvc;
    private readonly authSvc;
    private connectedDevices;
    constructor(addr: string, creds: grpc.ChannelCredentials, connectSvc: ConnectService, eventSvc: EventService, deviceSvc: DeviceService, userSvc: UserService, authSvc: AuthService);
    /**
     * Connect to a Suprema device.
     * Analogous to Playwright's context.newPage() / page.goto().
     *
     * ```ts
     * const device = await context.connectDevice({ ipAddr: '192.168.1.100' });
     * ```
     */
    connectDevice(options: DeviceConnectOptions): Promise<Device>;
    /**
     * Get already-connected devices (from Gateway's device list).
     */
    getDevices(): Promise<Device[]>;
    disconnectDevice(deviceId: number): Promise<void>;
    close(): Promise<void>;
}
//# sourceMappingURL=DeviceContext.d.ts.map