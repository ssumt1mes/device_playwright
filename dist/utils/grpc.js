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
exports.loadProto = loadProto;
exports.createChannel = createChannel;
exports.createCredentials = createCredentials;
exports.callUnary = callUnary;
const grpc = __importStar(require("@grpc/grpc-js"));
const protoLoader = __importStar(require("@grpc/proto-loader"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const PROTO_DIR = path.resolve(__dirname, '../../proto');
const LOADER_OPTIONS = {
    keepCase: false, // converts snake_case to camelCase
    longs: Number,
    enums: String,
    defaults: true,
    oneofs: true,
    includeDirs: [PROTO_DIR],
};
// Cache loaded package definitions
const packageCache = new Map();
function loadProto(protoFile) {
    if (packageCache.has(protoFile)) {
        return packageCache.get(protoFile);
    }
    const def = protoLoader.loadSync(path.join(PROTO_DIR, protoFile), LOADER_OPTIONS);
    packageCache.set(protoFile, def);
    return def;
}
function createChannel(addr, certPath) {
    const creds = certPath
        ? grpc.credentials.createSsl(fs.readFileSync(certPath))
        : grpc.credentials.createInsecure();
    return new grpc.Channel(addr, creds, {});
}
function createCredentials(certPath) {
    if (certPath) {
        const rootCa = fs.readFileSync(certPath);
        return grpc.credentials.createSsl(rootCa);
    }
    return grpc.credentials.createInsecure();
}
/** Wraps a gRPC unary call in a Promise */
function callUnary(client, method, request) {
    return new Promise((resolve, reject) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        client[method](request, (err, response) => {
            if (err)
                reject(err);
            else
                resolve(response);
        });
    });
}
//# sourceMappingURL=grpc.js.map