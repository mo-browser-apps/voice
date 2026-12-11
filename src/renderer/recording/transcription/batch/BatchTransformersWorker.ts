import { env } from '@huggingface/transformers';
import { OPFSModelCache } from '../../../models/OPFSModelCache';
import { loadBatchModel, type BatchModel } from './BatchModel';
import { createBatchWorkerRuntime } from './BatchWorkerRuntime';

env.useBrowserCache = false;
env.useCustomCache = true;
env.customCache = new OPFSModelCache();

createBatchWorkerRuntime<BatchModel>({
  workerName: 'BatchTransformersWorker',
  loadPipeline: loadBatchModel,
  runInference: (model, input) => model.transcribe(input),
});
