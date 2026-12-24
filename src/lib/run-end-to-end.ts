import {
  loadChargeSheet,
  loadInstructions,
  loadAdvocateProfile,
  loadJudgeProfile,
} from './case-loader.js';
import { runAdvocate } from './run-advocate.js';
import { runJudge } from './run-judge.js';
import { store } from './store.js';
import type { ModelClient } from './types.js';
import models from '../config/models.json';

export interface RunOneOfEachOptions {
  runId?: string;
  modelClient: ModelClient;
}

export interface RunOneOfEachResult {
  runId: string;
  advocateResult: Awaited<ReturnType<typeof runAdvocate>>;
  judgeResult: Awaited<ReturnType<typeof runJudge>>;
}

export async function runOneOfEach(
  options: RunOneOfEachOptions
): Promise<RunOneOfEachResult> {
  const chargeSheet = loadChargeSheet();
  const instructions = loadInstructions();
  const jonProfile = loadAdvocateProfile('jon-snow');
  const judgeAProfile = loadJudgeProfile('judge-a');

  const runId = options.runId ?? crypto.randomUUID();
  store.createRun(runId);

  const advocateResult = await runAdvocate({
    runId,
    chargeSheet,
    instructions,
    profile: jonProfile,
    modelClient: options.modelClient,
    model: models['jon-snow'],
  });

  const advocateArguments =
    advocateResult.kind === 'success'
      ? [
          {
            role: jonProfile.id,
            argument: JSON.stringify(advocateResult.result.output),
          },
        ]
      : [];

  const judgeResult = await runJudge({
    runId,
    chargeSheet,
    instructions,
    profile: judgeAProfile,
    advocateArguments,
    modelClient: options.modelClient,
    model: models['judge-a'],
  });

  if (advocateResult.kind === 'success' && judgeResult.kind === 'success') {
    store.completeRun(runId);
  }

  return { runId, advocateResult, judgeResult };
}
