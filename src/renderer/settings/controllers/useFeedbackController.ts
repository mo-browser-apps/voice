import { useState } from 'react';
import { FeedbackResult, type FeedbackAttachmentProto } from '../../gen/feedback';
import { FeedbackService } from '../services/FeedbackService';
import { getEmailError } from '../../utils/email';

/**
 * Limits that the main process enforces too.
 */
export const MAX_TEXT_LENGTH = 5000;
export const MAX_ATTACHMENTS = 10;
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

const feedbackService = new FeedbackService();

/**
 * Stage of the feedback form. The sent stages replace the form with a confirmation.
 */
export type FeedbackStatus = 'editing' | 'sending' | 'failed' | 'sent' | 'sent-without-files';

interface FeedbackFields {
  readonly text: string;
  readonly category: string;
  readonly email: string;
}

interface FeedbackDraft extends FeedbackFields {
  readonly files: readonly FeedbackAttachmentProto[];
}

const EMPTY_DRAFT: FeedbackDraft = { text: '', category: '', email: '', files: [] };

/**
 * Owns the feedback draft, its attachments, and the sending workflow.
 */
export function useFeedbackController(): {
  readonly draft: FeedbackDraft;
  readonly status: FeedbackStatus;
  readonly attachmentError: string | null;
  readonly emailError: string | null;
  readonly canSend: boolean;
  readonly updateDraft: (changes: Partial<FeedbackFields>) => void;
  readonly attachFiles: () => Promise<void>;
  readonly removeFile: (id: string) => void;
  readonly send: () => Promise<void>;
  readonly startOver: () => void;
} {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [status, setStatus] = useState<FeedbackStatus>('editing');
  const [hasPickFailed, setHasPickFailed] = useState(false);

  const limitError = getLimitError(draft.files);
  const attachmentError = limitError ?? (hasPickFailed ? 'Could not attach the files.' : null);
  const emailError = getEmailError(draft.email);
  const canSend = draft.text.trim() !== '' && limitError === null && emailError === null && status !== 'sending';

  function updateDraft(changes: Partial<FeedbackFields>): void {
    setDraft((current) => ({ ...current, ...changes }));
  }

  async function attachFiles(): Promise<void> {
    setHasPickFailed(false);
    try {
      const picked = await feedbackService.pickAttachments();
      setDraft((current) => ({ ...current, files: [...current.files, ...picked] }));
    } catch {
      setHasPickFailed(true);
    }
  }

  function removeFile(id: string): void {
    setDraft((current) => ({ ...current, files: current.files.filter((file) => file.id !== id) }));
  }

  async function send(): Promise<void> {
    if (!canSend) return;
    setStatus('sending');
    const result = await feedbackService.send({
      text: draft.text.trim(),
      category: draft.category,
      email: draft.email.trim(),
      attachmentIds: draft.files.map((file) => file.id),
    });
    const nextStatus = toStatus(result);
    setStatus(nextStatus);
    if (nextStatus !== 'failed') {
      setDraft(EMPTY_DRAFT);
    }
  }

  function startOver(): void {
    setStatus('editing');
  }

  return { draft, status, attachmentError, emailError, canSend, updateDraft, attachFiles, removeFile, send, startOver };
}

function toStatus(result: FeedbackResult): FeedbackStatus {
  if (result === FeedbackResult.FEEDBACK_RESULT_SENT) return 'sent';
  if (result === FeedbackResult.FEEDBACK_RESULT_SENT_WITHOUT_FILES) return 'sent-without-files';
  return 'failed';
}

function getLimitError(files: readonly FeedbackAttachmentProto[]): string | null {
  const empty = files.filter((file) => file.size === 0);
  if (empty.length === 1) {
    return `“${empty[0].name}” is empty. Remove it to send.`;
  }
  if (empty.length > 1) {
    return `Empty: ${empty.map((file) => file.name).join(', ')}. Remove to send.`;
  }
  const oversized = files.filter((file) => file.size > MAX_ATTACHMENT_BYTES);
  if (oversized.length > 0) {
    const names = oversized.map((file) => file.name).join(', ');
    return `Larger than 20 MB: ${names}. Remove to send.`;
  }
  const extraCount = files.length - MAX_ATTACHMENTS;
  if (extraCount > 0) {
    return `You can attach up to ${String(MAX_ATTACHMENTS)} files. Remove ${String(extraCount)} to send.`;
  }
  return null;
}
