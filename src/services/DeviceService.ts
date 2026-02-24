import * as grpc from '@grpc/grpc-js';
import { loadProto, callUnary } from '../utils/grpc';

type AnyClient = grpc.Client & Record<string, Function>;

export interface DeviceCapability {
  cardInputSupported: boolean;
  fingerprintInputSupported: boolean;
  faceInputSupported: boolean;
  extendedCardOnlySupported: boolean;
  [key: string]: unknown;
}

export interface DeviceInfo {
  deviceId: number;
  type: number;
  firmwareVersion: string;
  [key: string]: unknown;
}

export class DeviceService {
  private client: AnyClient;

  constructor(addr: string, creds: grpc.ChannelCredentials) {
    const def = loadProto('device.proto');
    const pkg = grpc.loadPackageDefinition(def) as Record<string, unknown>;
    const svc = (pkg['gsdk'] as Record<string, unknown>)['device'] as Record<string, unknown>;
    const ClientCtor = svc['Device'] as new (
      addr: string,
      creds: grpc.ChannelCredentials
    ) => AnyClient;
    this.client = new ClientCtor(addr, creds);
  }

  async getDeviceInfo(deviceId: number): Promise<DeviceInfo> {
    const res = await callUnary<unknown, { deviceInfo: DeviceInfo }>(
      this.client,
      'getInfo',
      { deviceId }
    );
    return res.deviceInfo;
  }

  async getDeviceCapability(deviceId: number): Promise<DeviceCapability> {
    const res = await callUnary<unknown, { deviceCapability: DeviceCapability }>(
      this.client,
      'getCapabilityInfo',
      { deviceId }
    );
    return res.deviceCapability;
  }

  /** Reboot the device */
  async reboot(deviceId: number): Promise<void> {
    await callUnary(this.client, 'reboot', { deviceId });
  }

  /** Reset the device to factory defaults */
  async factoryReset(deviceId: number): Promise<void> {
    await callUnary(this.client, 'factoryReset', { deviceId });
  }

  close(): void {
    this.client.close();
  }
}
