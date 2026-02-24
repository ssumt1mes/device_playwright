import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { loadProto, callUnary } from '../utils/grpc';
import { DeviceInfo, StatusChange } from '../types/devices';
import { ConnectInfo } from '../types/devices';

type AnyClient = grpc.Client & Record<string, Function>;

export class ConnectService {
  private client: AnyClient;

  constructor(addr: string, creds: grpc.ChannelCredentials) {
    const def = loadProto('connect.proto');
    const pkg = grpc.loadPackageDefinition(def) as Record<string, unknown>;
    const ConnectClient = (pkg['gsdk'] as Record<string, unknown>)['connect'] as Record<string, unknown>;
    const ClientCtor = ConnectClient['Connect'] as new (
      addr: string,
      creds: grpc.ChannelCredentials
    ) => AnyClient;
    this.client = new ClientCtor(addr, creds);
  }

  async connect(info: ConnectInfo): Promise<number> {
    const req = {
      connectInfo: {
        iPAddr: info.ipAddr,
        port: info.port,
        useSSL: info.useSSL ?? false,
      },
    };
    const res = await callUnary<unknown, { deviceId: number }>(this.client, 'connect', req);
    return res.deviceId;
  }

  async disconnect(deviceIds: number[]): Promise<void> {
    await callUnary(this.client, 'disconnect', { deviceIds });
  }

  async disconnectAll(): Promise<void> {
    await callUnary(this.client, 'disconnectAll', {});
  }

  async getDeviceList(): Promise<DeviceInfo[]> {
    const res = await callUnary<unknown, { deviceInfos: DeviceInfo[] }>(
      this.client,
      'getDeviceList',
      {}
    );
    return res.deviceInfos ?? [];
  }

  async searchDevice(timeoutSec: number): Promise<DeviceInfo[]> {
    const res = await callUnary<unknown, { deviceInfos: DeviceInfo[] }>(
      this.client,
      'searchDevice',
      { timeout: timeoutSec }
    );
    return res.deviceInfos ?? [];
  }

  /** Subscribe to device connection status changes (streaming) */
  subscribeStatus(queueSize = 16): grpc.ClientReadableStream<StatusChange> {
    return this.client.subscribeStatus({ queueSize }) as grpc.ClientReadableStream<StatusChange>;
  }

  close(): void {
    this.client.close();
  }
}
