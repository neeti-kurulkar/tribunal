import type {
  ChargeSheet,
  AdvocateOutput,
  AdvocateProfile,
  CallLogEntry,
  ModelClient,
  RoleResult,
} from './types.js';
import { validateAdvocateOutput } from './validators/advocate-validator.js';
import { buildAdvocatePrompt } from './prompts.js';
import { store } from './store.js';

export type AdvocateRunResult =
  | { kind: 'success'; result: RoleResult }
  | { kind: 'failed'; errors: string[]; attempts: number };

const MAX_ATTEMPTS = 2;

export async function runAdvocate({
  runId,
  chargeSheet,
  instructions,
  profile,
  modelClient,
  model,
}: {
  runId: string;
  chargeSheet: ChargeSheet;
  instructions: unknown;
  profile: AdvocateProfile;
  modelClient: ModelClient;
  model: string;
}): Promise<AdvocateRunResult> {
  const prompt = buildAdvocatePrompt(chargeSheet, instructions, profile);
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

      const validation = validateAdvocateOutput(output, chargeSheet);
      if (validation.valid) {
        const roleResult: RoleResult = {
          output: validation.data as AdvocateOutput,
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
