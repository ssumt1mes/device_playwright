import * as grpc from '@grpc/grpc-js';
export interface DeviceCapability {
    cardInputSupported: boolean;
    fingerprintInputSupported: boolean;
    faceInputSupported: boolean;
    extendedCardOnlySupported: boolean;
    [key: string]: unknown;
}
export interface DeviceInfo {
    deviceId: number;
    type: number;
    firmwareVersion: string;
    [key: string]: unknown;
}
export declare class DeviceService {
    private client;
    constructor(addr: string, creds: grpc.ChannelCredentials);
    getDeviceInfo(deviceId: number): Promise<DeviceInfo>;
    getDeviceCapability(deviceId: number): Promise<DeviceCapability>;
    /** Reboot the device */
    reboot(deviceId: number): Promise<void>;
    /** Reset the device to factory defaults */
    factoryReset(deviceId: number): Promise<void>;
    close(): void;
}
//# sourceMappingURL=DeviceService.d.ts.map