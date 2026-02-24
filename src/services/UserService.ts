import * as grpc from '@grpc/grpc-js';
import { loadProto, callUnary } from '../utils/grpc';

type AnyClient = grpc.Client & Record<string, Function>;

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

export class UserService {
  private client: AnyClient;

  constructor(addr: string, creds: grpc.ChannelCredentials) {
    const def = loadProto('user.proto');
    const pkg = grpc.loadPackageDefinition(def) as Record<string, unknown>;
    const svc = (pkg['gsdk'] as Record<string, unknown>)['user'] as Record<string, unknown>;
    const ClientCtor = svc['User'] as new (
      addr: string,
      creds: grpc.ChannelCredentials
    ) => AnyClient;
    this.client = new ClientCtor(addr, creds);
  }

  async enrollUsers(deviceId: number, users: UserInfo[]): Promise<void> {
    await callUnary(this.client, 'enroll', { deviceId, users });
  }

  async getUsers(deviceId: number, userIds?: string[]): Promise<UserInfo[]> {
    const req = userIds ? { deviceId, userIds } : { deviceId };
    const res = await callUnary<unknown, { users: UserInfo[] }>(
      this.client,
      'getList',
      req
    );
    return res.users ?? [];
  }

  async removeUsers(deviceId: number, userIds: string[]): Promise<void> {
    await callUnary(this.client, 'delete', { deviceId, userIds });
  }

  async removeAllUsers(deviceId: number): Promise<void> {
    await callUnary(this.client, 'deleteAll', { deviceId });
  }

  close(): void {
    this.client.close();
  }
}
