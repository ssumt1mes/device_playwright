import * as http from 'http';
import * as path from 'path';
import * as fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import { EventService } from '../services/EventService';
import {
  DeviceStateTracker,
  DeviceState,
  FlowEvent,
  DeviceConnectionInfo,
} from './DeviceStateTracker';
import { EventLog } from '../types/events';
import {
  TestReporterEvent, SuiteRecord, TestTrace,
} from '../reporter/types';

export interface DashboardOptions {
  port?: number;
  traceDir?: string;
  quiet?: boolean;
  /** Enable test-only mock APIs for Playwright/UI verification */
  enableMockApi?: boolean;
}

type WsMessage =
  | { type: 'init'; deviceStates: DeviceState[]; suites: SuiteRecord[]; traces: string[] }
  | { type: 'device_event'; event: FlowEvent; deviceState: DeviceState }
  | { type: 'test_event'; event: TestReporterEvent; suites: SuiteRecord[] }
  | { type: 'trace_saved'; filename: string; trace: TestTrace };

export class DashboardServer {
  private httpServer: http.Server;
  private wss: WebSocketServer;
  private stream: ReturnType<EventService['subscribeRealtimeLog']> | null = null;
  private tracker = new DeviceStateTracker();
  private suites = new Map<string, SuiteRecord>();
  private traces: TestTrace[] = [];
  private readonly port: number;
  private readonly traceDir: string;

  constructor(private readonly options: DashboardOptions = {}) {
    this.port = options.port ?? 3333;
    this.traceDir = options.traceDir ?? path.join(process.cwd(), 'traces');
    this.httpServer = http.createServer((req, res) => this.handleHttp(req, res));
    this.wss = new WebSocketServer({ server: this.httpServer });
    this.wss.on('connection', (ws: WebSocket) => {
      const msg: WsMessage = {
        type: 'init',
        deviceStates: this.tracker.getAllStates(),
        suites: [...this.suites.values()],
        traces: this.listTraceFiles(),
      };
      ws.send(JSON.stringify(msg));
    });
  }

  async listen(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.httpServer.listen(this.port, () => {
        if (!this.options.quiet) console.log(`[Dashboard] http://localhost:${this.port}`);
        resolve();
      }).on('error', reject);
    });
  }

  async attachEventService(
    eventService: EventService,
    deviceIds: number[],
    connections: Array<DeviceConnectionInfo & { deviceId: number }> = []
  ): Promise<void> {
    if (connections.length > 0) {
      for (const conn of connections) {
        this.tracker.setConnectionInfo(conn.deviceId, conn);
        this.tracker.setConnectionState(conn.deviceId, true);
      }
    }

    if (deviceIds.length > 0) {
      await eventService.enableMonitoringMulti(deviceIds);
      for (const id of deviceIds) this.tracker.getOrCreate(id);
    }
    this.broadcastSnapshot();

    this.stream = eventService.subscribeRealtimeLog(32);
    this.stream.on('data', (event: EventLog) => this.injectEvent(event));
    this.stream.on('error', () => {});
  }

  injectEvent(event: EventLog): void {
    const flowEvent = this.tracker.onEvent(event);
    const deviceState = this.tracker.getState(event.deviceId)!;
    this.broadcast({ type: 'device_event', event: flowEvent, deviceState });
  }

  async stop(): Promise<void> {
    this.stream?.cancel();
    this.wss.close();
    await new Promise<void>((resolve) => this.httpServer.close(() => resolve()));
  }

  private handleHttp(req: http.IncomingMessage, res: http.ServerResponse): void {
    const url = req.url ?? '/';

    if (req.method === 'POST' && url === '/api/reporter') {
      this.readBody(req, (body) => {
        try {
          this.onReporterEvent(JSON.parse(body) as TestReporterEvent);
          res.writeHead(204); res.end();
        } catch { res.writeHead(400); res.end(); }
      });
      return;
    }

    if (req.method === 'POST' && url === '/api/trace') {
      this.readBody(req, (body) => {
        try {
          const trace = JSON.parse(body) as TestTrace;
          const filename = this.saveTrace(trace);
          this.broadcast({ type: 'trace_saved', filename, trace });
          res.writeHead(204); res.end();
        } catch { res.writeHead(400); res.end(); }
      });
      return;
    }

    if (this.options.enableMockApi && req.method === 'POST' && url === '/api/mock/device-event') {
      this.readBody(req, (body) => {
        try {
          this.injectEvent(JSON.parse(body) as EventLog);
          res.writeHead(204); res.end();
        } catch { res.writeHead(400); res.end(); }
      });
      return;
    }

    if (this.options.enableMockApi && req.method === 'POST' && url === '/api/mock/device-connect') {
      this.readBody(req, (body) => {
        try {
          const payload = JSON.parse(body) as {
            deviceId: number;
            ipAddr?: string;
            port?: number;
            useSSL?: boolean;
            connected?: boolean;
          };
          this.tracker.getOrCreate(payload.deviceId);
          this.tracker.setConnectionInfo(payload.deviceId, payload);
          this.tracker.setConnectionState(payload.deviceId, payload.connected ?? true);
          this.broadcastSnapshot();
          res.writeHead(204); res.end();
        } catch { res.writeHead(400); res.end(); }
      });
      return;
    }

    if (this.options.enableMockApi && req.method === 'POST' && url === '/api/mock/reset') {
      this.resetState(true);
      this.broadcastSnapshot();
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
      if (!filePath.startsWith(this.traceDir)) { res.writeHead(403); res.end(); return; }
      fs.readFile(filePath, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(data);
      });
      return;
    }

    this.serveStatic(url, res);
  }

  private readBody(req: http.IncomingMessage, cb: (body: string) => void): void {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => cb(body));
  }

  private serveStatic(url: string, res: http.ServerResponse): void {
    const publicDir = path.join(__dirname, 'public');
    const filePath = path.join(publicDir, url === '/' ? '/index.html' : url);
    if (!filePath.startsWith(publicDir)) { res.writeHead(403); res.end(); return; }
    fs.readFile(filePath, (err, data) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      const mime: Record<string, string> = {
        '.html': 'text/html', '.js': 'text/javascript',
        '.css': 'text/css', '.json': 'application/json',
      };
      res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] ?? 'text/plain' });
      res.end(data);
    });
  }

  private onReporterEvent(event: TestReporterEvent): void {
    const suiteName = event.suiteName ?? '';
    const testName = event.testName ?? '';

    if (event.type === 'run_start') this.suites.clear();

    if (event.type === 'suite_start') {
      this.suites.set(suiteName, { suiteName, status: 'running', tests: [], startTime: event.timestamp });
    }

    if (event.type === 'test_start') {
      this.suites.get(suiteName)?.tests.push({ suiteName, testName, status: 'running', startTime: event.timestamp });
    }

    if (event.type === 'test_done') {
      const test = this.suites.get(suiteName)?.tests.find(t => t.testName === testName);
      if (test) { test.status = event.status ?? 'skipped'; test.duration = event.duration; test.error = event.error; }
    }

    if (event.type === 'suite_done') {
      const suite = this.suites.get(suiteName);
      if (suite) { suite.status = 'done'; suite.duration = event.duration; }
    }

    this.broadcast({ type: 'test_event', event, suites: [...this.suites.values()] });
  }

  private saveTrace(trace: TestTrace): string {
    fs.mkdirSync(this.traceDir, { recursive: true });
    const safe = trace.testName.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60);
    const filename = `${safe}_${trace.startTime}.json`;
    fs.writeFileSync(path.join(this.traceDir, filename), JSON.stringify(trace, null, 2));
    this.traces.push(trace);
    return filename;
  }

  private resetState(clearTraceFiles: boolean): void {
    this.tracker = new DeviceStateTracker();
    this.suites.clear();
    this.traces = [];
    if (clearTraceFiles) {
      try {
        for (const file of fs.readdirSync(this.traceDir)) {
          if (file.endsWith('.json')) fs.unlinkSync(path.join(this.traceDir, file));
        }
      } catch {
        // ignore cleanup errors in test mode
      }
    }
  }

  private listTraceFiles(): string[] {
    try { return fs.readdirSync(this.traceDir).filter(f => f.endsWith('.json')).reverse(); }
    catch { return []; }
  }

  private broadcast(msg: WsMessage): void {
    const data = JSON.stringify(msg);
    this.wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(data); });
  }

  private broadcastSnapshot(): void {
    this.broadcast({
      type: 'init',
      deviceStates: this.tracker.getAllStates(),
      suites: [...this.suites.values()],
      traces: this.listTraceFiles(),
    });
  }
}
