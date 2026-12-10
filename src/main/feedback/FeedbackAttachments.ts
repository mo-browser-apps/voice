import { randomUUID } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { app } from '@mobrowser/api';
import type { FeedbackAttachmentProto } from '../gen/feedback';
import type { FeedbackFile } from './FeedbackClient';

export const MAX_ATTACHMENTS = 10;
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

const DEFAULT_MIME_TYPE = 'application/octet-stream';

/**
 * MIME types of the files people usually attach, by extension.
 */
const MIME_TYPES: Readonly<Partial<Record<string, string>>> = {
  '.csv': 'text/csv',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.log': 'text/plain',
  '.m4a': 'audio/mp4',
  '.md': 'text/markdown',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.wav': 'audio/wav',
  '.webp': 'image/webp',
  '.zip': 'application/zip',
};

/**
 * Remembers the files picked for feedback, so that the renderer handles them by id and never
 * learns their paths.
 */
export class FeedbackAttachments {
  private readonly pathsById = new Map<string, string>();

  /**
   * Lets the user pick files and returns the readable ones.
   */
  async pick(): Promise<FeedbackAttachmentProto[]> {
    const result = await app.showOpenDialog({
      title: 'Attach Files',
      buttonLabelOpen: 'Attach',
      selectionPolicy: 'files',
      features: { allowMultiple: true },
    });
    if (result.canceled) return [];

    const files = await Promise.all(result.paths.map((filePath) => this.remember(filePath)));
    return files.filter((file) => file !== null);
  }

  /**
   * Reads a picked file, or returns null when it is gone or has grown over the size limit.
   */
  async read(id: string): Promise<FeedbackFile | null> {
    const filePath = this.pathsById.get(id);
    if (filePath === undefined) return null;
    try {
      const info = await stat(filePath);
      if (!info.isFile() || info.size > MAX_ATTACHMENT_BYTES) return null;
      return {
        name: path.basename(filePath),
        type: MIME_TYPES[path.extname(filePath).toLowerCase()] ?? DEFAULT_MIME_TYPE,
        data: new Uint8Array(await readFile(filePath)),
      };
    } catch {
      return null;
    }
  }

  /**
   * Forgets files that no longer need to be sent.
   */
  forget(ids: readonly string[]): void {
    ids.forEach((id) => this.pathsById.delete(id));
  }

  /**
   * Assigns an id to a file, or returns null when the file cannot be attached.
   */
  private async remember(filePath: string): Promise<FeedbackAttachmentProto | null> {
    try {
      const info = await stat(filePath);
      if (!info.isFile()) return null;
      const id = randomUUID();
      this.pathsById.set(id, filePath);
      return { id, name: path.basename(filePath), size: info.size };
    } catch {
      return null;
    }
  }
}
