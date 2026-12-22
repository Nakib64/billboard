export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startBillboardCronScheduler } = await import('./lib/cron');
    startBillboardCronScheduler();
  }
}
