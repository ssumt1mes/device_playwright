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
export declare class DeviceBrowser {
    private readonly addr;
    private readonly creds;
    private readonly connectSvc;
    private readonly eventSvc;
    private readonly deviceSvc;
    private readonly userSvc;
    private readonly authSvc;
    private contexts;
    constructor(addr: string, creds: grpc.ChannelCredentials, connectSvc: ConnectService, eventSvc: EventService, deviceSvc: DeviceService, userSvc: UserService, authSvc: AuthService);
    /**
     * Create a new device session context.
     * Analogous to Playwright's browser.newContext().
     */
    newContext(): DeviceContext;
    /**
     * Convenience: create context and connect a device in one step.
     * Analogous to browser.newPage() in Playwright.
     */
    newDevice(ipAddr: string, port?: number, useSSL?: boolean): Promise<import("./Device").Device>;
    /** Close all contexts and disconnect all devices */
    close(): Promise<void>;
    isConnected(): boolean;
}
//# sourceMappingURL=DeviceBrowser.d.ts.map