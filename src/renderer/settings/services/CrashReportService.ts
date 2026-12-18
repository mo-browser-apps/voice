import { ipc } from '../../gen/ipc';
import type { PendingCrashResponse, SendCrashRequest } from '../../gen/crash_report';

/**
 * IPC adapter for the crash report domain.
 */
export class CrashReportService {
  /**
   * Returns the crash of an earlier launch, or null when there is none to ask about.
   */
  async getPending(): Promise<PendingCrashResponse | null> {
    const pending = await ipc.crashReport.Pending({});
    return pending.found ? pending : null;
  }

  /**
   * Sends the pending crash and returns sent, sent-without-files, refused or failed.
   */
  async send(request: SendCrashRequest): Promise<string> {
    try {
      const { result } = await ipc.crashReport.Send(request);
      return result;
    } catch {
      return 'failed';
    }
  }

  /**
   * Deletes the pending crash without sending it.
   */
  async decline(): Promise<void> {
    await ipc.crashReport.Decline({});
  }
}
