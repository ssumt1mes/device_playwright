import * as fs from 'fs';
import * as path from 'path';

// event_code.json entry format from GSDK
interface EventCodeEntry {
  event_code: number;
  event_code_str: string;
  sub_code: number;
  sub_code_str: string;
  desc: string;
}

interface EventCodeJson {
  title: string;
  version: string;
  date: string;
  entries: EventCodeEntry[];
}

// (event_code | sub_code) → human-readable description
let codeMap: Map<number, string> = new Map();

// event_code_str → event_code number (for building EventCode constants at runtime)
let strToCode: Map<string, number> = new Map();

const DEFAULT_JSON_PATH = path.resolve(__dirname, '../../proto/event_code.json');

/**
 * Load event code descriptions from GSDK's event_code.json.
 * Format: { "entries": [{ "event_code": 4096, "sub_code": 0, "desc": "..." }, ...] }
 *
 * Defaults to proto/event_code.json bundled with the package.
 */
export function loadEventCodeMap(jsonPath: string = DEFAULT_JSON_PATH): void {
  try {
    const raw = fs.readFileSync(jsonPath, 'utf-8');
    const data: EventCodeJson = JSON.parse(raw);
    for (const entry of data.entries) {
      const key = entry.event_code | entry.sub_code;
      // Prefer desc, fall back to event_code_str + sub_code_str
      const label = entry.desc || entry.event_code_str + (entry.sub_code_str ? `(${entry.sub_code_str})` : '');
      codeMap.set(key, label);
      if (entry.event_code_str) {
        strToCode.set(entry.event_code_str, entry.event_code);
      }
    }
  } catch {
    // Non-fatal: descriptions will fall back to hex codes
  }
}

// Auto-load on import
loadEventCodeMap();

export function getEventDescription(code: number): string {
  return codeMap.get(code) ?? `0x${code.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Combine eventCode and subCode into a single lookup key (mirrors Python: eventCode | subCode) */
export function fullCode(eventCode: number, subCode: number): number {
  return eventCode | subCode;
}

/** Look up event_code number by its BS2_EVENT_* string name */
export function codeByName(name: string): number | undefined {
  return strToCode.get(name);
}
