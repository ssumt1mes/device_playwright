import { EventLog, EventFilter } from '../types/events';
/**
 * Checks if an incoming EventLog matches the given filter criteria.
 * Matching logic mirrors Python util.py EventMonitor.eventLoop():
 *   - If a filter field is set, the event must match it to pass
 *   - 0x0000 eventCode = match any event code
 */
export declare function matchesFilter(event: EventLog, filter: EventFilter): boolean;
//# sourceMappingURL=EventFilter.d.ts.map