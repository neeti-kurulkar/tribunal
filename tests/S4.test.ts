import { describe, it, expect } from 'vitest';
import { ADVOCATE_IDS, loadAdvocateProfile } from '../src/lib/case-loader';
import { runWithFake } from './helpers';

describe('S4 - no advocate sees another advocate', () => {
  it("no advocate's prompt contains another advocate's profile or argument", async () => {
    const { fake } = await runWithFake(['valid']);
    for (const advocate of ADVOCATE_IDS) {
      const prompt = fake.calls.find((c) => c.role === advocate)!.prompt;
      expect(prompt).toContain(loadAdvocateProfile(advocate).task);
      for (const other of ADVOCATE_IDS.filter((a) => a !== advocate)) {
        const profile = loadAdvocateProfile(other);
        expect(prompt).not.toContain(profile.task);
        expect(prompt).not.toContain(profile.background);
        expect(prompt).not.toContain(`[from ${other}]`);
      }
    }
  });

  it('every advocate gets the same charge sheet', async () => {
    const { fake } = await runWithFake(['valid']);
    const sheets = ADVOCATE_IDS.map((id) => {
      const prompt = fake.calls.find((c) => c.role === id)!.prompt;
      return prompt.slice(prompt.indexOf('<charge_sheet>'), prompt.indexOf('</charge_sheet>'));
    });
    expect(new Set(sheets).size).toBe(1);
  });
});
