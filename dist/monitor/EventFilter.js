"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesFilter = matchesFilter;
/**
 * Checks if an incoming EventLog matches the given filter criteria.
 * Matching logic mirrors Python util.py EventMonitor.eventLoop():
 *   - If a filter field is set, the event must match it to pass
 *   - 0x0000 eventCode = match any event code
 */
function matchesFilter(event, filter) {
    // Device filter
    if (filter.deviceId !== undefined && event.deviceId !== filter.deviceId) {
        return false;
    }
    // Event code filter: combine eventCode | subCode like Python SDK does
    if (filter.eventCode && filter.eventCode !== 0x0000) {
        const fullCode = event.eventCode | event.subCode;
        if (fullCode !== filter.eventCode) {
            return false;
        }
    }
    // User ID filter
    if (filter.userId !== undefined && event.userId !== filter.userId) {
        return false;
    }
    // Entity ID filter (e.g., door ID)
    if (filter.entityId !== undefined && event.entityId !== filter.entityId) {
        return false;
    }
    // Card data filter (byte-level comparison)
    if (filter.cardData !== undefined) {
        if (!event.cardData || !event.cardData.equals(filter.cardData)) {
            return false;
        }
    }
    return true;
}
//# sourceMappingURL=EventFilter.js.map