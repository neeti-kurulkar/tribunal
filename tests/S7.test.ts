import { describe, it, expect } from 'vitest';
import { FakeModelClient, FAKE_TOKENS_IN, FAKE_TOKENS_OUT, type FakeOutcome } from '../src/lib/model-client.fake';
import { runRole, MAX_ATTEMPTS } from '../src/lib/run-role';
import { loadChargeSheet, ADVOCATE_IDS } from '../src/lib/case-loader';
import { validOutput } from '../src/lib/model-client.fake';
import type { AdvocateOutput } from '../src/lib/types';
import { runWithFake } from './helpers';

const chargeSheet = loadChargeSheet();
const MODEL = 'test/model';
const advocateArguments = Object.fromEntries(
  ADVOCATE_IDS.map((id) => [id, validOutput(id) as unknown as AdvocateOutput])
);

const failures: FakeOutcome[] = ['invalid-json', 'timeout', 'empty', 'wrong-content', 'provider-error'];

describe('S7 - advocate retry and failure (Jon Snow)', () => {
  for (const failure of failures) {
    it(`fails after exactly two attempts that both return ${failure}`, async () => {
      const fake = new FakeModelClient([failure, failure]);
      const outcome = await runRole({ roleId: 'jon-snow', model: MODEL, chargeSheet, client: fake });
      expect(fake.callCount).toBe(2);
      expect(outcome.status).toBe('failed');
      expect(outcome.roleId).toBe('jon-snow');
      expect('output' in outcome).toBe(false);
      expect(outcome.attempts).toBe(MAX_ATTEMPTS);
    });
  }

  it('logs every attempt including failed ones, with every field filled', async () => {
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const outcome = await runRole({ roleId: 'jon-snow', model: MODEL, chargeSheet, client: fake });
    expect(outcome.calls).toHaveLength(2);
    outcome.calls.forEach((entry, i) => {
      expect(entry.role).toBe('jon-snow');
      expect(entry.model).toBe(MODEL);
      expect(entry.tokensIn).toBe(FAKE_TOKENS_IN);
      expect(entry.tokensOut).toBe(FAKE_TOKENS_OUT);
      expect(entry.cost).toBe(0);
      expect(entry.timeMs).toBeGreaterThanOrEqual(0);
      expect(entry.outcome).toBe('failure');
      expect(entry.error).toContain('not valid JSON');
      expect(entry.attempt).toBe(i + 1);
      expect(entry.timestamp).toBeTruthy();
    });
  });

  it('says plainly when the model timed out', async () => {
    const outcome = await runRole({ roleId: 'jon-snow', model: MODEL, chargeSheet, client: new FakeModelClient(['timeout']) });
    expect(outcome.status === 'failed' && outcome.errors).toEqual(['the model took too long to reply']);
  });

  it('succeeds on the second attempt after the first fails', async () => {
    const fake = new FakeModelClient(['invalid-json', 'valid']);
    const outcome = await runRole({ roleId: 'jon-snow', model: MODEL, chargeSheet, client: fake });
    expect(fake.callCount).toBe(2);
    expect(outcome.status).toBe('done');
    expect(outcome.attempts).toBe(2);
    expect(outcome.calls.map((c) => c.outcome)).toEqual(['failure', 'success']);
  });

  it('never makes a third attempt', async () => {
    const fake = new FakeModelClient(['invalid-json', 'invalid-json', 'valid']);
    await runRole({ roleId: 'jon-snow', model: MODEL, chargeSheet, client: fake });
    expect(fake.callCount).toBe(2);
  });
});

describe('S7 - judge retry and failure (Judge A)', () => {
  for (const failure of failures) {
    it(`fails after exactly two attempts that both return ${failure}`, async () => {
      const fake = new FakeModelClient([failure, failure]);
      const outcome = await runRole({ roleId: 'judge-a', model: MODEL, chargeSheet, advocateArguments, client: fake });
      expect(fake.callCount).toBe(2);
      expect(outcome.status).toBe('failed');
      expect(outcome.roleId).toBe('judge-a');
      expect('output' in outcome).toBe(false);
    });
  }

  it('succeeds on the second attempt after the first fails', async () => {
    const fake = new FakeModelClient(['empty', 'valid']);
    const outcome = await runRole({ roleId: 'judge-a', model: MODEL, chargeSheet, advocateArguments, client: fake });
    expect(fake.callCount).toBe(2);
    expect(outcome.status).toBe('done');
  });
});

describe('S7 - a failed role in a full run', () => {
  it('marks the run Failed and names the advocate that failed', async () => {
    const { run } = await runWithFake((role) => (role === 'grey-worm' ? 'invalid-json' : 'valid'));
    expect(run.status).toBe('failed');
    expect(run.failedRoles).toEqual(['grey-worm']);
    expect(run.advocates['grey-worm'].status).toBe('failed');
  });

  it('marks the run Failed and names the judge, keeping the other rulings readable (D5)', async () => {
    const { run } = await runWithFake((role) => (role === 'judge-c' ? 'timeout' : 'valid'));
    expect(run.status).toBe('failed');
    expect(run.failedRoles).toEqual(['judge-c']);
    expect(run.judges['judge-a'].status).toBe('done');
    expect(run.judges['judge-b'].status).toBe('done');
    expect('output' in run.judges['judge-c']).toBe(false);
  });

  it('treats a request that never returns an outcome as a failure of that role', async () => {
    const { runTribunal } = await import('../src/lib/orchestrator');
    const run = await runTribunal({
      id: 'net',
      version: 1,
      chargeSheet,
      callRole: async (req) => {
        throw new Error(`network down for ${req.roleId}`);
      },
    });
    expect(run.status).toBe('failed');
    expect(run.failedRoles).toEqual([...ADVOCATE_IDS]);
    expect(Object.keys(run.judges)).toHaveLength(0);
  });
});
