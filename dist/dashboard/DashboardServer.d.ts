import { EventService } from '../services/EventService';
import { EventLog } from '../types/events';
export interface DashboardOptions {
    port?: number;
    traceDir?: string;
    quiet?: boolean;
    /** Enable test-only mock APIs for Playwright/UI verification */
    enableMockApi?: boolean;
}
export declare class DashboardServer {
    private readonly options;
    private httpServer;
    private wss;
    private stream;
    private tracker;
    private suites;
    private traces;
    private readonly port;
    private readonly traceDir;
    constructor(options?: DashboardOptions);
    listen(): Promise<void>;
    attachEventService(eventService: EventService, deviceIds: number[]): Promise<void>;
    injectEvent(event: EventLog): void;
    stop(): Promise<void>;
    private handleHttp;
    private readBody;
    private serveStatic;
    private onReporterEvent;
    private saveTrace;
    private resetState;
    private listTraceFiles;
    private broadcast;
}
//# sourceMappingURL=DashboardServer.d.ts.map