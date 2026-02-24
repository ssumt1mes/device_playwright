"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadEventCodeMap = loadEventCodeMap;
exports.getEventDescription = getEventDescription;
exports.fullCode = fullCode;
exports.codeByName = codeByName;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// (event_code | sub_code) → human-readable description
let codeMap = new Map();
// event_code_str → event_code number (for building EventCode constants at runtime)
let strToCode = new Map();
const DEFAULT_JSON_PATH = path.resolve(__dirname, '../../proto/event_code.json');
/**
 * Load event code descriptions from GSDK's event_code.json.
 * Format: { "entries": [{ "event_code": 4096, "sub_code": 0, "desc": "..." }, ...] }
 *
 * Defaults to proto/event_code.json bundled with the package.
 */
function loadEventCodeMap(jsonPath = DEFAULT_JSON_PATH) {
    try {
        const raw = fs.readFileSync(jsonPath, 'utf-8');
        const data = JSON.parse(raw);
        for (const entry of data.entries) {
            const key = entry.event_code | entry.sub_code;
            // Prefer desc, fall back to event_code_str + sub_code_str
            const label = entry.desc || entry.event_code_str + (entry.sub_code_str ? `(${entry.sub_code_str})` : '');
            codeMap.set(key, label);
            if (entry.event_code_str) {
                strToCode.set(entry.event_code_str, entry.event_code);
            }
        }
    }
    catch {
        // Non-fatal: descriptions will fall back to hex codes
    }
}
// Auto-load on import
loadEventCodeMap();
function getEventDescription(code) {
    return codeMap.get(code) ?? `0x${code.toString(16).toUpperCase().padStart(4, '0')}`;
}
/** Combine eventCode and subCode into a single lookup key (mirrors Python: eventCode | subCode) */
function fullCode(eventCode, subCode) {
    return eventCode | subCode;
}
/** Look up event_code number by its BS2_EVENT_* string name */
function codeByName(name) {
    return strToCode.get(name);
}
//# sourceMappingURL=eventCodes.js.map