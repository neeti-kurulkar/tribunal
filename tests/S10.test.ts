import { describe, it, expect } from 'vitest';
import { ROLE_IDS } from '../src/lib/case-loader';
import { modelFor } from '../src/lib/models';
import { runWithFake } from './helpers';

describe('S10 - every call is recorded', () => {
  it('records role, model, tokens, cost, time and outcome for each call', async () => {
    const { run } = await runWithFake(['valid']);
    expect(run.callLog).toHaveLength(7);
    for (const entry of run.callLog) {
      expect(ROLE_IDS as readonly string[]).toContain(entry.role);
      expect(entry.model).toBe(modelFor(1, entry.role));
      expect(entry.tokensIn).toBeGreaterThan(0);
      expect(entry.tokensOut).toBeGreaterThan(0);
      expect(typeof entry.cost).toBe('number');
      expect(entry.timeMs).toBeGreaterThanOrEqual(0);
      expect(entry.outcome).toBe('success');
    }
  });

  it('records failed attempts too, with the reason', async () => {
    const { run } = await runWithFake((role, attempt) => (role === 'judge-b' && attempt === 1 ? 'invalid-json' : 'valid'));
    const judgeB = run.callLog.filter((e) => e.role === 'judge-b');
    expect(judgeB.map((e) => e.outcome)).toEqual(['failure', 'success']);
    expect(judgeB[0].error).toContain('not valid JSON');
    expect(run.callLog).toHaveLength(8);
  });
});
