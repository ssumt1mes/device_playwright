/**
 * basic-auth-test.ts
 *
 * Example: Connect to a device gateway, connect a device,
 * wait for a card authentication success event.
 *
 * Run:
 *   npx ts-node examples/basic-auth-test.ts
 *
 * Requires:
 *   - Device Gateway running at GATEWAY_IP:4000
 *   - A Suprema device at DEVICE_IP:51211
 */

import { DevicePlaywright, expect, EventCode } from '../src/index';

const GATEWAY_IP = '192.168.28.111';
const GATEWAY_PORT = 4000;

const DEVICE_IP = '192.168.28.150';
const DEVICE_PORT = 51211;

const TEST_USER_ID = 'user001';

async function main() {
  console.log('=== device-playwright: basic auth test ===\n');

  // 1. Connect to Gateway (analogous to playwright.chromium.launch())
  const dp = await DevicePlaywright.connect({
    ipAddr: GATEWAY_IP,
    port: GATEWAY_PORT,
    // certPath: './cert/ca.crt',   // add for TLS
  });
  console.log(`Connected to Gateway at ${GATEWAY_IP}:${GATEWAY_PORT}`);

  try {
    // 2. Connect to device (analogous to browser.newPage())
    const device = await dp.newDevice(DEVICE_IP, DEVICE_PORT);
    console.log(`Connected to device ${device.deviceId} at ${DEVICE_IP}`);

    // ─── Test: Card Authentication Success ──────────────────────────────────

    // 3. Start waiting for auth success BEFORE the action
    //    (analogous to page.waitForEvent('response') in Playwright)
    const eventPromise = device.waitForEvent({
      eventCode: EventCode.AUTH_SUCCESS,   // 0x1006
      userId: TEST_USER_ID,
      timeout: 5000,
    });

    console.log(`\nWaiting for auth success event (userId=${TEST_USER_ID})...`);
    console.log('→ Please scan the card on the device now.\n');

    // In a real test, you'd call: await device.detectCard(cardBuffer)
    // For this example, we just wait for a manual card scan.

    // 4. Assert the event
    const event = await eventPromise;

    expect(event)
      .toBeEvent()
      .toHaveEventCode(EventCode.AUTH_SUCCESS)
      .toHaveUserId(TEST_USER_ID);

    console.log('✓ Auth success event received!');
    console.log(`  eventCode: 0x${event!.eventCode.toString(16).toUpperCase()}`);
    console.log(`  userId:    ${event!.userId}`);
    console.log(`  deviceId:  ${event!.deviceId}`);

    // ─── Test: Auth Failure (expect null = timeout) ──────────────────────────

    console.log('\nWaiting for auth failure event (should timeout)...');
    const failEvent = await device.waitForEvent({
      eventCode: EventCode.AUTH_FAILED,
      userId: TEST_USER_ID,
      timeout: 2000,  // short timeout
    });

    expect(failEvent).toBeTimeout();
    console.log('✓ No failure event (as expected).');

  } finally {
    await dp.close();
    console.log('\nGateway connection closed.');
  }
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
