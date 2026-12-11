import type { BatchRunInput } from '../batch/BatchWorkerProtocol';

/**
 * Reports whether the model id belongs to the Cohere batch family.
 */
export function isCohereBatchModel(modelId: string): boolean {
  return modelId.includes('cohere-transcribe');
}

/**
 * Cohere-specific pipeline load options.
 */
export const COHERE_BATCH_LOAD_OPTIONS = {
  dtype: 'q4',
  device: 'webgpu',
} as const;

/**
 * Returns the decoding token limit for a 16 kHz audio buffer.
 */
export function getCohereMaxNewTokens(sampleCount: number): number {
  const durationSeconds = sampleCount / 16000;
  return Math.ceil(durationSeconds * 10);
}

/**
 * Builds full decode options for one Cohere request.
 */
export function buildCohereBatchDecodeOptions(input: BatchRunInput): Record<string, unknown> {
  const options: Record<string, unknown> = { max_new_tokens: getCohereMaxNewTokens(input.samples.length) };
  if (input.language !== null) {
    options.language = input.language;
  }
  return options;
}
