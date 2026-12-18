import { ipc, type Browser, type RequestContext } from '@mobrowser/api';
import { CrashReportServiceDescriptor, type CrashReportService as CrashReportServiceInterface } from '../gen/ipc_service';
import type { SendCrashRequest } from '../gen/crash_report';
import { declineCrash, pendingCrash, sendCrash } from './CrashReports';

const MAX_COMMENT_LENGTH = 1000;

/**
 * Registers the crash report IPC service in the main process.
 */
export function registerCrashReportIpc(isAskingPage: (browser: Browser) => boolean): void {
  ipc.registerService(CrashReportServiceDescriptor, new CrashReportService(isAskingPage));
}

/**
 * Lets the page that asks about crashes read the pending crash and answer it. Other pages get
 * no crash and cannot answer one.
 */
class CrashReportService implements CrashReportServiceInterface {
  constructor(private readonly isAskingPage: (browser: Browser) => boolean) {}

  /**
   * Returns the crash of an earlier launch, exactly as it will be sent.
   */
  Pending(_request: unknown, ctx: RequestContext) {
    const crash = this.isAskingPage(ctx.browser) ? pendingCrash() : undefined;
    return Promise.resolve(crash === undefined
      ? { found: false, reportJson: '', hasLog: false, hasDump: false }
      : {
        found: true,
        reportJson: JSON.stringify(crash.report, null, 2),
        hasLog: crash.hasLog,
        hasDump: crash.hasDump,
      });
  }

  /**
   * Sends the pending crash with what the user added and returns the outcome.
   */
  async Send(request: SendCrashRequest, ctx: RequestContext) {
    if (!this.isAskingPage(ctx.browser)) return { result: 'refused' };
    const comment = request.comment.trim().slice(0, MAX_COMMENT_LENGTH);
    const email = request.email.trim();
    const result = await sendCrash({
      comment: comment === '' ? undefined : comment,
      email: email === '' ? undefined : email,
      includeLog: request.includeLog,
      includeDump: request.includeDump,
    });
    return { result };
  }

  /**
   * Deletes the pending crash, as the user chose not to send it.
   */
  Decline(_request: unknown, ctx: RequestContext) {
    if (this.isAskingPage(ctx.browser)) declineCrash();
    return Promise.resolve({});
  }
}
