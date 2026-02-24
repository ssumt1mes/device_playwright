import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
export declare function loadProto(protoFile: string): protoLoader.PackageDefinition;
export declare function createChannel(addr: string, certPath?: string): grpc.Channel;
export declare function createCredentials(certPath?: string): grpc.ChannelCredentials;
/** Wraps a gRPC unary call in a Promise */
export declare function callUnary<TReq, TRes>(client: grpc.Client, method: string, request: TReq): Promise<TRes>;
//# sourceMappingURL=grpc.d.ts.map