import type { AdvocateOutput, CallLogEntry, ChargeSheet, ModelClient, RoleOutcome, RoleRequest } from './types';
import { ADVOCATE_IDS, loadAdvocateProfile, loadJudgeProfile, roleKind, roleName } from './case-loader';
import { buildAdvocatePrompt, buildJudgePrompt } from './prompts';
import { validateAdvocateOutput } from './validators/advocate-validator';
import { validateJudgeOutput } from './validators/judge-validator';
import { checkChargeSheet } from './charge-sheet-check';
import { isVersion, modelFor } from './models';

/** One retry: at most two attempts per role (S7). */
export const MAX_ATTEMPTS = 2;

export class BadRoleRequest extends Error {
  constructor(
    message: string,
    readonly details: string[] = []
  ) {
    super(message);
  }
}

/**
 * Checks a role request from the browser and runs that one role.
 * Throws BadRoleRequest, before any model call, if the request is invalid:
 * an unknown role or version, a bad charge sheet, or a judge request without
 * four valid advocate arguments (S8).
 */
export async function handleRoleRequest(request: unknown, client: ModelClient): Promise<RoleOutcome> {
  const req = (request ?? {}) as Partial<RoleRequest>;
  const kind = typeof req.roleId === 'string' ? roleKind(req.roleId) : undefined;
  if (!kind) throw new BadRoleRequest('Unknown role.');
  if (!isVersion(req.version)) throw new BadRoleRequest('Version must be 1 or 2.');

  const sheet = checkChargeSheet(req.chargeSheet);
  if (!sheet.ok) {
    throw new BadRoleRequest(
      'The charge sheet is not valid.',
      sheet.problems.map((p) => p.message)
    );
  }

  let advocateArguments: Record<string, AdvocateOutput> | undefined;
  if (kind === 'judge') {
    advocateArguments = checkAdvocateArguments(req.advocateArguments, sheet.chargeSheet);
  }

  return runRole({
    roleId: req.roleId as string,
    model: modelFor(req.version, req.roleId as string),
    chargeSheet: sheet.chargeSheet,
    advocateArguments,
    client,
  });
}

/** A judge only runs with all four advocates' arguments, each valid again on the server. */
function checkAdvocateArguments(input: unknown, chargeSheet: ChargeSheet): Record<string, AdvocateOutput> {
  if (!input || typeof input !== 'object') {
    throw new BadRoleRequest('A judge needs all four advocates’ arguments.');
  }
  const given = input as Record<string, unknown>;
  const extra = Object.keys(given).filter((id) => !(ADVOCATE_IDS as readonly string[]).includes(id));
  if (extra.length > 0) throw new BadRoleRequest(`Not an advocate: ${extra.join(', ')}.`);

  const checked: Record<string, AdvocateOutput> = {};
  for (const id of ADVOCATE_IDS) {
    if (!(id in given)) throw new BadRoleRequest('A judge needs all four advocates’ arguments.', [`Missing: ${id}`]);
    const result = validateAdvocateOutput(given[id], chargeSheet);
    if (!result.valid || !result.data) {
      throw new BadRoleRequest(`The argument from ${roleName(id)} is not valid.`, result.errors);
    }
    checked[id] = result.data;
  }
  return checked;
}

/** Runs one role: builds its prompt, calls the model up to twice, and validates each reply. */
export async function runRole(input: {
  roleId: string;
  model: string;
  chargeSheet: ChargeSheet;
  advocateArguments?: Record<string, AdvocateOutput>;
  client: ModelClient;
}): Promise<RoleOutcome> {
  const { roleId, model, chargeSheet, client } = input;
  const kind = roleKind(roleId);
  if (!kind) throw new BadRoleRequest('Unknown role.');

  let prompt: string;
  if (kind === 'advocate') {
    prompt = buildAdvocatePrompt(chargeSheet, loadAdvocateProfile(roleId));
  } else {
    if (!input.advocateArguments) throw new BadRoleRequest('A judge needs all four advocates’ arguments.');
    const names = Object.fromEntries(ADVOCATE_IDS.map((id) => [id, roleName(id)]));
    prompt = buildJudgePrompt(chargeSheet, loadJudgeProfile(roleId), input.advocateArguments, names);
  }

  const calls: CallLogEntry[] = [];
  let errors: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const start = Date.now();
    const entry: CallLogEntry = {
      role: roleId,
      model,
      tokensIn: 0,
      tokensOut: 0,
      cost: 0,
      timeMs: 0,
      outcome: 'failure',
      attempt,
      timestamp: new Date().toISOString(),
    };
    try {
      // The retry tells the model why its first reply was rejected. It only ever sees its own reply's faults.
      const sent = attempt === 1 || errors.length === 0 ? prompt : retryPrompt(prompt, errors);
      const reply = await client.call({ role: roleId, model, prompt: sent });
      entry.tokensIn = reply.tokensIn;
      entry.tokensOut = reply.tokensOut;
      entry.cost = reply.cost;
      const check =
        kind === 'advocate'
          ? validateAdvocateOutput(reply.output, chargeSheet)
          : validateJudgeOutput(reply.output, chargeSheet);
      entry.timeMs = Date.now() - start;
      if (check.valid && check.data) {
        entry.outcome = 'success';
        calls.push(entry);
        return { roleId, kind, model, status: 'done', output: check.data, attempts: attempt, prompt, calls };
      }
      errors = check.errors;
    } catch (error) {
      entry.timeMs = Date.now() - start;
      errors = [describeError(error)];
    }
    entry.error = errors.join('; ');
    calls.push(entry);
  }

  return { roleId, kind, model, status: 'failed', errors, attempts: MAX_ATTEMPTS, prompt, calls };
}

/** Only format faults are worth repeating to the model; a timeout or provider error is not about its answer. */
export function retryPrompt(prompt: string, errors: string[]): string {
  const formatFaults = errors.filter((e) => !/took too long|busy|limit|refused|OpenRouter|token allowance/.test(e));
  if (formatFaults.length === 0) return prompt;
  return `${prompt}\n\nYour previous reply was rejected for these reasons:\n${formatFaults.map((e) => `- ${e}`).join('\n')}\nReply again with one corrected JSON object.`;
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') return 'the model took too long to reply';
    if (/^OpenRouter 429\b/.test(error.message)) {
      if (/per-day|daily/i.test(error.message)) return 'today’s free model limit has been reached; try again tomorrow';
      return 'the free model is busy at its provider; try again in a few minutes';
    }
    if (/^OpenRouter 40[12]\b/.test(error.message)) return 'the server’s model key was refused';
    return error.message;
  }
  return 'the model call failed';
}
