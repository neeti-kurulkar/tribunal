import type { ModelCallResult, ModelClient } from './types';

export const FAKE_TOKENS_IN = 42;
export const FAKE_TOKENS_OUT = 13;

export type FakeOutcome = 'valid' | 'fenced' | 'invalid-json' | 'empty' | 'timeout' | 'provider-error' | 'wrong-content';

/** A script per call: a fixed list (the last entry repeats), or a function of the role and its attempt number. */
export type FakeScript = FakeOutcome[] | ((role: string, attempt: number) => FakeOutcome);

/**
 * Stands in for the model in tests. Valid replies carry the role's id in
 * every text field, so tests can tell whose words reached which prompt.
 */
export class FakeModelClient implements ModelClient {
  callCount = 0;
  calls: Array<{ role: string; model: string; prompt: string }> = [];
  private attemptsByRole = new Map<string, number>();

  constructor(private script: FakeScript = ['valid']) {}

  get lastInput(): { role: string; model: string; prompt: string } | undefined {
    return this.calls[this.calls.length - 1];
  }

  callsFor(role: string): number {
    return this.calls.filter((c) => c.role === role).length;
  }

  async call(input: { role: string; model: string; prompt: string }): Promise<ModelCallResult> {
    this.callCount += 1;
    this.calls.push(input);
    const attempt = (this.attemptsByRole.get(input.role) ?? 0) + 1;
    this.attemptsByRole.set(input.role, attempt);

    const outcome =
      typeof this.script === 'function'
        ? this.script(input.role, attempt)
        : this.script[Math.min(this.callCount - 1, this.script.length - 1)];

    if (outcome === 'timeout') {
      const error = new Error('The operation timed out.');
      error.name = 'TimeoutError';
      throw error;
    }
    if (outcome === 'provider-error') throw new Error('OpenRouter 429: rate limit exceeded');

    const outputs: Record<Exclude<FakeOutcome, 'timeout' | 'provider-error'>, () => string> = {
      valid: () => JSON.stringify(validOutput(input.role)),
      fenced: () => '```json\n' + JSON.stringify(validOutput(input.role)) + '\n```',
      'invalid-json': () => '{ not valid json',
      empty: () => '',
      'wrong-content': () => JSON.stringify({ verdict: 'PARTLY JUSTIFIED' }),
    };

    return {
      output: outputs[outcome](),
      tokensIn: FAKE_TOKENS_IN,
      tokensOut: FAKE_TOKENS_OUT,
      cost: 0,
      timeMs: 50,
    };
  }
}

export function validOutput(role: string): Record<string, unknown> {
  const mark = (s: string) => `${s} [from ${role}]`;
  if (role.startsWith('judge')) {
    return {
      verdict: 'JUSTIFIED',
      principle: mark('principle'),
      reasons: [
        { text: mark('reason one'), facts: ['F1'] },
        { text: mark('reason two'), facts: ['F2'] },
      ],
      objection: mark('objection'),
      answer: mark('answer'),
      doubt: mark('doubt'),
    };
  }
  return {
    position: mark('position'),
    points: [
      { text: mark('point one'), facts: ['F1'] },
      { text: mark('point two'), facts: ['F2'] },
      { text: mark('point three'), facts: ['F3'] },
    ],
    strongestAgainst: mark('strongest point against'),
    answer: mark('answer'),
    doubt: mark('doubt'),
    closing: mark('a short closing'),
  };
}
