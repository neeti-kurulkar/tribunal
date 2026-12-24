import { FakeModelClient, type FakeScript } from '../src/lib/model-client.fake';
import { handleRoleRequest } from '../src/lib/run-role';
import { runTribunal, type RoleState } from '../src/lib/orchestrator';
import { loadChargeSheet } from '../src/lib/case-loader';
import type { Version } from '../src/lib/types';

/** Runs the whole Tribunal through the real server handler, with a fake model. */
export async function runWithFake(script: FakeScript, version: Version = 1) {
  const fake = new FakeModelClient(script);
  const progress: Array<[string, RoleState]> = [];
  const run = await runTribunal({
    id: 'test-run',
    version,
    chargeSheet: loadChargeSheet(),
    callRole: (request) => handleRoleRequest(request, fake),
    onProgress: (roleId, state) => progress.push([roleId, state]),
  });
  return { run, fake, progress };
}
