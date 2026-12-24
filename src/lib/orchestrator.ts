import type { AdvocateOutput, ChargeSheet, RoleOutcome, RoleRequest, RunRecord, Version } from './types';
import { ADVOCATE_IDS, JUDGE_IDS } from './case-loader';
import { modelFor } from './models';

/** skipped: a judge that was not called because an advocate failed (S8). */
export type RoleState = 'waiting' | 'working' | 'done' | 'failed' | 'skipped';

/**
 * Sends one role request. In the browser this posts to the server;
 * in tests it calls the server handler directly with a fake model.
 */
export type CallRole = (request: RoleRequest) => Promise<RoleOutcome>;

/**
 * Runs the Tribunal: four advocates in parallel, then, only if all four
 * succeeded, three judges in parallel. Each role gets its own request, so no
 * role ever sees another role's prompt, and no judge sees another judge's ruling.
 */
export async function runTribunal(input: {
  id: string;
  version: Version;
  chargeSheet: ChargeSheet;
  callRole: CallRole;
  onProgress?: (roleId: string, state: RoleState) => void;
  now?: () => Date;
}): Promise<RunRecord> {
  const { version, chargeSheet, callRole, onProgress } = input;
  const now = input.now ?? (() => new Date());
  const createdAt = now().toISOString();

  const run = async (request: RoleRequest): Promise<RoleOutcome> => {
    onProgress?.(request.roleId, 'working');
    let outcome: RoleOutcome;
    try {
      outcome = await callRole(request);
    } catch (error) {
      outcome = requestFailed(request, error);
    }
    onProgress?.(request.roleId, outcome.status === 'done' ? 'done' : 'failed');
    return outcome;
  };

  for (const id of [...ADVOCATE_IDS, ...JUDGE_IDS]) onProgress?.(id, 'waiting');

  const advocateOutcomes = await Promise.all(
    ADVOCATE_IDS.map((roleId) => run({ roleId, version, chargeSheet }))
  );
  const advocates = Object.fromEntries(advocateOutcomes.map((o) => [o.roleId, o]));
  const failedAdvocates = advocateOutcomes.filter((o) => o.status === 'failed').map((o) => o.roleId);

  const judges: Record<string, RoleOutcome> = {};
  if (failedAdvocates.length === 0) {
    const advocateArguments: Record<string, AdvocateOutput> = Object.fromEntries(
      advocateOutcomes.map((o) => [o.roleId, (o as Extract<RoleOutcome, { status: 'done' }>).output as AdvocateOutput])
    );
    const judgeOutcomes = await Promise.all(
      JUDGE_IDS.map((roleId) => run({ roleId, version, chargeSheet, advocateArguments }))
    );
    for (const o of judgeOutcomes) judges[o.roleId] = o;
  } else {
    // S8: no judge is called when any advocate failed.
    for (const id of JUDGE_IDS) onProgress?.(id, 'skipped');
  }

  const failedRoles = [...ADVOCATE_IDS, ...JUDGE_IDS].filter(
    (id) => (advocates[id] ?? judges[id])?.status === 'failed'
  );

  return {
    id: input.id,
    version,
    createdAt,
    chargeSheet,
    status: failedRoles.length === 0 ? 'completed' : 'failed',
    failedRoles,
    advocates,
    judges,
    callLog: [...advocateOutcomes, ...Object.values(judges)].flatMap((o) => o.calls),
  };
}

/** A request that never produced an outcome, such as a network error, is a failure of that role. */
function requestFailed(request: RoleRequest, error: unknown): RoleOutcome {
  const message = error instanceof Error ? error.message : 'the request failed';
  return {
    roleId: request.roleId,
    kind: (ADVOCATE_IDS as readonly string[]).includes(request.roleId) ? 'advocate' : 'judge',
    model: modelFor(request.version, request.roleId),
    status: 'failed',
    errors: [message],
    attempts: 0,
    prompt: '',
    calls: [],
  };
}
