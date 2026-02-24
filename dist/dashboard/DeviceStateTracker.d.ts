import { EventLog } from '../types/events';
export type DoorState = 'LOCKED' | 'UNLOCKED' | 'OPEN' | 'FORCED_OPEN' | 'HELD_OPEN' | 'UNKNOWN';
export type AuthResult = 'SUCCESS' | 'DENIED' | 'FAILED';
export type ConnectionState = 'CONNECTED' | 'DISCONNECTED' | 'UNKNOWN';
export interface AuthRecord {
    userId: string;
    result: AuthResult;
    method: string;
    timestamp: number;
    eventCode: number;
}
export interface FlowEvent {
    id: number;
    timestamp: number;
    deviceId: number;
    eventCode: number;
    description: string;
    category: 'AUTH_SUCCESS' | 'AUTH_FAIL' | 'DOOR' | 'DEVICE' | 'OTHER';
    userId?: string;
    entityId?: number;
}
export interface DeviceState {
    deviceId: number;
    connectionState: ConnectionState;
    doorState: DoorState;
    lastAuth: AuthRecord | null;
    recentEvents: FlowEvent[];
}
export declare class DeviceStateTracker {
    private states;
    private eventCounter;
    getOrCreate(deviceId: number): DeviceState;
    onEvent(event: EventLog): FlowEvent;
    setConnectionState(deviceId: number, connected: boolean): void;
    getAllStates(): DeviceState[];
    getState(deviceId: number): DeviceState | undefined;
}
//# sourceMappingURL=DeviceStateTracker.d.ts.map