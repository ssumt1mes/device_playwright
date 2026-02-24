import * as grpc from '@grpc/grpc-js';
import { loadProto, callUnary } from '../utils/grpc';
import { EventLog } from '../types/events';

type AnyClient = grpc.Client & Record<string, Function>;

export class EventService {
  private client: AnyClient;

  constructor(addr: string, creds: grpc.ChannelCredentials) {
    const def = loadProto('event.proto');
    const pkg = grpc.loadPackageDefinition(def) as Record<string, unknown>;
    const svc = (pkg['gsdk'] as Record<string, unknown>)['event'] as Record<string, unknown>;
    const ClientCtor = svc['Event'] as new (
      addr: string,
      creds: grpc.ChannelCredentials
    ) => AnyClient;
    this.client = new ClientCtor(addr, creds);
  }

  async enableMonitoring(deviceId: number): Promise<void> {
    await callUnary(this.client, 'enableMonitoring', { deviceId });
  }

  async enableMonitoringMulti(deviceIds: number[]): Promise<void> {
    await callUnary(this.client, 'enableMonitoringMulti', { deviceIds });
  }

  async disableMonitoring(deviceId: number): Promise<void> {
    await callUnary(this.client, 'disableMonitoring', { deviceId });
  }

  async disableMonitoringMulti(deviceIds: number[]): Promise<void> {
    await callUnary(this.client, 'disableMonitoringMulti', { deviceIds });
  }

  /**
   * Subscribe to real-time event log stream.
   * Returns a gRPC ClientReadableStream of EventLog messages.
   * Caller is responsible for calling .cancel() when done.
   */
  subscribeRealtimeLog(
    queueSize = 16,
    deviceIds: number[] = [],
    eventCodes: number[] = []
  ): grpc.ClientReadableStream<EventLog> {
    return this.client.subscribeRealtimeLog({
      queueSize,
      deviceIds,
      eventCodes,
    }) as grpc.ClientReadableStream<EventLog>;
  }

  async getLog(deviceId: number, startEventId = 0, maxNumOfLog = 1024): Promise<EventLog[]> {
    const res = await callUnary<unknown, { events: EventLog[] }>(this.client, 'getLog', {
      deviceId,
      startEventId,
      maxNumOfLog,
    });
    return res.events ?? [];
  }

  async clearLog(deviceId: number): Promise<void> {
    await callUnary(this.client, 'clearLog', { deviceId });
  }

  close(): void {
    this.client.close();
  }
}
