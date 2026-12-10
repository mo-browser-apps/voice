import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { app, session, systemSettings } from '@mobrowser/api';

const FEEDBACK_URL = 'https://ingest.appdrover.com/v1';

/**
 * Identifies the app to Drover. It is public and not a secret.
 */
const FEEDBACK_KEY = '2ed3ac5173689f0fbc45d2c0a98f718d';

const OS_VERSION_TIMEOUT_MS = 2000;

const CATEGORIES = ['bug', 'feature', 'question', 'other'] as const;

export type FeedbackCategory = (typeof CATEGORIES)[number];

/**
 * Outcome of one message. Files are reported separately because the message arrives first.
 */
export type FeedbackOutcome = 'sent' | 'sent-without-files' | 'failed';

/**
 * A file that accompanies a feedback message.
 */
export interface FeedbackFile {
  readonly name: string;
  readonly type: string;
  readonly data: Uint8Array<ArrayBuffer>;
}

/**
 * A feedback message as entered by the user.
 */
export interface FeedbackMessage {
  readonly text: string;
  readonly category: FeedbackCategory | undefined;
  readonly email: string | undefined;
  readonly files: readonly FeedbackFile[];
}

interface UploadTarget {
  readonly uploadUrl: string;
  readonly headers: Record<string, string>;
}

/**
 * Narrows free text to a supported feedback category.
 */
export function toFeedbackCategory(value: string): FeedbackCategory | undefined {
  return CATEGORIES.find((category) => category === value);
}

/**
 * Delivers feedback messages to the developers through Drover. Besides the message, only the
 * app version, system version, architecture, language, and browser engine version are sent:
 * never transcripts, recordings, file paths, or user and host names.
 */
export class FeedbackClient {
  private systemVersion: Promise<string | undefined> | null = null;

  /**
   * Sends the message and uploads each of its files once.
   */
  async send(message: FeedbackMessage): Promise<FeedbackOutcome> {
    let response: Response;
    try {
      response = await fetch(FEEDBACK_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(await this.createPayload(message)),
      });
    } catch {
      return 'failed';
    }
    if (response.status !== 202) return 'failed';
    if (message.files.length === 0) return 'sent';

    try {
      const body = await response.json() as { attachments?: UploadTarget[] | 'rejected' };
      if (!Array.isArray(body.attachments)) return 'sent-without-files';
      const isUploaded = await this.uploadFiles(message.files, body.attachments);
      return isUploaded ? 'sent' : 'sent-without-files';
    } catch {
      return 'sent-without-files';
    }
  }

  /**
   * Builds the request body accepted by the ingest endpoint.
   */
  private async createPayload(message: FeedbackMessage): Promise<object> {
    return {
      type: 'feedback',
      key: FEEDBACK_KEY,
      version: app.version,
      system: {
        os: 'macos',
        arch: process.arch,
        version: await this.getSystemVersion(),
        locale: systemSettings.languageCode === '' ? undefined : systemSettings.languageCode,
      },
      runtime: { chromium: /Chrome\/([\d.]+)/.exec(session.userAgent)?.[1] },
      text: message.text,
      category: message.category,
      email: message.email,
      attachments: message.files.length === 0
        ? undefined
        : message.files.map(({ name, type, data }) => ({ name, type, size: data.byteLength })),
    };
  }

  /**
   * Uploads every file to its target and reports whether all of them arrived.
   */
  private async uploadFiles(
    files: readonly FeedbackFile[],
    targets: readonly (UploadTarget | undefined)[],
  ): Promise<boolean> {
    const results = await Promise.all(files.map(async (file, index) => {
      const target = targets[index];
      if (target === undefined) return false;
      try {
        const upload = await fetch(target.uploadUrl, {
          method: 'PUT',
          headers: target.headers,
          body: file.data,
        });
        return upload.ok;
      } catch {
        return false;
      }
    }));
    return results.every(Boolean);
  }

  /**
   * Returns the macOS version, such as 15.5. Node reports the Darwin kernel version instead.
   */
  private getSystemVersion(): Promise<string | undefined> {
    this.systemVersion ??= promisify(execFile)(
      '/usr/bin/sw_vers',
      ['-productVersion'],
      { timeout: OS_VERSION_TIMEOUT_MS },
    ).then(({ stdout }) => stdout.trim(), () => undefined);
    return this.systemVersion;
  }
}
