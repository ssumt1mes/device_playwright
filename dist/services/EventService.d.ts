import * as grpc from '@grpc/grpc-js';
import { EventLog } from '../types/events';
export declare class EventService {
    private client;
    constructor(addr: string, creds: grpc.ChannelCredentials);
    enableMonitoring(deviceId: number): Promise<void>;
    enableMonitoringMulti(deviceIds: number[]): Promise<void>;
    disableMonitoring(deviceId: number): Promise<void>;
    disableMonitoringMulti(deviceIds: number[]): Promise<void>;
    /**
     * Subscribe to real-time event log stream.
     * Returns a gRPC ClientReadableStream of EventLog messages.
     * Caller is responsible for calling .cancel() when done.
     */
    subscribeRealtimeLog(queueSize?: number, deviceIds?: number[], eventCodes?: number[]): grpc.ClientReadableStream<EventLog>;
    getLog(deviceId: number, startEventId?: number, maxNumOfLog?: number): Promise<EventLog[]>;
    clearLog(deviceId: number): Promise<void>;
    close(): void;
}
//# sourceMappingURL=EventService.d.ts.map