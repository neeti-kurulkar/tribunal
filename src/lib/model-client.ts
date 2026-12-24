export interface ModelCallResult {
  output: string;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  timeMs: number;
}

export interface ModelClient {
  call(input: {
    role: string;
    model: string;
    prompt: string;
  }): Promise<ModelCallResult>;
}

export class OpenRouterModelClient implements ModelClient {
  constructor(private apiKey: string) {}

  async call(input: {
    role: string;
    model: string;
    prompt: string;
  }): Promise<ModelCallResult> {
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
      }),
    });
    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const timeMs = Date.now() - start;

    if (!response.ok) {
      throw new Error(`OpenRouter ${response.status}: ${JSON.stringify(body)}`);
    }

    return {
      output: body.choices?.[0]?.message?.content ?? '',
      tokensIn: body.usage?.prompt_tokens ?? 0,
      tokensOut: body.usage?.completion_tokens ?? 0,
      cost: 0,
      timeMs,
    };
  }
}
