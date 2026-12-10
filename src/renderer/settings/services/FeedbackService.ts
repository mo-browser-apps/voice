import { ipc } from '../../gen/ipc';
import { FeedbackResult, type FeedbackAttachmentProto, type SendFeedbackRequest } from '../../gen/feedback';

/**
 * IPC adapter for the feedback domain.
 */
export class FeedbackService {
  /**
   * Returns the files the user picked, or an empty list when the picker was canceled.
   */
  async pickAttachments(): Promise<readonly FeedbackAttachmentProto[]> {
    const { files } = await ipc.feedback.PickAttachments({});
    return files;
  }

  /**
   * Sends one feedback message and returns its outcome.
   */
  async send(request: SendFeedbackRequest): Promise<FeedbackResult> {
    try {
      const { result } = await ipc.feedback.Send(request);
      return result;
    } catch {
      return FeedbackResult.FEEDBACK_RESULT_FAILED;
    }
  }
}
