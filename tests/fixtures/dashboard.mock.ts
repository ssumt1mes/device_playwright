import { TestReporterEvent, TestTrace } from '../../src/reporter/types';
import { EventLog } from '../../src/types/events';

export const suiteName = 'auth.e2e';
export const passTestName = 'card auth success';
export const failTestName = 'card auth denied';
export const mockDeviceId = 2001;

export function makeReporterEvents(baseTs = Date.now()): TestReporterEvent[] {
  return [
    { type: 'run_start', timestamp: baseTs },
    { type: 'suite_start', suiteName, timestamp: baseTs + 10 },
    { type: 'test_start', suiteName, testName: passTestName, timestamp: baseTs + 20 },
    {
      type: 'test_done',
      suiteName,
      testName: passTestName,
      status: 'passed',
      duration: 120,
      timestamp: baseTs + 160,
    },
    { type: 'test_start', suiteName, testName: failTestName, timestamp: baseTs + 170 },
    {
      type: 'test_done',
      suiteName,
      testName: failTestName,
      status: 'failed',
      duration: 95,
      error: 'Expected access deny but got success',
      timestamp: baseTs + 280,
    },
    {
      type: 'suite_done',
      suiteName,
      passed: 1,
      failed: 1,
      duration: 300,
      timestamp: baseTs + 300,
    },
    {
      type: 'run_complete',
      passed: 1,
      failed: 1,
      skipped: 0,
      duration: 320,
      timestamp: baseTs + 320,
    },
  ];
}

export function makeTrace(baseTs = Date.now()): TestTrace {
  return {
    suiteName,
    testName: passTestName,
    startTime: baseTs,
    endTime: baseTs + 420,
    duration: 420,
    result: 'passed',
    deviceIds: [mockDeviceId],
    entries: [
      { kind: 'action', offsetMs: 40, name: 'detectCard', detail: 'user001' },
      {
        kind: 'event',
        offsetMs: 180,
        name: '1:1 authentication success(card)',
        detail: `dev:${mockDeviceId}`,
        eventCode: 0x1006,
        userId: 'user001',
      },
      { kind: 'assert', offsetMs: 220, name: 'toHaveEventCode(0x1006)', passed: true },
    ],
  };
}

export function makeDeviceEvents(baseTsSec = Math.floor(Date.now() / 1000)): EventLog[] {
  return [
    {
      id: 1,
      timestamp: baseTsSec,
      deviceId: mockDeviceId,
      userId: 'user001',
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
      timestamp: baseTsSec + 1,
      deviceId: mockDeviceId,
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
}
