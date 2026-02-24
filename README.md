# device_playwright

Suprema BioStar(G-SDK) 장비를 Playwright 스타일로 자동화/검증하는 Node.js/TypeScript 프로젝트입니다.

## 이 프로젝트의 목표

이 프로젝트는 단순 이벤트 수집기가 아니라, 아래를 한 번에 보는 대시보드 기반 테스트 경험을 목표로 합니다.

- 테스트 러너(Jest)에서 어떤 테스트가 실행됐는지
- 테스트 중 장비에서 어떤 이벤트가 발생했는지
- 테스트의 액션/이벤트/assert 흐름(trace)과 최종 pass/fail 피드백

## 웹으로 띄워야 하나요?

필수는 아닙니다.

- 테스트 실행 주체: Jest/Node.js
- 웹 대시보드: 실행 결과와 이벤트 로그를 시각화하는 관측 UI

즉, 테스트는 CLI에서 실행되고, 웹은 “무슨 일이 일어났는지”를 보여주는 역할입니다.

## 핵심 구성

- `src/core`: `DevicePlaywright -> DeviceBrowser -> DeviceContext -> Device`
- `src/services`: gRPC 래퍼 (`Connect/Event/Device/User/Auth`)
- `src/monitor`: 실시간 이벤트 모니터링
- `src/expect`: 장비 이벤트 assertion
- `src/reporter`: Jest 리포터 + TestTracer(trace)
- `src/dashboard`: 웹 대시보드 서버 + 실시간 UI

## 대시보드에서 보이는 정보

- 장비 이벤트 로그: `EventService` 스트림 기반 실시간 표시
- 테스트 실행 흐름: `DevicePlaywrightReporter`가 `run/suite/test` 상태 전송
- 테스트 기록(trace): `TestTracer`가 `action/event/assert` 체인 저장 + 대시보드 전송

## 설치

```bash
npm install
```

## 권장 실행 플로우 (로그 결합 대시보드)

### 1) 대시보드 실행

```bash
GATEWAY_IP=192.168.28.111 \
GATEWAY_PORT=4000 \
DEVICE_IPS=192.168.28.150:51211,192.168.28.151:51211 \
DASH_PORT=3333 \
npm run dashboard
```

TLS를 쓰면 `GATEWAY_CERT_PATH=/path/to/ca.crt`를 추가하세요.

장치 카드에는 연결된 `IP:PORT`가 표시됩니다.

### 2) 테스트를 대시보드 리포터와 함께 실행

```bash
DEVICE_PLAYWRIGHT_DASHBOARD_URL=http://localhost:3333 npm run test:dashboard
```

이렇게 실행하면 테스트 상태가 대시보드에 실시간으로 반영됩니다.

### 3) Python unittest/pytest 결과를 대시보드로 전송

`tools/python_dashboard`의 브리지 러너를 사용하면 Python 테스트도 같은 Tests 패널/trace 뷰어에 표시됩니다.

#### `unittest` 예시 (BES demo/test)

```bash
DEVICE_PLAYWRIGHT_DASHBOARD_URL=http://localhost:3333 \
python3 tools/python_dashboard/unittest_runner.py \
  -s /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo/test \
  -p "test*.py" \
  --add-path /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo \
  --add-path /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo/test
```

#### `pytest` 예시

```bash
DEVICE_PLAYWRIGHT_DASHBOARD_URL=http://localhost:3333 \
python3 tools/python_dashboard/pytest_runner.py \
  --add-path /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo \
  --add-path /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo/test \
  -- /Users/dhwoo/Documents/suprema/BES_QE_SDK/gsdk-client/python/demo/test -q
```

옵션:

- `--no-trace`: trace 파일 전송 비활성화
- `--no-dashboard`: 대시보드 전송 없이 테스트만 실행

### 4) 테스트 내부 흐름(trace)까지 남기기 (선택)

```ts
import { TestTracer, EventCode } from '../src';

const tracer = new TestTracer(eventService, [device.deviceId], 'card auth should pass', 'auth.e2e');
await tracer.start();

try {
  tracer.logAction('detectCard', 'user001');
  const event = await tracer.waitForEvent(
    { eventCode: EventCode.BS2_EVENT_VERIFY_SUCCESS, userId: 'user001' },
    5000
  );
  tracer.logAssert('auth success event received', event !== null);

  await tracer.finish('passed', {
    traceDir: './traces',
    dashboardUrl: process.env.DEVICE_PLAYWRIGHT_DASHBOARD_URL ?? 'http://localhost:3333',
  });
} catch (err) {
  tracer.logAssert('auth success event received', false, String(err));
  await tracer.finish('failed', {
    traceDir: './traces',
    dashboardUrl: process.env.DEVICE_PLAYWRIGHT_DASHBOARD_URL ?? 'http://localhost:3333',
    error: String(err),
  });
  throw err;
}
```

## 기본 테스트 실행 (웹 없이)

```bash
npm test
```

## Playwright로 대시보드 UI 검증 (더미 데이터)

대시보드 mock 서버를 띄운 뒤, 더미 reporter/trace/device event를 주입해서 UI 흐름을 검증할 수 있습니다.

```bash
npm run test:ui
```

실행 대상:

- 스펙: `tests/e2e/dashboard.ui.spec.ts`
- 더미 데이터: `tests/fixtures/dashboard.mock.ts`
- mock 서버: `tests/e2e/dashboard.mock.server.ts` (`/api/mock/reset`, `/api/mock/device-connect`, `/api/mock/device-event`)

## 실대역 없이 더미 데이터로 화면 데모

대시보드만 띄우고(게이트웨이 연결 생략), 더미 이벤트/테스트 흐름/trace를 주입할 수 있습니다.

### 1) Mock API 포함 대시보드 실행

```bash
npm run dashboard:mock
```

### 2) 데모 데이터 주입

```bash
npm run dashboard:demo
```

`http://localhost:3333`에서 테스트 트리, trace 버튼, 이벤트 로그 흐름을 바로 확인할 수 있습니다.

## 요구사항

- Node.js 18+
- 접근 가능한 BioStar Gateway (`ip:port`)
- 접근 가능한 Suprema 장비 (`ip:51211` 기본)
