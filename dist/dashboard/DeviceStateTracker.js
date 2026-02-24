"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceStateTracker = void 0;
const eventCodes_1 = require("../utils/eventCodes");
const MAX_EVENTS = 50;
// Maps event code ranges to categories
function categorize(code) {
    const base = code & 0xFF00;
    if (base >= 0x1000 && base <= 0x1700)
        return 'AUTH_SUCCESS';
    if (base >= 0x1800 && base <= 0x1FFF)
        return 'AUTH_FAIL';
    if (base >= 0x5000 && base <= 0x5FFF)
        return 'DOOR';
    if (base >= 0x8000 && base <= 0x8FFF)
        return 'DEVICE';
    return 'OTHER';
}
function authResult(category) {
    return category === 'AUTH_SUCCESS' ? 'SUCCESS' : 'DENIED';
}
class DeviceStateTracker {
    constructor() {
        this.states = new Map();
        this.eventCounter = 0;
    }
    getOrCreate(deviceId) {
        if (!this.states.has(deviceId)) {
            this.states.set(deviceId, {
                deviceId,
                connectionState: 'CONNECTED',
                doorState: 'UNKNOWN',
                lastAuth: null,
                recentEvents: [],
            });
        }
        return this.states.get(deviceId);
    }
    onEvent(event) {
        const state = this.getOrCreate(event.deviceId);
        const code = (0, eventCodes_1.fullCode)(event.eventCode, event.subCode);
        const description = (0, eventCodes_1.getEventDescription)(code);
        const category = categorize(code);
        const flowEvent = {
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
        if (base === 0x5000)
            state.doorState = 'UNLOCKED';
        else if (base === 0x5100)
            state.doorState = 'LOCKED';
        else if (base === 0x5200)
            state.doorState = 'OPEN';
        else if (base === 0x5400)
            state.doorState = 'FORCED_OPEN';
        else if (base === 0x5600)
            state.doorState = 'HELD_OPEN';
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
    setConnectionState(deviceId, connected) {
        const state = this.getOrCreate(deviceId);
        state.connectionState = connected ? 'CONNECTED' : 'DISCONNECTED';
    }
    getAllStates() {
        return [...this.states.values()];
    }
    getState(deviceId) {
        return this.states.get(deviceId);
    }
}
exports.DeviceStateTracker = DeviceStateTracker;
//# sourceMappingURL=DeviceStateTracker.js.map