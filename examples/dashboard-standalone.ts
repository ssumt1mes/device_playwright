/**
 * dashboard-standalone.ts
 *
 * Standalone dashboard: connects to a Device Gateway and opens
 * a live web dashboard showing all device events.
 *
 * Run:
 *   npx ts-node examples/dashboard-standalone.ts
 *
 * Then open: http://localhost:3333
 */

import { DevicePlaywright } from '../src/index';
import { DashboardServer } from '../src/dashboard/DashboardServer';
import { EventService } from '../src/services/EventService';
import { createCredentials } from '../src/utils/grpc';

const GATEWAY_IP   = process.env.GATEWAY_IP   ?? '192.168.28.111';
const GATEWAY_PORT = parseInt(process.env.GATEWAY_PORT ?? '4000', 10);
const GATEWAY_CERT_PATH = process.env.GATEWAY_CERT_PATH;
const DASH_PORT    = parseInt(process.env.DASH_PORT   ?? '3333', 10);
const DASH_MOCK_API = process.env.DASH_MOCK_API === '1';
const DASH_SKIP_GATEWAY = process.env.DASH_SKIP_GATEWAY === '1';
const DEFAULT_DEVICE_PORT = 51211;

interface DeviceEndpoint {
  ipAddr: string;
  port: number;
  useSSL: boolean;
}

function parseDeviceEndpoints(raw: string): DeviceEndpoint[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((item) => {
      const parts = item.split(':');
      const ipAddr = parts[0];
      const parsed = parts[1] ? parseInt(parts[1], 10) : DEFAULT_DEVICE_PORT;
      const port = Number.isFinite(parsed) ? parsed : DEFAULT_DEVICE_PORT;
      return { ipAddr, port, useSSL: false };
    });
}

const DEVICE_ENDPOINTS = parseDeviceEndpoints(process.env.DEVICE_IPS ?? '192.168.28.150');

async function main() {
  const addr  = `${GATEWAY_IP}:${GATEWAY_PORT}`;
  const creds = createCredentials(GATEWAY_CERT_PATH);
  const dash = new DashboardServer({ port: DASH_PORT, enableMockApi: DASH_MOCK_API });

  await dash.listen();
  console.log(`\nDashboard: http://localhost:${DASH_PORT}`);
  if (DASH_MOCK_API) {
    console.log('[Dashboard] Mock API enabled: /api/mock/reset, /api/mock/device-connect, /api/mock/device-event');
  }
  if (DASH_SKIP_GATEWAY) {
    console.log('[Dashboard] Skipping gateway/device connection (DASH_SKIP_GATEWAY=1).');
  }

  let dp: DevicePlaywright | null = null;
  let eventSvc: EventService | null = null;

  if (!DASH_SKIP_GATEWAY) {
    try {
      // Connect to gateway
      dp = await DevicePlaywright.connect({
        ipAddr: GATEWAY_IP,
        port: GATEWAY_PORT,
        certPath: GATEWAY_CERT_PATH,
      });
      const ctx = dp.newContext();

      const connected: Array<{ deviceId: number; ipAddr: string; port: number; useSSL: boolean }> = [];
      for (const endpoint of DEVICE_ENDPOINTS) {
        try {
          const device = await ctx.connectDevice(endpoint);
          connected.push({
            deviceId: device.deviceId,
            ipAddr: endpoint.ipAddr,
            port: endpoint.port,
            useSSL: endpoint.useSSL,
          });
          console.log(`[Dashboard] Connected device ${device.deviceId} <- ${endpoint.ipAddr}:${endpoint.port}`);
        } catch (err) {
          console.error(`[Dashboard] Failed device connect: ${endpoint.ipAddr}:${endpoint.port}`);
          console.error(err);
        }
      }

      const deviceIds = connected.map((d) => d.deviceId);
      if (deviceIds.length > 0) {
        console.log('Connected devices:', deviceIds);
      } else {
        console.log('[Dashboard] No connected devices. Dashboard is up without live stream.');
      }

      // Attach real event stream
      eventSvc = new EventService(addr, creds);
      await dash.attachEventService(eventSvc, deviceIds, connected);
    } catch (err) {
      console.error('[Dashboard] Gateway/device attach failed. Dashboard is up without live stream.');
      console.error(err);
      console.error('[Dashboard] Check GATEWAY_IP/GATEWAY_PORT/DEVICE_IPS and try again.');
    }
  }

  console.log('Press Ctrl+C to stop.\n');

  let closed = false;
  const shutdown = async () => {
    if (closed) return;
    closed = true;
    await dash.stop();
    eventSvc?.close();
    if (dp) await dp.close();
    process.exit(0);
  };

  process.on('SIGINT', () => { void shutdown(); });
  process.on('SIGTERM', () => { void shutdown(); });
}

main().catch((err) => { console.error(err); process.exit(1); });
