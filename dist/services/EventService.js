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
exports.EventService = void 0;
const grpc = __importStar(require("@grpc/grpc-js"));
const grpc_1 = require("../utils/grpc");
class EventService {
    constructor(addr, creds) {
        const def = (0, grpc_1.loadProto)('event.proto');
        const pkg = grpc.loadPackageDefinition(def);
        const svc = pkg['gsdk']['event'];
        const ClientCtor = svc['Event'];
        this.client = new ClientCtor(addr, creds);
    }
    async enableMonitoring(deviceId) {
        await (0, grpc_1.callUnary)(this.client, 'enableMonitoring', { deviceId });
    }
    async enableMonitoringMulti(deviceIds) {
        await (0, grpc_1.callUnary)(this.client, 'enableMonitoringMulti', { deviceIds });
    }
    async disableMonitoring(deviceId) {
        await (0, grpc_1.callUnary)(this.client, 'disableMonitoring', { deviceId });
    }
    async disableMonitoringMulti(deviceIds) {
        await (0, grpc_1.callUnary)(this.client, 'disableMonitoringMulti', { deviceIds });
    }
    /**
     * Subscribe to real-time event log stream.
     * Returns a gRPC ClientReadableStream of EventLog messages.
     * Caller is responsible for calling .cancel() when done.
     */
    subscribeRealtimeLog(queueSize = 16, deviceIds = [], eventCodes = []) {
        return this.client.subscribeRealtimeLog({
            queueSize,
            deviceIds,
            eventCodes,
        });
    }
    async getLog(deviceId, startEventId = 0, maxNumOfLog = 1024) {
        const res = await (0, grpc_1.callUnary)(this.client, 'getLog', {
            deviceId,
            startEventId,
            maxNumOfLog,
        });
        return res.events ?? [];
    }
    async clearLog(deviceId) {
        await (0, grpc_1.callUnary)(this.client, 'clearLog', { deviceId });
    }
    close() {
        this.client.close();
    }
}
exports.EventService = EventService;
//# sourceMappingURL=EventService.js.map