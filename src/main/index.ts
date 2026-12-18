import { startCrashReports } from './crash/CrashReports';
import { Application } from './Application';

startCrashReports();

void new Application().initialize().catch((err: unknown) => {
  console.error('[Application] Failed to initialize:', err);
});
