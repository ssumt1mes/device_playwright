import * as grpc from '@grpc/grpc-js';
export interface UserHdr {
    id: string;
    name?: string;
    startTime?: number;
    endTime?: number;
    [key: string]: unknown;
}
export interface UserInfo {
    hdr: UserHdr;
    cards?: unknown[];
    fingers?: unknown[];
    faces?: unknown[];
    [key: string]: unknown;
}
export declare class UserService {
    private client;
    constructor(addr: string, creds: grpc.ChannelCredentials);
    enrollUsers(deviceId: number, users: UserInfo[]): Promise<void>;
    getUsers(deviceId: number, userIds?: string[]): Promise<UserInfo[]>;
    removeUsers(deviceId: number, userIds: string[]): Promise<void>;
    removeAllUsers(deviceId: number): Promise<void>;
    close(): void;
}
//# sourceMappingURL=UserService.d.ts.map