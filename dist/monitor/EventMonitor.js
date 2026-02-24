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
exports.EventMonitor = void 0;
const grpc = __importStar(require("@grpc/grpc-js"));
const EventFilter_1 = require("./EventFilter");
const eventCodes_1 = require("../utils/eventCodes");
const DEFAULT_QUEUE_SIZE = 16;
const DEFAULT_TIMEOUT_MS = 5000;
/**
 * TypeScript port of Python util.py EventMonitor.
 *
 * Usage (Playwright-style):
 * ```ts
 * const monitor = new EventMonitor(eventService, deviceIds, filter);
 * await monitor.start();
 *
 * await device.detectCard(card);
 * const event = await monitor.waitForEvent(5000);
 * // event is null on timeout
 *
 * await monitor.stop();
 * ```
 *
 * Or with async using/dispose (TypeScript 5.2+):
 * ```ts
 * await using monitor = new EventMonitor(eventService, deviceIds, filter);
 * ```
 */
class EventMonitor {
    constructor(eventService, deviceIds, filter = {}) {
        this.eventService = eventService;
        this.deviceIds = deviceIds;
        this.filter = filter;
        this.stream = null;
        this.pendingResolvers = [];
        this.started = false;
    }
    async start() {
        if (this.started)
            return;
        this.started = true;
        await this.eventService.enableMonitoringMulti(this.deviceIds);
        this.stream = this.eventService.subscribeRealtimeLog(this.filter.queueSize ?? DEFAULT_QUEUE_SIZE);
        this.stream.on('data', (event) => this.onEvent(event));
        this.stream.on('error', (err) => {
            if (err.code !== grpc.status.CANCELLED) {
                console.error('[EventMonitor] stream error:', err.message);
            }
            this.drainPending(null);
        });
        this.stream.on('end', () => {
            this.drainPending(null);
        });
    }
    async stop() {
        if (!this.started)
            return;
        this.started = false;
        this.stream?.cancel();
        this.stream = null;
        this.drainPending(null);
        await this.eventService.disableMonitoringMulti(this.deviceIds);
    }
    /**
     * Wait until a matching event arrives or the timeout elapses.
     * Returns the EventLog on success, null on timeout.
     */
    waitForEvent(timeoutMs = DEFAULT_TIMEOUT_MS) {
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                const idx = this.pendingResolvers.findIndex((r) => r.timer === timer);
                if (idx !== -1) {
                    this.pendingResolvers.splice(idx, 1);
                }
                resolve(null);
            }, timeoutMs);
            this.pendingResolvers.push({ resolve, timer });
        });
    }
    onEvent(event) {
        const code = (0, eventCodes_1.fullCode)(event.eventCode, event.subCode);
        if (!this.filter.quiet) {
            console.log(`[EventMonitor] => ${(0, eventCodes_1.getEventDescription)(code)}`);
            console.log(`\x1b[90m${JSON.stringify(event)}\x1b[0m`);
        }
        const matched = (0, EventFilter_1.matchesFilter)(event, this.filter);
        try {
            this.filter.onEvent?.(event, matched);
        }
        catch (err) {
            console.error('[EventMonitor] onEvent callback error:', err);
        }
        if (!matched) {
            return;
        }
        // Matched – resolve first pending waiter
        if (this.filter.quiet) {
            console.log(`[EventMonitor] => ${(0, eventCodes_1.getEventDescription)(code)}`);
            console.log(`\x1b[90m${JSON.stringify(event)}\x1b[0m`);
        }
        if (this.pendingResolvers.length > 0) {
            const waiter = this.pendingResolvers.shift();
            clearTimeout(waiter.timer);
            waiter.resolve(event);
        }
    }
    drainPending(value) {
        for (const waiter of this.pendingResolvers) {
            clearTimeout(waiter.timer);
            waiter.resolve(value);
        }
        this.pendingResolvers = [];
    }
    // TypeScript 5.2+ explicit resource management
    async [Symbol.asyncDispose]() {
        await this.stop();
    }
}
exports.EventMonitor = EventMonitor;
//# sourceMappingURL=EventMonitor.js.map