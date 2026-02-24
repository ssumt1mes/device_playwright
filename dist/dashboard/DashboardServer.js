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
exports.DashboardServer = void 0;
const http = __importStar(require("http"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const ws_1 = require("ws");
const DeviceStateTracker_1 = require("./DeviceStateTracker");
class DashboardServer {
    constructor(options = {}) {
        this.options = options;
        this.stream = null;
        this.tracker = new DeviceStateTracker_1.DeviceStateTracker();
        this.suites = new Map();
        this.traces = [];
        this.port = options.port ?? 3333;
        this.traceDir = options.traceDir ?? path.join(process.cwd(), 'traces');
        this.httpServer = http.createServer((req, res) => this.handleHttp(req, res));
        this.wss = new ws_1.WebSocketServer({ server: this.httpServer });
        this.wss.on('connection', (ws) => {
            const msg = {
                type: 'init',
                deviceStates: this.tracker.getAllStates(),
                suites: [...this.suites.values()],
                traces: this.listTraceFiles(),
            };
            ws.send(JSON.stringify(msg));
        });
    }
    async listen() {
        await new Promise((resolve, reject) => {
            this.httpServer.listen(this.port, () => {
                if (!this.options.quiet)
                    console.log(`[Dashboard] http://localhost:${this.port}`);
                resolve();
            }).on('error', reject);
        });
    }
    async attachEventService(eventService, deviceIds) {
        if (deviceIds.length > 0) {
            await eventService.enableMonitoringMulti(deviceIds);
            for (const id of deviceIds)
                this.tracker.getOrCreate(id);
        }
        this.stream = eventService.subscribeRealtimeLog(32);
        this.stream.on('data', (event) => this.injectEvent(event));
        this.stream.on('error', () => { });
    }
    injectEvent(event) {
        const flowEvent = this.tracker.onEvent(event);
        const deviceState = this.tracker.getState(event.deviceId);
        this.broadcast({ type: 'device_event', event: flowEvent, deviceState });
    }
    async stop() {
        this.stream?.cancel();
        this.wss.close();
        await new Promise((resolve) => this.httpServer.close(() => resolve()));
    }
    handleHttp(req, res) {
        const url = req.url ?? '/';
        if (req.method === 'POST' && url === '/api/reporter') {
            this.readBody(req, (body) => {
                try {
                    this.onReporterEvent(JSON.parse(body));
                    res.writeHead(204);
                    res.end();
                }
                catch {
                    res.writeHead(400);
                    res.end();
                }
            });
            return;
        }
        if (req.method === 'POST' && url === '/api/trace') {
            this.readBody(req, (body) => {
                try {
                    const trace = JSON.parse(body);
                    const filename = this.saveTrace(trace);
                    this.broadcast({ type: 'trace_saved', filename, trace });
                    res.writeHead(204);
                    res.end();
                }
                catch {
                    res.writeHead(400);
                    res.end();
                }
            });
            return;
        }
        if (this.options.enableMockApi && req.method === 'POST' && url === '/api/mock/device-event') {
            this.readBody(req, (body) => {
                try {
                    this.injectEvent(JSON.parse(body));
                    res.writeHead(204);
                    res.end();
                }
                catch {
                    res.writeHead(400);
                    res.end();
                }
            });
            return;
        }
        if (this.options.enableMockApi && req.method === 'POST' && url === '/api/mock/reset') {
            this.resetState(true);
            res.writeHead(204);
            res.end();
            return;
        }
        if (req.method === 'GET' && url === '/api/traces') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(this.listTraceFiles()));
            return;
        }
        if (req.method === 'GET' && url.startsWith('/api/trace/')) {
            const file = path.basename(url.slice('/api/trace/'.length));
            const filePath = path.join(this.traceDir, file);
            if (!filePath.startsWith(this.traceDir)) {
                res.writeHead(403);
                res.end();
                return;
            }
            fs.readFile(filePath, (err, data) => {
                if (err) {
                    res.writeHead(404);
                    res.end();
                    return;
                }
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(data);
            });
            return;
        }
        this.serveStatic(url, res);
    }
    readBody(req, cb) {
        let body = '';
        req.on('data', (chunk) => { body += chunk.toString(); });
        req.on('end', () => cb(body));
    }
    serveStatic(url, res) {
        const publicDir = path.join(__dirname, 'public');
        const filePath = path.join(publicDir, url === '/' ? '/index.html' : url);
        if (!filePath.startsWith(publicDir)) {
            res.writeHead(403);
            res.end();
            return;
        }
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            const mime = {
                '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css', '.json': 'application/json',
            };
            res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] ?? 'text/plain' });
            res.end(data);
        });
    }
    onReporterEvent(event) {
        const suiteName = event.suiteName ?? '';
        const testName = event.testName ?? '';
        if (event.type === 'run_start')
            this.suites.clear();
        if (event.type === 'suite_start') {
            this.suites.set(suiteName, { suiteName, status: 'running', tests: [], startTime: event.timestamp });
        }
        if (event.type === 'test_start') {
            this.suites.get(suiteName)?.tests.push({ suiteName, testName, status: 'running', startTime: event.timestamp });
        }
        if (event.type === 'test_done') {
            const test = this.suites.get(suiteName)?.tests.find(t => t.testName === testName);
            if (test) {
                test.status = event.status ?? 'skipped';
                test.duration = event.duration;
                test.error = event.error;
            }
        }
        if (event.type === 'suite_done') {
            const suite = this.suites.get(suiteName);
            if (suite) {
                suite.status = 'done';
                suite.duration = event.duration;
            }
        }
        this.broadcast({ type: 'test_event', event, suites: [...this.suites.values()] });
    }
    saveTrace(trace) {
        fs.mkdirSync(this.traceDir, { recursive: true });
        const safe = trace.testName.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60);
        const filename = `${safe}_${trace.startTime}.json`;
        fs.writeFileSync(path.join(this.traceDir, filename), JSON.stringify(trace, null, 2));
        this.traces.push(trace);
        return filename;
    }
    resetState(clearTraceFiles) {
        this.tracker = new DeviceStateTracker_1.DeviceStateTracker();
        this.suites.clear();
        this.traces = [];
        if (clearTraceFiles) {
            try {
                for (const file of fs.readdirSync(this.traceDir)) {
                    if (file.endsWith('.json'))
                        fs.unlinkSync(path.join(this.traceDir, file));
                }
            }
            catch {
                // ignore cleanup errors in test mode
            }
        }
    }
    listTraceFiles() {
        try {
            return fs.readdirSync(this.traceDir).filter(f => f.endsWith('.json')).reverse();
        }
        catch {
            return [];
        }
    }
    broadcast(msg) {
        const data = JSON.stringify(msg);
        this.wss.clients.forEach((c) => { if (c.readyState === ws_1.WebSocket.OPEN)
            c.send(data); });
    }
}
exports.DashboardServer = DashboardServer;
//# sourceMappingURL=DashboardServer.js.map