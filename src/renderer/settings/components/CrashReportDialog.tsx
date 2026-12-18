import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  MAX_COMMENT_LENGTH,
  useCrashReportController,
  type CrashReportStatus,
} from '../controllers/useCrashReportController';
import '../pages/FeedbackPage.css';
import './CrashReportDialog.css';

const CLOSING_TITLES: Partial<Record<CrashReportStatus, string>> = {
  'sent': 'Thanks for the report!',
  'sent-without-files': 'Thanks for the report!',
  'refused': 'The report couldn\u2019t be sent.',
};

/**
 * Asks whether to send the report of a crash in an earlier launch, styled as the feedback form.
 */
export function CrashReportDialog(): React.JSX.Element | null {
  const { crash, isOpen, answer, status, emailError, canSend, updateAnswer, send, decline, close } =
    useCrashReportController();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isEmailTouched, setIsEmailTouched] = useState(false);
  const [isShowingDetails, setIsShowingDetails] = useState(false);
  const isSending = status === 'sending';
  const closingTitle = CLOSING_TITLES[status];
  const shownEmailError = isEmailTouched ? emailError : null;

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  if (crash === null) return null;

  return (
    <dialog
      ref={dialogRef}
      className="crash-dialog no-drag"
      aria-labelledby="crash-dialog-heading"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSending) close();
      }}
    >
      <div className="feedback-page">
        <div className="crash-dialog__header">
          <div className="feedback-page__header" role={closingTitle === undefined ? undefined : 'status'}>
            <h1 id="crash-dialog-heading" className="feedback-page__heading">
              {closingTitle ?? 'M\u014dVoice ran into a problem last time. Send a report?'}
            </h1>
            {status === 'sent-without-files' && (
              <p className="feedback-page__description">Report sent. Files couldn&rsquo;t be attached.</p>
            )}
          </div>
          <button
            type="button"
            className="crash-dialog__close"
            aria-label="Close"
            disabled={isSending}
            onClick={close}
          >
            <X className="feedback-form__icon" aria-hidden="true" />
          </button>
        </div>

        {closingTitle === undefined ? (
          <form
            className="feedback-form"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <div className="feedback-form__field">
              <label htmlFor="crash-comment" className="feedback-form__label">What were you doing? (optional)</label>
              <textarea
                id="crash-comment"
                className="feedback-form__input feedback-form__input--multiline"
                rows={4}
                maxLength={MAX_COMMENT_LENGTH}
                disabled={isSending}
                value={answer.comment}
                onChange={(event) => { updateAnswer({ comment: event.target.value }); }}
              />
            </div>

            <div className="feedback-form__field">
              <label htmlFor="crash-email" className="feedback-form__label">Email (optional)</label>
              <input
                id="crash-email"
                type="email"
                className="feedback-form__input"
                spellCheck={false}
                disabled={isSending}
                placeholder="you@example.com"
                aria-describedby="crash-email-hint"
                aria-invalid={shownEmailError !== null}
                value={answer.email}
                onBlur={() => { setIsEmailTouched(true); }}
                onChange={(event) => { updateAnswer({ email: event.target.value }); }}
              />
              <p id="crash-email-hint" className="feedback-form__hint">Only used to reply to you.</p>
              {shownEmailError !== null && (
                <p className="feedback-form__error" role="alert">{shownEmailError}</p>
              )}
            </div>

            {crash.hasLog && (
              <label className="crash-dialog__option">
                <input
                  type="checkbox"
                  checked={answer.includeLog}
                  disabled={isSending}
                  onChange={(event) => { updateAnswer({ includeLog: event.target.checked }); }}
                />
                <span>
                  <span className="feedback-form__label">Include log</span>
                  <span className="feedback-form__hint crash-dialog__note">May contain personal data</span>
                </span>
              </label>
            )}
            {crash.hasDump && (
              <label className="crash-dialog__option">
                <input
                  type="checkbox"
                  checked={answer.includeDump}
                  disabled={isSending}
                  onChange={(event) => { updateAnswer({ includeDump: event.target.checked }); }}
                />
                <span>
                  <span className="feedback-form__label">Include crash dump</span>
                  <span className="feedback-form__hint crash-dialog__note">
                    A copy of part of the app&rsquo;s memory. May contain personal data
                  </span>
                </span>
              </label>
            )}

            <div className="feedback-form__field">
              <div>
                <button
                  type="button"
                  className="feedback-page__btn"
                  data-btn="secondary"
                  aria-expanded={isShowingDetails}
                  aria-controls="crash-details"
                  onClick={() => { setIsShowingDetails((current) => !current); }}
                >
                  {isShowingDetails ? 'Hide details' : 'Show details'}
                </button>
              </div>
              {isShowingDetails && (
                <div id="crash-details" className="feedback-form__field">
                  <p className="feedback-form__hint">May contain file names or other personal data</p>
                  <pre className="crash-dialog__details">{crash.reportJson}</pre>
                </div>
              )}
            </div>

            {status === 'failed' && (
              <p className="feedback-form__error" role="alert">
                The report couldn&rsquo;t be sent. Check your connection and try again.
              </p>
            )}

            <div className="crash-dialog__actions">
              <button
                type="button"
                className="feedback-page__btn"
                data-btn="secondary"
                disabled={isSending}
                onClick={() => { void decline(); }}
              >
                Don&rsquo;t Send
              </button>
              <button type="submit" className="feedback-page__btn" data-btn="primary" disabled={!canSend}>
                {getSubmitLabel(status)}
              </button>
            </div>
          </form>
        ) : (
          <div className="crash-dialog__actions">
            <button type="button" className="feedback-page__btn" data-btn="primary" onClick={close}>
              Done
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

function getSubmitLabel(status: CrashReportStatus): string {
  if (status === 'sending') return 'Sending...';
  return status === 'failed' ? 'Try Again' : 'Send';
}
