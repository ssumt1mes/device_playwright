import * as grpc from '@grpc/grpc-js';
import { loadProto, callUnary } from '../utils/grpc';

type AnyClient = grpc.Client & Record<string, Function>;

export interface AuthConfig {
  [key: string]: unknown;
}

export class AuthService {
  private client: AnyClient;

  constructor(addr: string, creds: grpc.ChannelCredentials) {
    const def = loadProto('auth.proto');
    const pkg = grpc.loadPackageDefinition(def) as Record<string, unknown>;
    const svc = (pkg['gsdk'] as Record<string, unknown>)['auth'] as Record<string, unknown>;
    const ClientCtor = svc['Auth'] as new (
      addr: string,
      creds: grpc.ChannelCredentials
    ) => AnyClient;
    this.client = new ClientCtor(addr, creds);
  }

  async getAuthConfig(deviceId: number): Promise<AuthConfig> {
    const res = await callUnary<unknown, { config: AuthConfig }>(
      this.client,
      'getConfig',
      { deviceId }
    );
    return res.config;
  }

  async setAuthConfig(deviceId: number, config: AuthConfig): Promise<void> {
    await callUnary(this.client, 'setConfig', { deviceId, config });
  }

  async setAuthConfigMulti(deviceIds: number[], config: AuthConfig): Promise<void> {
    await callUnary(this.client, 'setConfigMulti', { deviceIds, config });
  }

  close(): void {
    this.client.close();
  }
}
