import {
  AutoConfig, CohereAsrFeatureExtractor, CohereAsrForConditionalGeneration,
  CohereAsrProcessor, Tensor, type ProgressCallback,
} from '@huggingface/transformers';
import type { BatchModel } from '../batch/BatchModel';
import { getCohereMaxNewTokens } from './CohereBatchPolicy.ts';

const languages = new Set(['ar', 'de', 'el', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'vi', 'zh']);
const endsInHanOrKana = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]$/u;
const startsInHanOrKana = /^[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u;

/**
 * Loads the Transcribe 2 encoder and decoder for local plain-text dictation.
 */
export async function loadCohereTranscribe2(repo: string, progress?: ProgressCallback): Promise<BatchModel> {
  const config = await AutoConfig.from_pretrained(repo);
  if (config.model_type !== 'cohere_asr_v2' || !('decoder_config' in config)
    || typeof config.decoder_config !== 'object' || config.decoder_config === null) {
    throw new Error(`Invalid Transcribe 2 configuration for ${repo}`);
  }
  // shortcut: Transformers.js 4.3 expects top-level decoder dimensions, use the native v2 pipeline once released.
  const seq2seq = Object.assign(config, config.decoder_config, { model_type: 'cohere_asr' });
  const processor = await CohereAsrProcessor.from_pretrained(repo);
  const extractor = processor.feature_extractor;
  const tokenizer = processor.tokenizer;
  if (!(extractor instanceof CohereAsrFeatureExtractor) || !tokenizer) {
    throw new Error(`Missing Transcribe 2 feature extractor or tokenizer for ${repo}`);
  }
  const model = await CohereAsrForConditionalGeneration.from_pretrained(repo, {
    config: seq2seq,
    dtype: 'q4',
    // The v2 decoder returns fresh cross-attention caches on every token.
    // Running it on WASM avoids retaining discarded WebGPU buffers in Transformers.js 4.3.
    device: { encoder_model: 'webgpu', decoder_model_merged: 'wasm' },
    progress_callback: progress,
  });

  return {
    async transcribe({ samples, language }) {
      const source = language !== null && languages.has(language) ? language : 'unklang';
      const prompt = tokenizer.convert_tokens_to_ids([
        '▁', '<|startofcontext|>', '<|startoftranscript|>', '<|pnc|>', '<|verbatim|>', `<|${source}|>`,
      ]);
      const chunks: string[] = [];
      for (const chunk of extractor.split_audio(samples)) {
        if (chunk.length < 160) continue;
        const { input_features, attention_mask } = await extractor._call(chunk);
        const frames = Number(attention_mask.sum().item());
        const output = await model.generate({
          input_features: input_features.slice(null, [0, frames], null),
          decoder_input_ids: prompt,
          max_new_tokens: getCohereMaxNewTokens(chunk.length),
        });
        if (!(output instanceof Tensor)) throw new Error('Expected Transcribe 2 token sequences');
        const text = tokenizer.batch_decode(output, { skip_special_tokens: true })[0].trim();
        if (text) chunks.push(text);
      }
      if (source === 'unklang' && chunks.length > 1) {
        return chunks.reduce((text, chunk, index) => {
          const separator = endsInHanOrKana.test(chunks[index - 1]) || startsInHanOrKana.test(chunk) ? '' : ' ';
          return text + separator + chunk;
        });
      }
      return CohereAsrProcessor.join_chunks(chunks, source);
    },
    async dispose() { await model.dispose(); },
  };
}
