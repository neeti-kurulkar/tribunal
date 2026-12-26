import type { ModelCallResult, ModelClient } from './types';

export type { ModelCallResult, ModelClient };

/** Free reasoning models can take close to a minute. Two attempts still fit within the route's limit. */
export const MODEL_TIMEOUT_MS = 85_000;
/** Room for the answer after any hidden reasoning. */
export const MAX_REPLY_TOKENS = 8000;
/** Free models are often briefly rate-limited upstream; one short wait usually clears it. */
export const UPSTREAM_RETRY_DELAY_MS = 4000;

type Body = {
  choices?: Array<{ finish_reason?: string; message?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  error?: { message?: string; metadata?: { raw?: unknown } };
};

/** The only code that calls a model. Server-side only: the key never reaches the browser. */
export class OpenRouterModelClient implements ModelClient {
  constructor(
    private apiKey: string,
    private timeoutMs = MODEL_TIMEOUT_MS,
    private retryDelayMs = UPSTREAM_RETRY_DELAY_MS
  ) {}

  async call(input: { role: string; model: string; prompt: string }): Promise<ModelCallResult> {
    const start = Date.now();
    const deadline = AbortSignal.timeout(this.timeoutMs);

    let response = await this.post(input, deadline);
    if (response.status === 429) {
      // Upstream rate limit on a free model: wait once, inside the same attempt and time limit.
      await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs));
      response = await this.post(input, deadline);
    }

    let body: Body;
    try {
      body = (await response.json()) as Body;
    } catch (error) {
      // A time limit that runs out while the reply is still arriving is a timeout, not an empty reply.
      if (deadline.aborted) throw deadline.reason instanceof Error ? deadline.reason : new DOMException('timed out', 'TimeoutError');
      if (!response.ok) throw new Error(`OpenRouter ${response.status}: request failed`);
      throw new Error('the reply was not valid JSON from the provider');
    }
    if (!response.ok) {
      const raw = typeof body.error?.metadata?.raw === 'string' ? ` (${body.error.metadata.raw.slice(0, 200)})` : '';
      throw new Error(`OpenRouter ${response.status}: ${body.error?.message ?? 'request failed'}${raw}`);
    }
    const choice = body.choices?.[0];
    const output = choice?.message?.content ?? '';
    if (!output.trim() && choice?.finish_reason === 'length') {
      throw new Error('the model used up its token allowance before writing an answer');
    }
    return {
      output,
      tokensIn: body.usage?.prompt_tokens ?? 0,
      tokensOut: body.usage?.completion_tokens ?? 0,
      cost: body.usage?.cost ?? 0,
      timeMs: Date.now() - start,
    };
  }

  private post(input: { model: string; prompt: string }, signal: AbortSignal): Promise<Response> {
    return fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: input.model,
        messages: [{ role: 'user', content: input.prompt }],
        max_tokens: MAX_REPLY_TOKENS,
        // Models without reasoning ignore this. Low effort keeps reasoning models quick and leaves room for the answer.
        reasoning: { effort: 'low' },
        usage: { include: true },
      }),
      signal,
    });
  }
}
