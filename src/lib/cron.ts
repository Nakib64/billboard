import { processBillboardCron } from './db';
import { sendApprovedEmail, sendReplacedOwnerEmail } from './email';

export const CRON_INTERVAL_MS = 10 * 60 * 1000; // Every 10 minutes

declare global {
  var __gdCronTimer: ReturnType<typeof setInterval> | undefined;
}

export async function runBillboardCronWithEmails(triggerSource: string) {
  const result = processBillboardCron(triggerSource);
  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (result.replaced) {
    await sendReplacedOwnerEmail(result.replaced, appBaseUrl);
  }
  if (result.promoted && result.action === 'promoted_from_queue') {
    await sendApprovedEmail(result.promoted, appBaseUrl);
  }
  return result;
}

export function startBillboardCronScheduler() {
  if (globalThis.__gdCronTimer) return;

  // Run an initial non-blocking check shortly after boot, then every 10 minutes
  const initialTimeout = setTimeout(() => {
    void runBillboardCronWithEmails('startup_check').catch((err) => {
      console.error('[cron] startup check failed:', err);
    });
  }, 5000);
  if (typeof initialTimeout.unref === 'function') initialTimeout.unref();

  const timer = setInterval(() => {
    void runBillboardCronWithEmails('interval_10m').catch((err) => {
      console.error('[cron] 10-minute check failed:', err);
    });
  }, CRON_INTERVAL_MS);

  if (typeof timer.unref === 'function') timer.unref();
  globalThis.__gdCronTimer = timer;
}
