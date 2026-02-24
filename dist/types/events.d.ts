/**
 * Event types and constants for Suprema BioStar G-SDK
 * Based on event.proto
 */
export interface EventLog {
    id: number;
    timestamp: number;
    deviceId: number;
    userId: string;
    entityId: number;
    eventCode: number;
    subCode: number;
    hasImage: boolean;
    changedOnDevice: boolean;
    temperature: number;
    cardData: Buffer | null;
}
export type FullEventCode = number;
/**
 * Curated shortcuts for common BioStar event codes.
 * Values are eventCode numbers from GSDK event_code.json (BS2_EVENT_* constants).
 * For full event matching use eventCode | subCode (see fullCode() in utils/eventCodes).
 *
 * Complete code list: proto/event_code.json (354 entries, GSDK V1.8.0)
 */
export declare const EventCode: {
    readonly BS2_EVENT_VERIFY_SUCCESS: 4096;
    readonly BS2_EVENT_IDENTIFY_SUCCESS: 4352;
    readonly BS2_EVENT_DUAL_AUTH_SUCCESS: 4608;
    readonly BS2_EVENT_FINGER_ONLY_SUCCESS: 4864;
    readonly BS2_EVENT_CARD_ONLY_SUCCESS: 5120;
    readonly BS2_EVENT_ID_ONLY_SUCCESS: 5376;
    readonly BS2_EVENT_FACE_ONLY_SUCCESS: 5632;
    readonly BS2_EVENT_VERIFY_FAIL: 6144;
    readonly BS2_EVENT_IDENTIFY_FAIL: 6400;
    readonly BS2_EVENT_DUAL_AUTH_FAIL: 6656;
    readonly BS2_EVENT_DOOR_UNLOCKED: 20480;
    readonly BS2_EVENT_DOOR_LOCKED: 20736;
    readonly BS2_EVENT_DOOR_OPENED: 20992;
    readonly BS2_EVENT_DOOR_FORCED_OPEN: 21504;
    readonly ANY: 0;
};
export type EventCodeValue = (typeof EventCode)[keyof typeof EventCode];
export interface EventFilter {
    eventCode?: number;
    deviceId?: number;
    userId?: string;
    cardData?: Buffer;
    entityId?: number;
}
//# sourceMappingURL=events.d.ts.map