import { describe, it, expect } from 'vitest';
import { ROLE_IDS, loadChargeSheet } from '../src/lib/case-loader';
import { modelFor } from '../src/lib/models';
import { FakeModelClient } from '../src/lib/model-client.fake';
import { handleRoleRequest, BadRoleRequest } from '../src/lib/run-role';
import { runWithFake } from './helpers';

describe('S12 - two versions', () => {
  it('version 1: all seven roles use the same model', async () => {
    const { run, fake } = await runWithFake(['valid'], 1);
    const models = new Set(fake.calls.map((c) => c.model));
    expect(models.size).toBe(1);
    expect(run.version).toBe(1);
  });

  it('version 2: the seven roles use seven different models', async () => {
    const { run, fake } = await runWithFake(['valid'], 2);
    expect(new Set(fake.calls.map((c) => c.model)).size).toBe(7);
    expect(run.version).toBe(2);
  });

  it("the record shows each role's model, as configured", async () => {
    for (const version of [1, 2] as const) {
      const { run } = await runWithFake(['valid'], version);
      for (const id of ROLE_IDS) {
        const outcome = run.advocates[id] ?? run.judges[id];
        expect(outcome.model).toBe(modelFor(version, id));
      }
    }
  });

  it('version 1 uses only free models (D8)', () => {
    for (const id of ROLE_IDS) expect(modelFor(1, id)).toMatch(/:free$/);
  });

  it('version 2 uses paid models only, so its runs never depend on free-model limits (D12)', () => {
    for (const id of ROLE_IDS) expect(modelFor(2, id)).not.toMatch(/:free$/);
  });

  it('refuses an unknown version before any model call', async () => {
    const fake = new FakeModelClient(['valid']);
    await expect(
      handleRoleRequest({ roleId: 'jon-snow', version: 3, chargeSheet: loadChargeSheet() }, fake)
    ).rejects.toBeInstanceOf(BadRoleRequest);
    expect(fake.callCount).toBe(0);
  });
});
