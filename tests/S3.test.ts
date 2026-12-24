import { describe, it, expect } from 'vitest';
import { JUDGE_IDS } from '../src/lib/case-loader';
import { runWithFake } from './helpers';

describe('S3 - no judge sees another judge', () => {
  it("no judge's prompt contains any text from another judge's ruling", async () => {
    const { run, fake } = await runWithFake(['valid']);
    for (const judge of JUDGE_IDS) {
      const prompt = fake.calls.find((c) => c.role === judge)!.prompt;
      for (const other of JUDGE_IDS.filter((j) => j !== judge)) {
        expect(prompt).not.toContain(`[from ${other}]`);
      }
      // The saved prompt is the one that was sent, so the record proves it.
      expect(run.judges[judge].prompt).toBe(prompt);
    }
  });

  it("no judge's prompt contains another judge's profile", async () => {
    const { fake } = await runWithFake(['valid']);
    const names = { 'judge-a': 'Judge A — Duty and Right', 'judge-b': 'Judge B — Harm and Liberty', 'judge-c': 'Judge C — Power and Responsibility' };
    for (const judge of JUDGE_IDS) {
      const prompt = fake.calls.find((c) => c.role === judge)!.prompt;
      expect(prompt).toContain(names[judge]);
      for (const other of JUDGE_IDS.filter((j) => j !== judge)) expect(prompt).not.toContain(names[other]);
    }
  });

  it('every judge sees all four advocate arguments', async () => {
    const { fake } = await runWithFake(['valid']);
    for (const judge of JUDGE_IDS) {
      const prompt = fake.calls.find((c) => c.role === judge)!.prompt;
      for (const advocate of ['jon-snow', 'tyrion-lannister', 'daenerys-targaryen', 'grey-worm']) {
        expect(prompt).toContain(`[from ${advocate}]`);
      }
    }
  });
});
