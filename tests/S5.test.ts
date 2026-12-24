import { describe, it, expect } from 'vitest';
import { validateAdvocateOutput } from '../src/lib/validators/advocate-validator.js';
import { validateJudgeOutput } from '../src/lib/validators/judge-validator.js';
import { loadChargeSheet } from '../src/lib/case-loader.js';
import { FakeModelClient } from '../src/lib/model-client.fake.js';
import { runAdvocate } from '../src/lib/run-advocate.js';
import { runJudge } from '../src/lib/run-judge.js';
import { loadAdvocateProfile, loadJudgeProfile } from '../src/lib/case-loader.js';
import { store } from '../src/lib/store.js';
import models from '../src/config/models.json';

const chargeSheet = loadChargeSheet();

const validAdvocate = JSON.stringify({
  position: 'The killing was justified.',
  points: [
    { text: 'Daenerys kept attacking after surrender.', facts: ['F2'] },
    { text: 'She refused to show mercy.', facts: ['F5'] },
    { text: 'She planned more conquests.', facts: ['F4'] },
  ],
  strongestAgainst: 'She was unarmed.',
  answer: 'Danger was imminent, not dependent on her being armed.',
  doubt: 'Could Jon have arrested her instead?',
  closing: 'A short closing statement well under the limit.',
});

const validJudge = JSON.stringify({
  verdict: 'JUSTIFIED',
  principle: 'Duty to protect the innocent.',
  reasons: [
    { text: 'Mass killing was likely to continue.', facts: ['F2', 'F4'] },
    { text: 'No restraint effort could work in time.', facts: ['F5'] },
  ],
  objection: 'Jon acted without trial.',
  answer: 'No lawful authority remained.',
  doubt: 'Whether arrest was feasible.',
});

describe('S5 - advocate output validation', () => {
  it('rejects non-JSON output', () => {
    const result = validateAdvocateOutput('not json', chargeSheet);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('output is not valid JSON');
  });

  it('rejects an empty required field', () => {
    const result = validateAdvocateOutput(
      JSON.stringify({
        position: '',
        points: [
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
        ],
        strongestAgainst: 'x',
        answer: 'x',
        doubt: 'x',
        closing: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('position must be a non-empty string');
  });

  it('rejects a point count other than exactly 3', () => {
    const result = validateAdvocateOutput(
      JSON.stringify({
        position: 'x',
        points: [
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
        ],
        strongestAgainst: 'x',
        answer: 'x',
        doubt: 'x',
        closing: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      'points must be an array of exactly 3 items'
    );
  });

  it('rejects a made-up fact number', () => {
    const result = validateAdvocateOutput(
      JSON.stringify({
        position: 'x',
        points: [
          { text: 'x', facts: ['F99'] },
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
        ],
        strongestAgainst: 'x',
        answer: 'x',
        doubt: 'x',
        closing: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('F99'))).toBe(true);
  });

  it('rejects a closing over 120 words', () => {
    const longClosing = Array(130).fill('word').join(' ');
    const result = validateAdvocateOutput(
      JSON.stringify({
        position: 'x',
        points: [
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
        ],
        strongestAgainst: 'x',
        answer: 'x',
        doubt: 'x',
        closing: longClosing,
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('closing'))).toBe(true);
  });

  it('accepts valid advocate output', () => {
    const result = validateAdvocateOutput(validAdvocate, chargeSheet);
    expect(result.valid).toBe(true);
    expect(result.data).toBeDefined();
  });

  it('invalid advocate output never becomes a stored verdict', async () => {
    store.createRun('s5-adv-test');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's5-adv-test',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('failed');
    const run = store.getRun('s5-adv-test');
    expect(run).toBeDefined();
    expect(run!.results['jon-snow']).toBeUndefined();
    expect(run!.failedRole).toBe('jon-snow');
    expect(run!.status).toBe('failed');
  });
});

describe('S5 - judge output validation', () => {
  it('rejects a verdict that is not exactly JUSTIFIED or NOT JUSTIFIED', () => {
    const result = validateJudgeOutput(
      JSON.stringify({
        verdict: 'PARTLY JUSTIFIED',
        principle: 'x',
        reasons: [
          { text: 'x', facts: ['F1'] },
          { text: 'x', facts: ['F1'] },
        ],
        objection: 'x',
        answer: 'x',
        doubt: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      'verdict must be exactly "JUSTIFIED" or "NOT JUSTIFIED"'
    );
  });

  it('rejects fewer than 2 reasons', () => {
    const result = validateJudgeOutput(
      JSON.stringify({
        verdict: 'JUSTIFIED',
        principle: 'x',
        reasons: [{ text: 'x', facts: ['F1'] }],
        objection: 'x',
        answer: 'x',
        doubt: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      'reasons must be an array of at least 2 items'
    );
  });

  it('rejects a made-up fact number in a reason', () => {
    const result = validateJudgeOutput(
      JSON.stringify({
        verdict: 'JUSTIFIED',
        principle: 'x',
        reasons: [
          { text: 'x', facts: ['F99'] },
          { text: 'x', facts: ['F1'] },
        ],
        objection: 'x',
        answer: 'x',
        doubt: 'x',
      }),
      chargeSheet
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('F99'))).toBe(true);
  });

  it('rejects non-JSON output', () => {
    const result = validateJudgeOutput('{ broken', chargeSheet);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('output is not valid JSON');
  });

  it('accepts valid judge output', () => {
    const result = validateJudgeOutput(validJudge, chargeSheet);
    expect(result.valid).toBe(true);
    expect(result.data).toBeDefined();
  });

  it('invalid judge output never becomes a stored verdict', async () => {
    store.createRun('s5-judge-test');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const profile = loadJudgeProfile('judge-a');
    const result = await runJudge({
      runId: 's5-judge-test',
      chargeSheet,
      instructions: {},
      profile,
      advocateArguments: [],
      modelClient: fake,
      model: models['judge-a'],
    });
    expect(result.kind).toBe('failed');
    const run = store.getRun('s5-judge-test');
    expect(run).toBeDefined();
    expect(run!.results['judge-a']).toBeUndefined();
    expect(run!.failedRole).toBe('judge-a');
    expect(run!.status).toBe('failed');
  });
});
