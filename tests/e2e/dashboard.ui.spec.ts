import { test, expect, APIRequestContext } from '@playwright/test';
import {
  failTestName,
  makeDeviceEvents,
  makeReporterEvents,
  makeTrace,
  mockDeviceId,
  passTestName,
  suiteName,
} from '../fixtures/dashboard.mock';

async function postJson(request: APIRequestContext, path: string, data: unknown): Promise<void> {
  const res = await request.post(path, { data });
  expect(res.status(), `POST ${path}`).toBe(204);
}

test('renders dashboard flow from dummy reporter, trace, and device events', async ({ page, request }) => {
  await postJson(request, '/api/mock/reset', {});
  await page.goto('/');
  await expect(page.locator('#ws-label')).toHaveText('Live');

  for (const ev of makeReporterEvents()) {
    await postJson(request, '/api/reporter', ev);
  }

  await expect(page.locator(`[data-suite="${suiteName}"] .suite-status`)).toHaveText('failed');
  await expect(page.locator('#test-pass-count')).toHaveText('1 passed');
  await expect(page.locator('#test-fail-count')).toHaveText('1 failed');
  await expect(page.locator(`[data-test="${suiteName}::${passTestName}"]`)).toHaveClass(/status-passed/);
  await expect(page.locator(`[data-test="${suiteName}::${failTestName}"]`)).toHaveClass(/status-failed/);
  await expect(page.locator(`[data-test-err="${suiteName}::${failTestName}"]`))
    .toContainText('Expected access deny but got success');

  await postJson(request, '/api/trace', makeTrace());
  const traceBtn = page.locator(`[data-trace-key="${suiteName}::${passTestName}"]`);
  await expect(traceBtn).toBeVisible();
  await traceBtn.click();

  await expect(page.locator('#trace-modal')).toHaveClass(/open/);
  await expect(page.locator('#trace-result-badge')).toHaveText('PASSED');
  await expect(page.locator('#trace-test-name')).toHaveText(passTestName);
  await expect(page.locator('#trace-entries .trace-entry')).toHaveCount(3);
  await expect(page.locator('#trace-entries')).toContainText('detectCard');
  await expect(page.locator('#trace-entries')).toContainText('toHaveEventCode(0x1006)');
  await page.keyboard.press('Escape');
  await expect(page.locator('#trace-modal')).not.toHaveClass(/open/);

  for (const ev of makeDeviceEvents()) {
    await postJson(request, '/api/mock/device-event', ev);
  }

  await expect(page.locator('#event-count')).toHaveText('2');
  await expect(page.locator('#event-log')).toContainText(`dev:${mockDeviceId}`);
  await expect(page.locator('#event-log')).toContainText('user001');
  await expect(page.locator('#flow-timeline')).toContainText('1:1 authentication success(card)');
  await expect(page.locator('#flow-timeline')).toContainText('dev:2001');
  await expect(page.locator('#device-grid')).toContainText(`ID: ${mockDeviceId}`);
});
