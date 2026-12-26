import { describe, it, expect, vi, afterEach } from 'vitest';
import { OpenRouterModelClient } from '../src/lib/model-client';

// The real client is tested against a stubbed fetch, so no model is called.
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const input = { role: 'jon-snow', model: 'test/model:free', prompt: 'p' };

describe('model client (S7, S10 support)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('returns the text and usage of a normal reply', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      reply(200, { choices: [{ finish_reason: 'stop', message: { content: '{"a":1}' } }], usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0 } })
    );
    const r = await new OpenRouterModelClient('k', 1000, 0).call(input);
    expect(r).toMatchObject({ output: '{"a":1}', tokensIn: 10, tokensOut: 5, cost: 0 });
  });

  it('says plainly when the model ran out of tokens before answering', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      reply(200, { choices: [{ finish_reason: 'length', message: { content: null } }], usage: {} })
    );
    await expect(new OpenRouterModelClient('k', 1000, 0).call(input)).rejects.toThrow('token allowance');
  });

  it('waits and tries once more after an upstream 429, then succeeds', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(reply(429, { error: { message: 'Provider returned error' } }))
      .mockResolvedValueOnce(reply(200, { choices: [{ finish_reason: 'stop', message: { content: 'ok' } }] }));
    const r = await new OpenRouterModelClient('k', 1000, 0).call(input);
    expect(r.output).toBe('ok');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('gives up after the second 429, with the status in the error', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => reply(429, { error: { message: 'busy' } }));
    await expect(new OpenRouterModelClient('k', 1000, 0).call(input)).rejects.toThrow(/^OpenRouter 429/);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('reports a time limit that runs out while the reply arrives as a timeout, not an empty reply', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const signal = (init as RequestInit).signal!;
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"choices":'));
          signal.addEventListener('abort', () => controller.error(signal.reason));
        },
      });
      return new Response(stream, { status: 200 });
    });
    const error = await new OpenRouterModelClient('k', 50, 0).call(input).catch((e) => e);
    expect(error.name).toBe('TimeoutError');
  });

  it('asks for low reasoning effort and room for the answer, and sends the key only in the header', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(reply(200, { choices: [{ message: { content: 'x' } }] }));
    await new OpenRouterModelClient('secret-key', 1000, 0).call(input);
    const [, init] = fetchSpy.mock.calls[0];
    const body = JSON.parse(String(init!.body));
    expect(body.reasoning).toEqual({ effort: 'low' });
    expect(body.max_tokens).toBeGreaterThanOrEqual(4000);
    expect(String(init!.body)).not.toContain('secret-key');
  });
});
