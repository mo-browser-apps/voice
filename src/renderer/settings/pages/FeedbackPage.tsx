import { useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import {
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
  MAX_TEXT_LENGTH,
  useFeedbackController,
  type FeedbackStatus,
} from '../controllers/useFeedbackController';
import './FeedbackPage.css';

const CATEGORIES = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'question', label: 'Question' },
  { value: 'other', label: 'Other' },
] as const;

/**
 * Feedback settings page -- a form that sends a message with optional files to the developers.
 */
export function FeedbackPage(): React.JSX.Element {
  const {
    draft,
    status,
    attachmentError,
    emailError,
    canSend,
    updateDraft,
    attachFiles,
    removeFile,
    send,
    startOver,
  } = useFeedbackController();
  const isSending = status === 'sending';
  const [isEmailTouched, setIsEmailTouched] = useState(false);
  const shownEmailError = isEmailTouched ? emailError : null;

  if (status === 'sent' || status === 'sent-without-files') {
    return (
      <div className="feedback-page">
        <div className="feedback-page__header" role="status">
          <h1 className="feedback-page__heading">Thanks for your feedback!</h1>
          <p className="feedback-page__description">
            {status === 'sent' ? 'Your message was sent.' : 'Feedback sent. Files couldn’t be attached.'}
          </p>
        </div>
        <div>
          <button type="button" className="feedback-page__btn" data-btn="secondary" onClick={startOver}>
            Send More Feedback
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="feedback-page">
      <div className="feedback-page__header">
        <h1 className="feedback-page__heading">Feedback</h1>
        <p className="feedback-page__description">
          Report a problem, ask a question, or tell us what you would like to see.
        </p>
      </div>

      <form
        className="feedback-form"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <div className="feedback-form__categories" role="group" aria-label="Category">
          {CATEGORIES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className="feedback-form__category"
              aria-pressed={draft.category === value}
              disabled={isSending}
              onClick={() => { updateDraft({ category: draft.category === value ? '' : value }); }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="feedback-form__field">
          <label htmlFor="feedback-text" className="feedback-form__label">Message</label>
          <textarea
            id="feedback-text"
            className="feedback-form__input feedback-form__input--multiline"
            rows={7}
            maxLength={MAX_TEXT_LENGTH}
            required
            disabled={isSending}
            placeholder="What happened, or what would you like to change?"
            value={draft.text}
            onChange={(event) => { updateDraft({ text: event.target.value }); }}
          />
        </div>

        <div className="feedback-form__field">
          <label htmlFor="feedback-email" className="feedback-form__label">Email (optional)</label>
          <input
            id="feedback-email"
            type="email"
            className="feedback-form__input"
            spellCheck={false}
            disabled={isSending}
            placeholder="you@example.com"
            aria-describedby="feedback-email-hint"
            aria-invalid={shownEmailError !== null}
            value={draft.email}
            onBlur={() => { setIsEmailTouched(true); }}
            onChange={(event) => { updateDraft({ email: event.target.value }); }}
          />
          <p id="feedback-email-hint" className="feedback-form__hint">Only used to reply to you.</p>
          {shownEmailError !== null && (
            <p className="feedback-form__error" role="alert">{shownEmailError}</p>
          )}
        </div>

        {draft.files.length > 0 && (
          <ul className="feedback-form__files" aria-label="Attached files">
            {draft.files.map((file) => (
              <li key={file.id} className="feedback-form__file">
                <span className="feedback-form__file-name">{file.name}</span>
                <span
                  className="feedback-form__file-size"
                  data-oversized={file.size > MAX_ATTACHMENT_BYTES ? 'true' : undefined}
                >
                  {formatFileSize(file.size)}
                </span>
                <button
                  type="button"
                  className="feedback-form__file-remove"
                  aria-label={`Remove ${file.name}`}
                  disabled={isSending}
                  onClick={() => { removeFile(file.id); }}
                >
                  <X className="feedback-form__icon" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="feedback-form__attach">
          <button
            type="button"
            className="feedback-page__btn"
            data-btn="secondary"
            disabled={isSending}
            onClick={() => { void attachFiles(); }}
          >
            <Paperclip className="feedback-form__icon" aria-hidden="true" />
            Attach Files...
          </button>
          <span className="feedback-form__hint">
            Screenshots or logs, up to {MAX_ATTACHMENTS} files of 20 MB each.
          </span>
        </div>

        {attachmentError !== null && (
          <p className="feedback-form__error" role="alert">{attachmentError}</p>
        )}
        {status === 'failed' && (
          <p className="feedback-form__error" role="alert">
            Could not send your feedback. Check your connection and try again.
          </p>
        )}

        <div>
          <button type="submit" className="feedback-page__btn" data-btn="primary" disabled={!canSend}>
            {getSubmitLabel(status)}
          </button>
        </div>
      </form>
    </div>
  );
}

function getSubmitLabel(status: FeedbackStatus): string {
  if (status === 'sending') return 'Sending...';
  return status === 'failed' ? 'Try Again' : 'Send';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
