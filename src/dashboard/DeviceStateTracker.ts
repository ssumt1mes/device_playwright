import { EventLog, EventCode } from '../types/events';
import { getEventDescription, fullCode } from '../utils/eventCodes';

export type DoorState = 'LOCKED' | 'UNLOCKED' | 'OPEN' | 'FORCED_OPEN' | 'HELD_OPEN' | 'UNKNOWN';
export type AuthResult = 'SUCCESS' | 'DENIED' | 'FAILED';
export type ConnectionState = 'CONNECTED' | 'DISCONNECTED' | 'UNKNOWN';

export interface DeviceConnectionInfo {
  ipAddr?: string;
  port?: number;
  useSSL?: boolean;
}

export interface AuthRecord {
  userId: string;
  result: AuthResult;
  method: string;  // from event description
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
  ipAddr?: string;
  port?: number;
  useSSL?: boolean;
  doorState: DoorState;
  lastAuth: AuthRecord | null;
  recentEvents: FlowEvent[];  // last 50 events
}

const MAX_EVENTS = 50;

// Maps event code ranges to categories
function categorize(code: number): FlowEvent['category'] {
  const base = code & 0xFF00;
  if (base >= 0x1000 && base <= 0x1700) return 'AUTH_SUCCESS';
  if (base >= 0x1800 && base <= 0x1FFF) return 'AUTH_FAIL';
  if (base >= 0x5000 && base <= 0x5FFF) return 'DOOR';
  if (base >= 0x8000 && base <= 0x8FFF) return 'DEVICE';
  return 'OTHER';
}

function authResult(category: FlowEvent['category']): AuthResult {
  return category === 'AUTH_SUCCESS' ? 'SUCCESS' : 'DENIED';
}

export class DeviceStateTracker {
  private states = new Map<number, DeviceState>();
  private eventCounter = 0;

  getOrCreate(deviceId: number): DeviceState {
    if (!this.states.has(deviceId)) {
      this.states.set(deviceId, {
        deviceId,
        connectionState: 'CONNECTED',
        doorState: 'UNKNOWN',
        lastAuth: null,
        recentEvents: [],
      });
    }
    return this.states.get(deviceId)!;
  }

  setConnectionInfo(deviceId: number, info: DeviceConnectionInfo): void {
    const state = this.getOrCreate(deviceId);
    if (info.ipAddr !== undefined) state.ipAddr = info.ipAddr;
    if (info.port !== undefined) state.port = info.port;
    if (info.useSSL !== undefined) state.useSSL = info.useSSL;
  }

  onEvent(event: EventLog): FlowEvent {
    const state = this.getOrCreate(event.deviceId);
    const code = fullCode(event.eventCode, event.subCode);
    const description = getEventDescription(code);
    const category = categorize(code);

    const flowEvent: FlowEvent = {
      id: ++this.eventCounter,
      timestamp: event.timestamp,
      deviceId: event.deviceId,
      eventCode: code,
      description,
      category,
      userId: event.userId || undefined,
      entityId: event.entityId || undefined,
    };

    // Update door state
    const base = code & 0xFF00;
    if (base === 0x5000) state.doorState = 'UNLOCKED';
    else if (base === 0x5100) state.doorState = 'LOCKED';
    else if (base === 0x5200) state.doorState = 'OPEN';
    else if (base === 0x5400) state.doorState = 'FORCED_OPEN';
    else if (base === 0x5600) state.doorState = 'HELD_OPEN';

    // Update last auth
    if (category === 'AUTH_SUCCESS' || category === 'AUTH_FAIL') {
      state.lastAuth = {
        userId: event.userId ?? '',
        result: authResult(category),
        method: description,
        timestamp: event.timestamp,
        eventCode: code,
      };
    }

    // Append to recent events (ring buffer)
    state.recentEvents.push(flowEvent);
    if (state.recentEvents.length > MAX_EVENTS) {
      state.recentEvents.shift();
    }

    return flowEvent;
  }

  setConnectionState(deviceId: number, connected: boolean): void {
    const state = this.getOrCreate(deviceId);
    state.connectionState = connected ? 'CONNECTED' : 'DISCONNECTED';
  }

  getAllStates(): DeviceState[] {
    return [...this.states.values()];
  }

  getState(deviceId: number): DeviceState | undefined {
    return this.states.get(deviceId);
  }
}
