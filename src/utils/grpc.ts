import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import * as path from 'path';
import * as fs from 'fs';

const PROTO_DIR = path.resolve(__dirname, '../../proto');

const LOADER_OPTIONS: protoLoader.Options = {
  keepCase: false,      // converts snake_case to camelCase
  longs: Number,
  enums: String,
  defaults: true,
  oneofs: true,
  includeDirs: [PROTO_DIR],
};

// Cache loaded package definitions
const packageCache = new Map<string, protoLoader.PackageDefinition>();

export function loadProto(protoFile: string): protoLoader.PackageDefinition {
  if (packageCache.has(protoFile)) {
    return packageCache.get(protoFile)!;
  }
  const def = protoLoader.loadSync(path.join(PROTO_DIR, protoFile), LOADER_OPTIONS);
  packageCache.set(protoFile, def);
  return def;
}

export function createChannel(addr: string, certPath?: string): grpc.Channel {
  const creds = certPath
    ? grpc.credentials.createSsl(fs.readFileSync(certPath))
    : grpc.credentials.createInsecure();
  return new grpc.Channel(addr, creds, {});
}

export function createCredentials(certPath?: string): grpc.ChannelCredentials {
  if (certPath) {
    const rootCa = fs.readFileSync(certPath);
    return grpc.credentials.createSsl(rootCa);
  }
  return grpc.credentials.createInsecure();
}

/** Wraps a gRPC unary call in a Promise */
export function callUnary<TReq, TRes>(
  client: grpc.Client,
  method: string,
  request: TReq
): Promise<TRes> {
  return new Promise((resolve, reject) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (client as any)[method](request, (err: grpc.ServiceError | null, response: TRes) => {
      if (err) reject(err);
      else resolve(response);
    });
  });
}
