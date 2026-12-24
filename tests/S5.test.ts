import { describe, it, expect } from 'vitest';
import { validateAdvocateOutput } from '../src/lib/validators/advocate-validator';
import { validateJudgeOutput } from '../src/lib/validators/judge-validator';
import { loadChargeSheet } from '../src/lib/case-loader';
import { FakeModelClient, validOutput } from '../src/lib/model-client.fake';
import { runRole } from '../src/lib/run-role';
import { runWithFake } from './helpers';

const chargeSheet = loadChargeSheet();
const MODEL = 'test/model';

const advocate = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ ...validOutput('jon-snow'), ...overrides });
const judge = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ ...validOutput('judge-a'), ...overrides });

describe('S5 - advocate output validation', () => {
  it('rejects non-JSON output', () => {
    const result = validateAdvocateOutput('not json', chargeSheet);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('output is not valid JSON');
  });

  it('rejects text around the JSON, but accepts one fenced JSON block', () => {
    expect(validateAdvocateOutput('Here is my argument: ' + advocate(), chargeSheet).valid).toBe(false);
    expect(validateAdvocateOutput('```json\n' + advocate() + '\n```', chargeSheet).valid).toBe(true);
  });

  it('rejects an empty required field', () => {
    const result = validateAdvocateOutput(advocate({ position: '' }), chargeSheet);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('position must be a non-empty string');
  });

  it('rejects a point count other than exactly 3', () => {
    const two = [{ text: 'x', facts: ['F1'] }, { text: 'y', facts: ['F2'] }];
    const four = [...two, ...two];
    expect(validateAdvocateOutput(advocate({ points: two }), chargeSheet).valid).toBe(false);
    expect(validateAdvocateOutput(advocate({ points: four }), chargeSheet).valid).toBe(false);
  });

  it('rejects a point that cites no fact', () => {
    const points = [{ text: 'x', facts: [] }, { text: 'y', facts: ['F2'] }, { text: 'z', facts: ['F3'] }];
    expect(validateAdvocateOutput(advocate({ points }), chargeSheet).valid).toBe(false);
  });

  it('rejects a made-up fact number', () => {
    const points = [{ text: 'x', facts: ['F99'] }, { text: 'y', facts: ['F2'] }, { text: 'z', facts: ['F3'] }];
    const result = validateAdvocateOutput(advocate({ points }), chargeSheet);
    expect(result.valid).toBe(false);
    expect(result.errors.join(' ')).toContain('F99');
  });

  it('rejects a closing over 120 words, and accepts exactly 120', () => {
    expect(validateAdvocateOutput(advocate({ closing: 'word '.repeat(121) }), chargeSheet).valid).toBe(false);
    expect(validateAdvocateOutput(advocate({ closing: 'word '.repeat(120) }), chargeSheet).valid).toBe(true);
  });

  it('accepts valid advocate output', () => {
    expect(validateAdvocateOutput(advocate(), chargeSheet).valid).toBe(true);
  });

  it('invalid advocate output never becomes a result', async () => {
    const outcome = await runRole({
      roleId: 'jon-snow',
      model: MODEL,
      chargeSheet,
      client: new FakeModelClient(['wrong-content']),
    });
    expect(outcome.status).toBe('failed');
    expect('output' in outcome).toBe(false);
  });
});

describe('S5 - judge output validation', () => {
  it('rejects a verdict that is not exactly JUSTIFIED or NOT JUSTIFIED', () => {
    for (const verdict of ['PARTLY JUSTIFIED', 'justified', 'Justified.', '', null]) {
      expect(validateJudgeOutput(judge({ verdict }), chargeSheet).valid).toBe(false);
    }
  });

  it('accepts both allowed verdicts', () => {
    expect(validateJudgeOutput(judge({ verdict: 'JUSTIFIED' }), chargeSheet).valid).toBe(true);
    expect(validateJudgeOutput(judge({ verdict: 'NOT JUSTIFIED' }), chargeSheet).valid).toBe(true);
  });

  it('rejects fewer than 2 reasons', () => {
    const result = validateJudgeOutput(judge({ reasons: [{ text: 'x', facts: ['F1'] }] }), chargeSheet);
    expect(result.valid).toBe(false);
  });

  it('rejects a made-up fact number in a reason', () => {
    const reasons = [{ text: 'x', facts: ['F1'] }, { text: 'y', facts: ['F0'] }];
    expect(validateJudgeOutput(judge({ reasons }), chargeSheet).valid).toBe(false);
  });

  it('rejects an empty required field', () => {
    expect(validateJudgeOutput(judge({ doubt: '   ' }), chargeSheet).valid).toBe(false);
  });

  it('rejects non-JSON output', () => {
    expect(validateJudgeOutput('The defendant is JUSTIFIED.', chargeSheet).valid).toBe(false);
  });

  it('accepts valid judge output', () => {
    expect(validateJudgeOutput(judge(), chargeSheet).valid).toBe(true);
  });

  it('an invalid judge reply never shows up as a verdict in the run', async () => {
    const { run } = await runWithFake((role) => (role === 'judge-b' ? 'wrong-content' : 'valid'));
    expect(run.judges['judge-b'].status).toBe('failed');
    expect('output' in run.judges['judge-b']).toBe(false);
    expect(JSON.stringify(run.judges['judge-b'])).not.toContain('PARTLY JUSTIFIED');
  });
});
