import { describe, it, expect } from 'vitest';
import { ADVOCATE_IDS, JUDGE_IDS, loadChargeSheet } from '../src/lib/case-loader';
import { FakeModelClient, validOutput } from '../src/lib/model-client.fake';
import { handleRoleRequest, BadRoleRequest } from '../src/lib/run-role';
import { runWithFake } from './helpers';

describe('S8 - no judge runs if an advocate failed', () => {
  for (const failing of ADVOCATE_IDS) {
    it(`calls no judge when ${failing} fails`, async () => {
      const { run, fake, progress } = await runWithFake((role) => (role === failing ? 'empty' : 'valid'));
      for (const judge of JUDGE_IDS) {
        expect(fake.callsFor(judge)).toBe(0);
        expect(progress.filter(([r]) => r === judge).map(([, s]) => s)).toEqual(['waiting', 'skipped']);
      }
      expect(run.judges).toEqual({});
      expect(run.status).toBe('failed');
      expect(run.failedRoles).toEqual([failing]);
    });
  }

  it('the server refuses a judge request without all four valid arguments, before any model call', async () => {
    const fake = new FakeModelClient(['valid']);
    const chargeSheet = loadChargeSheet();
    const three = Object.fromEntries(ADVOCATE_IDS.slice(0, 3).map((id) => [id, validOutput(id)]));
    await expect(
      handleRoleRequest({ roleId: 'judge-a', version: 1, chargeSheet, advocateArguments: three }, fake)
    ).rejects.toBeInstanceOf(BadRoleRequest);

    const broken = { ...three, 'grey-worm': { position: 'only a position' } };
    await expect(
      handleRoleRequest({ roleId: 'judge-a', version: 1, chargeSheet, advocateArguments: broken }, fake)
    ).rejects.toBeInstanceOf(BadRoleRequest);

    expect(fake.callCount).toBe(0);
  });
});
