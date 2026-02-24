/**
 * Load event code descriptions from GSDK's event_code.json.
 * Format: { "entries": [{ "event_code": 4096, "sub_code": 0, "desc": "..." }, ...] }
 *
 * Defaults to proto/event_code.json bundled with the package.
 */
export declare function loadEventCodeMap(jsonPath?: string): void;
export declare function getEventDescription(code: number): string;
/** Combine eventCode and subCode into a single lookup key (mirrors Python: eventCode | subCode) */
export declare function fullCode(eventCode: number, subCode: number): number;
/** Look up event_code number by its BS2_EVENT_* string name */
export declare function codeByName(name: string): number | undefined;
//# sourceMappingURL=eventCodes.d.ts.map