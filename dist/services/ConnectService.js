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
exports.ConnectService = void 0;
const grpc = __importStar(require("@grpc/grpc-js"));
const grpc_1 = require("../utils/grpc");
class ConnectService {
    constructor(addr, creds) {
        const def = (0, grpc_1.loadProto)('connect.proto');
        const pkg = grpc.loadPackageDefinition(def);
        const ConnectClient = pkg['gsdk']['connect'];
        const ClientCtor = ConnectClient['Connect'];
        this.client = new ClientCtor(addr, creds);
    }
    async connect(info) {
        const req = {
            connectInfo: {
                iPAddr: info.ipAddr,
                port: info.port,
                useSSL: info.useSSL ?? false,
            },
        };
        const res = await (0, grpc_1.callUnary)(this.client, 'connect', req);
        return res.deviceId;
    }
    async disconnect(deviceIds) {
        await (0, grpc_1.callUnary)(this.client, 'disconnect', { deviceIds });
    }
    async disconnectAll() {
        await (0, grpc_1.callUnary)(this.client, 'disconnectAll', {});
    }
    async getDeviceList() {
        const res = await (0, grpc_1.callUnary)(this.client, 'getDeviceList', {});
        return res.deviceInfos ?? [];
    }
    async searchDevice(timeoutSec) {
        const res = await (0, grpc_1.callUnary)(this.client, 'searchDevice', { timeout: timeoutSec });
        return res.deviceInfos ?? [];
    }
    /** Subscribe to device connection status changes (streaming) */
    subscribeStatus(queueSize = 16) {
        return this.client.subscribeStatus({ queueSize });
    }
    close() {
        this.client.close();
    }
}
exports.ConnectService = ConnectService;
//# sourceMappingURL=ConnectService.js.map