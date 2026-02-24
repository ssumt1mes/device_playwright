import * as path from 'path';
import { DashboardServer } from '../../src/dashboard/DashboardServer';

const port = parseInt(process.env.PW_DASH_PORT ?? '3399', 10);
const traceDir = process.env.PW_DASH_TRACE_DIR ?? path.join(process.cwd(), '.tmp', 'dashboard-traces');

async function main(): Promise<void> {
  const dashboard = new DashboardServer({
    port,
    traceDir,
    quiet: true,
    enableMockApi: true,
  });

  await dashboard.listen();
  // eslint-disable-next-line no-console
  console.log(`[dashboard-mock] listening on http://127.0.0.1:${port}`);

  let closed = false;
  const shutdown = async () => {
    if (closed) return;
    closed = true;
    await dashboard.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => { void shutdown(); });
  process.on('SIGTERM', () => { void shutdown(); });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
