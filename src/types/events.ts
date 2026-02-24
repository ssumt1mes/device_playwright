/**
 * Event types and constants for Suprema BioStar G-SDK
 * Based on event.proto
 */

// Raw gRPC EventLog message structure (from proto-loader)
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

// Full event code = eventCode | subCode
export type FullEventCode = number;

/**
 * Curated shortcuts for common BioStar event codes.
 * Values are eventCode numbers from GSDK event_code.json (BS2_EVENT_* constants).
 * For full event matching use eventCode | subCode (see fullCode() in utils/eventCodes).
 *
 * Complete code list: proto/event_code.json (354 entries, GSDK V1.8.0)
 */
export const EventCode = {
  // Authentication success
  BS2_EVENT_VERIFY_SUCCESS: 0x1000,       // 1:1 auth success
  BS2_EVENT_IDENTIFY_SUCCESS: 0x1100,     // 1:N auth success
  BS2_EVENT_DUAL_AUTH_SUCCESS: 0x1200,    // dual auth success
  BS2_EVENT_FINGER_ONLY_SUCCESS: 0x1300,  // fingerprint only
  BS2_EVENT_CARD_ONLY_SUCCESS: 0x1400,    // card only
  BS2_EVENT_ID_ONLY_SUCCESS: 0x1500,      // ID only
  BS2_EVENT_FACE_ONLY_SUCCESS: 0x1600,    // face only

  // Authentication failure
  BS2_EVENT_VERIFY_FAIL: 0x1800,          // 1:1 auth fail
  BS2_EVENT_IDENTIFY_FAIL: 0x1900,        // 1:N auth fail (includes ACCESS_DENIED)
  BS2_EVENT_DUAL_AUTH_FAIL: 0x1A00,       // dual auth fail

  // Door events
  BS2_EVENT_DOOR_UNLOCKED: 0x5000,
  BS2_EVENT_DOOR_LOCKED: 0x5100,
  BS2_EVENT_DOOR_OPENED: 0x5200,
  BS2_EVENT_DOOR_FORCED_OPEN: 0x5400,

  // Any event (wildcard, matches all)
  ANY: 0x0000,
} as const;

export type EventCodeValue = (typeof EventCode)[keyof typeof EventCode];

export interface EventFilter {
  eventCode?: number;   // 0x0000 = match any
  deviceId?: number;
  userId?: string;
  cardData?: Buffer;
  entityId?: number;
}
