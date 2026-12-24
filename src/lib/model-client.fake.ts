import type { ModelCallResult, ModelClient } from './model-client.js';

const FIXED_TOKENS_IN = 42;
const FIXED_TOKENS_OUT = 13;
const FIXED_COST = 0;
const FIXED_TIME_MS = 50;

type FakeOutcome = 'valid' | 'invalid-json' | 'empty' | 'timeout' | 'wrong-content';

export class FakeModelClient implements ModelClient {
  callCount = 0;
  lastInput?: { role: string; model: string; prompt: string };

  constructor(private outcomes: FakeOutcome[] = ['valid']) {}

  async call(input: {
    role: string;
    model: string;
    prompt: string;
  }): Promise<ModelCallResult> {
    this.callCount += 1;
    this.lastInput = input;

    const outcome =
      this.outcomes[Math.min(this.callCount - 1, this.outcomes.length - 1)];

    if (outcome === 'timeout') {
      throw new Error('provider timeout');
    }

    let output: string;
    switch (outcome) {
      case 'valid':
        if (input.role.startsWith('judge')) {
          output = JSON.stringify({
            verdict: 'JUSTIFIED',
            principle: 'x',
            reasons: [
              { text: 'x', facts: ['F1'] },
              { text: 'x', facts: ['F2'] },
            ],
            objection: 'x',
            answer: 'x',
            doubt: 'x',
          });
        } else {
          output = JSON.stringify({
            position: 'x',
            points: [
              { text: 'x', facts: ['F1'] },
              { text: 'x', facts: ['F2'] },
              { text: 'x', facts: ['F3'] },
            ],
            strongestAgainst: 'x',
            answer: 'x',
            doubt: 'x',
            closing: 'short closing statement',
          });
        }
        break;
      case 'invalid-json':
        output = '{ not valid json';
        break;
      case 'empty':
        output = '';
        break;
      case 'wrong-content':
        output = JSON.stringify({ verdict: 'PARTLY JUSTIFIED' });
        break;
      default:
        output = JSON.stringify({ ok: true });
    }

    return {
      output,
      tokensIn: FIXED_TOKENS_IN,
      tokensOut: FIXED_TOKENS_OUT,
      cost: FIXED_COST,
      timeMs: FIXED_TIME_MS,
    };
  }
}
