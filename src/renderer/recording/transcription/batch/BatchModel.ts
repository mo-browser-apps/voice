import { pipeline, type ProgressCallback } from '@huggingface/transformers';
import { buildCohereBatchDecodeOptions, COHERE_BATCH_LOAD_OPTIONS, isCohereBatchModel } from '../cohere/CohereBatchPolicy';
import { loadCohereTranscribe2 } from '../cohere/CohereTranscribe2';
import { buildWhisperBatchDecodeOptions, WHISPER_BATCH_LOAD_OPTIONS } from '../whisper/WhisperBatchPolicy';
import type { BatchRunInput } from './BatchWorkerProtocol';

/**
 * A loaded batch recognizer shared by the model downloader and transcription worker.
 */
export interface BatchModel {
  /**
   * Returns the transcript for one completed recording.
   */
  transcribe(input: BatchRunInput): Promise<string>;

  /**
   * Releases the loaded inference sessions.
   */
  dispose(): Promise<void>;
}

/**
 * Loads the same model files and inference configuration for download and dictation.
 */
export async function loadBatchModel(repo: string, progress?: ProgressCallback): Promise<BatchModel> {
  if (repo.endsWith('/cohere-transcribe-2.0-ONNX') || repo.endsWith('/cohere-transcribe-2.0-nano-ONNX')) {
    return loadCohereTranscribe2(repo, progress);
  }

  const cohere = isCohereBatchModel(repo);
  const asr = await pipeline('automatic-speech-recognition', repo, {
    ...(cohere ? COHERE_BATCH_LOAD_OPTIONS : WHISPER_BATCH_LOAD_OPTIONS),
    progress_callback: progress,
  });
  return {
    transcribe: async (input) => {
      const options = cohere ? buildCohereBatchDecodeOptions(input) : buildWhisperBatchDecodeOptions(input);
      const result = await asr(input.samples, options);
      return result.text;
    },
    dispose: () => asr.dispose(),
  };
}
