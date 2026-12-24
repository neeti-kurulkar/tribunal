import type { ModelCallResult, ModelClient } from './types';

export type { ModelCallResult, ModelClient };

/** Below Vercel's limit for one request, so a slow model fails cleanly instead of being cut off. */
export const MODEL_TIMEOUT_MS = 50_000;

/** The only code that calls a model. Server-side only: the key never reaches the browser. */
export class OpenRouterModelClient implements ModelClient {
  constructor(
    private apiKey: string,
    private timeoutMs = MODEL_TIMEOUT_MS
  ) {}

  async call(input: { role: string; model: string; prompt: string }): Promise<ModelCallResult> {
    const start = Date.now();
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: input.model,
        messages: [{ role: 'user', content: input.prompt }],
        max_tokens: 2000,
        usage: { include: true },
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const body = (await response.json().catch(() => ({}))) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
      error?: { message?: string };
    };
    if (!response.ok) {
      throw new Error(`OpenRouter ${response.status}: ${body.error?.message ?? 'request failed'}`);
    }
    return {
      output: body.choices?.[0]?.message?.content ?? '',
      tokensIn: body.usage?.prompt_tokens ?? 0,
      tokensOut: body.usage?.completion_tokens ?? 0,
      cost: body.usage?.cost ?? 0,
      timeMs: Date.now() - start,
    };
  }
}
