import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AutoConfig, CohereAsrFeatureExtractor, CohereAsrForConditionalGeneration, CohereAsrProcessor, Tensor,
} from '@huggingface/transformers';
import { loadCohereTranscribe2 } from '../src/renderer/recording/transcription/cohere/CohereTranscribe2.ts';

async function loadFixture(t, texts) {
  const extractor = Object.create(CohereAsrFeatureExtractor.prototype);
  extractor.split_audio = (samples) => texts.map((_, i) => samples.subarray(i * 16000, (i + 1) * 16000));
  extractor._call = async () => ({
    input_features: new Tensor('float32', [0], [1, 1, 1]),
    attention_mask: new Tensor('int64', [1n], [1, 1]),
  });
  let index = 0;
  const tokenizer = {
    convert_tokens_to_ids: () => [1],
    batch_decode: () => [texts[index++]],
  };
  t.mock.method(AutoConfig, 'from_pretrained', async () => ({ model_type: 'cohere_asr_v2', decoder_config: {} }));
  t.mock.method(CohereAsrProcessor, 'from_pretrained', async () => ({ feature_extractor: extractor, tokenizer }));
  const generate = t.mock.fn(async () => new Tensor('int64', [1n], [1, 1]));
  t.mock.method(CohereAsrForConditionalGeneration, 'from_pretrained', async () => ({ generate }));
  return { model: await loadCohereTranscribe2('fixture'), generate };
}

test('auto-detected dictation preserves Japanese and English chunk boundaries', async (t) => {
  const { model } = await loadFixture(t, ['これは日本語の文章です。', '続きです。', 'open', 'source']);
  const text = await model.transcribe({ samples: new Float32Array(64000), language: null });
  assert.equal(text, 'これは日本語の文章です。続きです。open source');
});

test('the decoder token limit follows the duration of each chunk', async (t) => {
  const { model, generate } = await loadFixture(t, ['first', 'second']);
  await model.transcribe({ samples: new Float32Array(20000), language: 'en' });
  assert.deepEqual(generate.mock.calls.map((call) => call.arguments[0].max_new_tokens), [10, 3]);
});
