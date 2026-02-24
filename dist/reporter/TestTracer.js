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
exports.TestTracer = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const http = __importStar(require("http"));
const EventMonitor_1 = require("../monitor/EventMonitor");
const EventFilter_1 = require("../monitor/EventFilter");
const eventCodes_1 = require("../utils/eventCodes");
/**
 * Records the action→event→assert chain during a single test.
 *
 * Usage in tests:
 * ```ts
 * const tracer = new TestTracer(eventService, [deviceId], 'should grant card access');
 * await tracer.start();
 *
 * tracer.logAction('detectCard', 'alice');
 * const event = await tracer.waitForEvent({ eventCode: 0x1006 });
 * tracer.logAssert('toHaveEventCode(0x1006)', event !== null);
 *
 * await tracer.finish('passed', {
 *   traceDir: './traces',
 *   dashboardUrl: 'http://localhost:3333',
 * }); // saves file + notifies dashboard
 * ```
 */
class TestTracer {
    constructor(eventService, deviceIds, testName, suiteName = '') {
        this.eventService = eventService;
        this.deviceIds = deviceIds;
        this.testName = testName;
        this.suiteName = suiteName;
        this.entries = [];
        this.startTime = 0;
        this.monitor = null;
    }
    async start() {
        this.startTime = Date.now();
        this.entries = [];
        // Auto-subscribe to device events and record them
        this.monitor = new EventMonitor_1.EventMonitor(this.eventService, this.deviceIds, {
            onEvent: (event) => this.recordDeviceEvent(event),
        });
        await this.monitor.start();
    }
    recordDeviceEvent(event) {
        const code = (0, eventCodes_1.fullCode)(event.eventCode, event.subCode);
        this.entries.push({
            kind: 'event',
            offsetMs: Date.now() - this.startTime,
            name: (0, eventCodes_1.getEventDescription)(code),
            detail: `dev:${event.deviceId}`,
            eventCode: code,
            userId: event.userId || undefined,
        });
    }
    /** Record a device action (e.g., detectCard, detectFinger) */
    logAction(name, detail) {
        this.entries.push({
            kind: 'action',
            offsetMs: Date.now() - this.startTime,
            name,
            detail,
        });
    }
    /** Record an assertion result */
    logAssert(name, passed, detail) {
        this.entries.push({
            kind: 'assert',
            offsetMs: Date.now() - this.startTime,
            name,
            passed,
            detail,
        });
    }
    /**
     * Wait for a matching event within timeout.
     * Events are still recorded to trace even when they do not match this filter.
     */
    async waitForEvent(filter = {}, timeoutMs = 5000) {
        if (!this.monitor)
            throw new Error('TestTracer not started');
        const deadline = Date.now() + timeoutMs;
        while (true) {
            const remaining = deadline - Date.now();
            if (remaining <= 0)
                return null;
            const event = await this.monitor.waitForEvent(remaining);
            if (!event)
                return null;
            if ((0, EventFilter_1.matchesFilter)(event, filter))
                return event;
        }
    }
    /**
     * Finish tracing: stop monitor, optionally save trace file and notify dashboard.
     */
    async finish(result, options = {}) {
        await this.monitor?.stop();
        this.monitor = null;
        const endTime = Date.now();
        const trace = {
            testName: this.testName,
            suiteName: this.suiteName,
            startTime: this.startTime,
            endTime,
            result,
            duration: endTime - this.startTime,
            deviceIds: this.deviceIds,
            entries: this.entries,
            error: options.error,
        };
        if (options.traceDir) {
            this.saveTrace(trace, options.traceDir);
        }
        if (options.dashboardUrl) {
            this.postTrace(trace, options.dashboardUrl);
        }
        return trace;
    }
    saveTrace(trace, traceDir) {
        fs.mkdirSync(traceDir, { recursive: true });
        const safe = this.testName.replace(/[^a-z0-9_-]/gi, '_').slice(0, 80);
        const filename = `${safe}_${trace.startTime}.json`;
        fs.writeFileSync(path.join(traceDir, filename), JSON.stringify(trace, null, 2));
    }
    postTrace(trace, dashboardUrl) {
        const body = JSON.stringify(trace);
        const url = new URL('/api/trace', dashboardUrl);
        const req = http.request({ hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, () => { });
        req.on('error', () => { });
        req.write(body);
        req.end();
    }
}
exports.TestTracer = TestTracer;
//# sourceMappingURL=TestTracer.js.map