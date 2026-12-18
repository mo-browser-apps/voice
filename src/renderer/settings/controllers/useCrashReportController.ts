import { useEffect, useState } from 'react';
import type { PendingCrashResponse } from '../../gen/crash_report';
import { CrashReportService } from '../services/CrashReportService';
import { getEmailError } from '../../utils/email';

export const MAX_COMMENT_LENGTH = 1000;

const crashReportService = new CrashReportService();

/**
 * Stage of the crash report dialog. The last three replace the form with a closing message.
 */
export type CrashReportStatus = 'editing' | 'sending' | 'failed' | 'sent' | 'sent-without-files' | 'refused';

interface CrashReportAnswer {
  readonly comment: string;
  readonly email: string;
  readonly includeLog: boolean;
  readonly includeDump: boolean;
}

const EMPTY_ANSWER: CrashReportAnswer = { comment: '', email: '', includeLog: false, includeDump: false };

/**
 * Owns the crash of an earlier launch, what the user adds to its report, and sending it.
 */
export function useCrashReportController(): {
  readonly crash: PendingCrashResponse | null;
  readonly isOpen: boolean;
  readonly answer: CrashReportAnswer;
  readonly status: CrashReportStatus;
  readonly emailError: string | null;
  readonly canSend: boolean;
  readonly updateAnswer: (changes: Partial<CrashReportAnswer>) => void;
  readonly send: () => Promise<void>;
  readonly decline: () => Promise<void>;
  readonly close: () => void;
} {
  const [crash, setCrash] = useState<PendingCrashResponse | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [answer, setAnswer] = useState(EMPTY_ANSWER);
  const [status, setStatus] = useState<CrashReportStatus>('editing');

  const emailError = getEmailError(answer.email);
  const canSend = emailError === null && status !== 'sending';

  useEffect(() => {
    void crashReportService.getPending().then((pending) => {
      setCrash(pending);
      setIsOpen(pending !== null);
    }, () => undefined);
  }, []);

  function updateAnswer(changes: Partial<CrashReportAnswer>): void {
    setAnswer((current) => ({ ...current, ...changes }));
  }

  async function send(): Promise<void> {
    if (!canSend) return;
    setStatus('sending');
    const result = await crashReportService.send({
      comment: answer.comment.trim(),
      email: answer.email.trim(),
      includeLog: answer.includeLog,
      includeDump: answer.includeDump,
    });
    setStatus(toStatus(result));
  }

  async function decline(): Promise<void> {
    setIsOpen(false);
    await crashReportService.decline();
  }

  function close(): void {
    setIsOpen(false);
  }

  return { crash, isOpen, answer, status, emailError, canSend, updateAnswer, send, decline, close };
}

function toStatus(result: string): CrashReportStatus {
  if (result === 'sent' || result === 'sent-without-files' || result === 'refused') return result;
  return 'failed';
}
