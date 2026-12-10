import { ipc } from '@mobrowser/api';
import { FeedbackServiceDescriptor, type FeedbackService as FeedbackServiceInterface } from '../gen/ipc_service';
import { FeedbackResult, type SendFeedbackRequest } from '../gen/feedback';
import { FeedbackAttachments, MAX_ATTACHMENTS } from './FeedbackAttachments';
import { FeedbackClient, toFeedbackCategory, type FeedbackOutcome } from './FeedbackClient';

const MAX_TEXT_LENGTH = 5000;

const RESULT_BY_OUTCOME: Record<FeedbackOutcome, FeedbackResult> = {
  'sent': FeedbackResult.FEEDBACK_RESULT_SENT,
  'sent-without-files': FeedbackResult.FEEDBACK_RESULT_SENT_WITHOUT_FILES,
  'failed': FeedbackResult.FEEDBACK_RESULT_FAILED,
};

/**
 * Registers the feedback IPC service in the main process.
 */
export function registerFeedbackIpc(): void {
  ipc.registerService(
    FeedbackServiceDescriptor,
    new FeedbackService(new FeedbackClient(), new FeedbackAttachments()),
  );
}

/**
 * Exposes picking files and sending feedback to the renderer.
 */
class FeedbackService implements FeedbackServiceInterface {
  constructor(
    private readonly client: FeedbackClient,
    private readonly attachments: FeedbackAttachments,
  ) {}

  /**
   * Returns the files the user picked to attach.
   */
  async PickAttachments() {
    return { files: await this.attachments.pick() };
  }

  /**
   * Sends the message and reports when some of its files were left out.
   */
  async Send(request: SendFeedbackRequest) {
    const text = request.text.trim();
    if (text === '' || text.length > MAX_TEXT_LENGTH) {
      return { result: FeedbackResult.FEEDBACK_RESULT_FAILED };
    }

    const requestedFiles = await Promise.all(
      request.attachmentIds.slice(0, MAX_ATTACHMENTS).map((id) => this.attachments.read(id)),
    );
    const files = requestedFiles.filter((file) => file !== null);
    const email = request.email.trim();

    const outcome = await this.client.send({
      text,
      category: toFeedbackCategory(request.category),
      email: email === '' ? undefined : email,
      files,
    });
    if (outcome !== 'failed') {
      this.attachments.forget(request.attachmentIds);
    }

    const hasMissingFiles = files.length < request.attachmentIds.length;
    return {
      result: RESULT_BY_OUTCOME[outcome === 'sent' && hasMissingFiles ? 'sent-without-files' : outcome],
    };
  }
}
