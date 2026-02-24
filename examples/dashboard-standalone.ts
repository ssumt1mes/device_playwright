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
const DEVICE_IPS   = (process.env.DEVICE_IPS  ?? '192.168.28.150').split(',');
const DASH_PORT    = parseInt(process.env.DASH_PORT   ?? '3333', 10);

async function main() {
  const addr  = `${GATEWAY_IP}:${GATEWAY_PORT}`;
  const creds = createCredentials();  // insecure; add certPath for TLS

  // Connect to gateway
  const dp = await DevicePlaywright.connect({ ipAddr: GATEWAY_IP, port: GATEWAY_PORT });
  const ctx = dp.newContext();

  // Connect each device
  const devices = await Promise.all(
    DEVICE_IPS.map(ip => ctx.connectDevice({ ipAddr: ip.trim() }))
  );

  const deviceIds = devices.map(d => d.deviceId);
  console.log('Connected devices:', deviceIds);

  // Start dashboard
  const eventSvc = new EventService(addr, creds);
  const dash = new DashboardServer(eventSvc, { port: DASH_PORT });
  await dash.start(deviceIds);

  console.log(`\nDashboard: http://localhost:${DASH_PORT}`);
  console.log('Press Ctrl+C to stop.\n');

  process.on('SIGINT', async () => {
    await dash.stop();
    await dp.close();
    process.exit(0);
  });
}

main().catch(err => { console.error(err); process.exit(1); });
