import * as grpc from '@grpc/grpc-js';
import { DeviceInfo, StatusChange } from '../types/devices';
import { ConnectInfo } from '../types/devices';
export declare class ConnectService {
    private client;
    constructor(addr: string, creds: grpc.ChannelCredentials);
    connect(info: ConnectInfo): Promise<number>;
    disconnect(deviceIds: number[]): Promise<void>;
    disconnectAll(): Promise<void>;
    getDeviceList(): Promise<DeviceInfo[]>;
    searchDevice(timeoutSec: number): Promise<DeviceInfo[]>;
    /** Subscribe to device connection status changes (streaming) */
    subscribeStatus(queueSize?: number): grpc.ClientReadableStream<StatusChange>;
    close(): void;
}
//# sourceMappingURL=ConnectService.d.ts.map