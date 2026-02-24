import * as http from 'http';
import * as https from 'https';
import { EventLog } from '../src/types/events';
import { TestReporterEvent, TestTrace } from '../src/reporter/types';

const DASHBOARD_URL = process.env.DASHBOARD_URL ?? 'http://localhost:3333';
const DEVICE_ID = parseInt(process.env.DEMO_DEVICE_ID ?? '9001', 10);
const USER_ID = process.env.DEMO_USER_ID ?? 'demo-user';
const RESET_FIRST = process.env.DEMO_RESET !== '0';
const STEP_DELAY_MS = parseInt(process.env.DEMO_STEP_DELAY_MS ?? '120', 10);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson(pathname: string, payload: unknown, allowNotFound = false): Promise<void> {
  const body = JSON.stringify(payload);
  const url = new URL(pathname, DASHBOARD_URL);
  const lib = url.protocol === 'https:' ? https : http;

  await new Promise<void>((resolve, reject) => {
    const req = lib.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        const ok = res.statusCode === 204 || (allowNotFound && res.statusCode === 404);
        if (ok) resolve();
        else reject(new Error(`POST ${pathname} failed (status=${res.statusCode})`));
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function main(): Promise<void> {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const suite = 'demo.auth.flow';
  const testName = 'card auth success should unlock door';

  if (RESET_FIRST) {
    await postJson('/api/mock/reset', {}, true);
  }

  await postJson('/api/mock/device-connect', {
    deviceId: DEVICE_ID,
    ipAddr: process.env.DEMO_DEVICE_IP ?? '192.168.0.201',
    port: parseInt(process.env.DEMO_DEVICE_PORT ?? '51211', 10),
    useSSL: false,
    connected: true,
  }, true);

  const reporterEvents: TestReporterEvent[] = [
    { type: 'run_start', timestamp: nowMs },
    { type: 'suite_start', suiteName: suite, timestamp: nowMs + 20 },
    { type: 'test_start', suiteName: suite, testName, timestamp: nowMs + 40 },
  ];

  const deviceEvents: EventLog[] = [
    {
      id: 1,
      timestamp: nowSec + 1,
      deviceId: DEVICE_ID,
      userId: USER_ID,
      entityId: 0,
      eventCode: 0x1006,
      subCode: 0,
      hasImage: false,
      changedOnDevice: false,
      temperature: 0,
      cardData: null,
    },
    {
      id: 2,
      timestamp: nowSec + 2,
      deviceId: DEVICE_ID,
      userId: '',
      entityId: 1,
      eventCode: 0x5000,
      subCode: 0,
      hasImage: false,
      changedOnDevice: false,
      temperature: 0,
      cardData: null,
    },
    {
      id: 3,
      timestamp: nowSec + 3,
      deviceId: DEVICE_ID,
      userId: '',
      entityId: 1,
      eventCode: 0x5200,
      subCode: 0,
      hasImage: false,
      changedOnDevice: false,
      temperature: 0,
      cardData: null,
    },
  ];

  const testDone: TestReporterEvent = {
    type: 'test_done',
    suiteName: suite,
    testName,
    status: 'passed',
    duration: 740,
    timestamp: nowMs + 820,
  };

  const suiteDone: TestReporterEvent = {
    type: 'suite_done',
    suiteName: suite,
    passed: 1,
    failed: 0,
    duration: 820,
    timestamp: nowMs + 840,
  };

  const runDone: TestReporterEvent = {
    type: 'run_complete',
    passed: 1,
    failed: 0,
    skipped: 0,
    duration: 860,
    timestamp: nowMs + 860,
  };

  const trace: TestTrace = {
    suiteName: suite,
    testName,
    startTime: nowMs + 40,
    endTime: nowMs + 820,
    duration: 780,
    result: 'passed',
    deviceIds: [DEVICE_ID],
    entries: [
      { kind: 'action', offsetMs: 30, name: 'detectCard', detail: USER_ID },
      {
        kind: 'event',
        offsetMs: 210,
        name: '1:1 authentication success(card)',
        detail: `dev:${DEVICE_ID}`,
        eventCode: 0x1006,
        userId: USER_ID,
      },
      {
        kind: 'event',
        offsetMs: 350,
        name: 'Door is unlocked',
        detail: `dev:${DEVICE_ID}`,
        eventCode: 0x5000,
      },
      {
        kind: 'assert',
        offsetMs: 410,
        name: 'toHaveEventCode(0x1006)',
        passed: true,
      },
      {
        kind: 'assert',
        offsetMs: 500,
        name: 'door state changed',
        passed: true,
      },
    ],
  };

  for (const e of reporterEvents) {
    await postJson('/api/reporter', e);
    await sleep(STEP_DELAY_MS);
  }

  for (const e of deviceEvents) {
    await postJson('/api/mock/device-event', e, true);
    await sleep(STEP_DELAY_MS);
  }

  await postJson('/api/reporter', testDone);
  await sleep(STEP_DELAY_MS);
  await postJson('/api/trace', trace);
  await sleep(STEP_DELAY_MS);
  await postJson('/api/reporter', suiteDone);
  await sleep(STEP_DELAY_MS);
  await postJson('/api/reporter', runDone);

  console.log(`[Demo] seeded dashboard at ${DASHBOARD_URL}`);
  console.log('[Demo] If event rows did not appear, run dashboard with DASH_MOCK_API=1');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
