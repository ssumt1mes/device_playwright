import * as grpc from '@grpc/grpc-js';
export interface AuthConfig {
    [key: string]: unknown;
}
export declare class AuthService {
    private client;
    constructor(addr: string, creds: grpc.ChannelCredentials);
    getAuthConfig(deviceId: number): Promise<AuthConfig>;
    setAuthConfig(deviceId: number, config: AuthConfig): Promise<void>;
    setAuthConfigMulti(deviceIds: number[], config: AuthConfig): Promise<void>;
    close(): void;
}
//# sourceMappingURL=AuthService.d.ts.map