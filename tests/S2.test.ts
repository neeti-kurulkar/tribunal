import { describe, it, expect } from 'vitest';
import { ADVOCATE_IDS, JUDGE_IDS, ROLE_IDS } from '../src/lib/case-loader';
import { runWithFake } from './helpers';

describe('S2 - a complete run uses all seven roles', () => {
  it('makes one successful call per role, and the record shows all seven', async () => {
    const { run, fake } = await runWithFake(['valid']);
    expect(run.status).toBe('completed');
    expect(run.failedRoles).toEqual([]);
    expect(fake.callCount).toBe(7);
    for (const id of ROLE_IDS) expect(fake.callsFor(id)).toBe(1);
    expect(Object.keys(run.advocates).sort()).toEqual([...ADVOCATE_IDS].sort());
    expect(Object.keys(run.judges).sort()).toEqual([...JUDGE_IDS].sort());
    for (const outcome of [...Object.values(run.advocates), ...Object.values(run.judges)]) {
      expect(outcome.status).toBe('done');
    }
    expect(run.callLog.filter((c) => c.outcome === 'success')).toHaveLength(7);
  });

  it('runs all advocates before any judge', async () => {
    const { fake } = await runWithFake(['valid']);
    const order = fake.calls.map((c) => c.role);
    const lastAdvocate = Math.max(...ADVOCATE_IDS.map((id) => order.indexOf(id)));
    const firstJudge = Math.min(...JUDGE_IDS.map((id) => order.indexOf(id)));
    expect(lastAdvocate).toBeLessThan(firstJudge);
  });

  it('reports progress for every role, ending in done', async () => {
    const { progress } = await runWithFake(['valid']);
    for (const id of ROLE_IDS) {
      const states = progress.filter(([r]) => r === id).map(([, s]) => s);
      expect(states).toEqual(['waiting', 'working', 'done']);
    }
  });
});
