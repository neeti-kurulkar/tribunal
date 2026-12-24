import type {
  ChargeSheet,
  JudgeOutput,
  JudgeProfile,
  CallLogEntry,
  ModelClient,
  RoleResult,
} from './types.js';
import { validateJudgeOutput } from './validators/judge-validator.js';
import { buildJudgePrompt } from './prompts.js';
import { store } from './store.js';

export type JudgeRunResult =
  | { kind: 'success'; result: RoleResult }
  | { kind: 'failed'; errors: string[]; attempts: number };

const MAX_ATTEMPTS = 2;

export async function runJudge({
  runId,
  chargeSheet,
  instructions,
  profile,
  advocateArguments,
  modelClient,
  model,
}: {
  runId: string;
  chargeSheet: ChargeSheet;
  instructions: unknown;
  profile: JudgeProfile;
  advocateArguments: Array<{ role: string; argument: string }>;
  modelClient: ModelClient;
  model: string;
}): Promise<JudgeRunResult> {
  const prompt = buildJudgePrompt(
    chargeSheet,
    instructions,
    profile,
    advocateArguments
  );
  let lastErrors: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const start = Date.now();
    let output = '';
    let outcome: 'success' | 'failure' = 'failure';
    let tokensIn = 0;
    let tokensOut = 0;
    let cost = 0;

    try {
      const result = await modelClient.call({
        role: profile.id,
        model,
        prompt,
      });
      output = result.output;
      tokensIn = result.tokensIn;
      tokensOut = result.tokensOut;
      cost = result.cost;

      const validation = validateJudgeOutput(output, chargeSheet);
      if (validation.valid) {
        const roleResult: RoleResult = {
          output: validation.data as JudgeOutput,
          attempts: attempt,
        };
        store.setResult(runId, profile.id, roleResult);
        store.addCallLogEntry(runId, {
          role: profile.id,
          model,
          tokensIn,
          tokensOut,
          cost,
          timeMs: Date.now() - start,
          outcome: 'success',
          attempt,
          timestamp: new Date().toISOString(),
        });
        return { kind: 'success', result: roleResult };
      }

      lastErrors = validation.errors;
      outcome = 'failure';
    } catch {
      outcome = 'failure';
    }

    store.addCallLogEntry(runId, {
      role: profile.id,
      model,
      tokensIn,
      tokensOut,
      cost,
      timeMs: Date.now() - start,
      outcome,
      attempt,
      timestamp: new Date().toISOString(),
    });
  }

  store.markFailed(runId, profile.id);
  return { kind: 'failed', errors: lastErrors, attempts: MAX_ATTEMPTS };
}
