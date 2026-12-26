import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { RequestLimiter } from '../src/lib/rate-limit';
import { runRole } from '../src/lib/run-role';
import { loadChargeSheet } from '../src/lib/case-loader';
import type { ModelClient } from '../src/lib/types';

describe('S11 - the key stays on the server', () => {
  it('no source file meant for the browser reads the key or calls a model', () => {
    const clientFiles = ['src/components', 'src/lib/http-client.ts', 'src/lib/orchestrator.ts', 'src/lib/run-storage.ts']
      .flatMap((p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).map((f) => path.join(p, f)) : [p]));
    for (const file of clientFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/OPENROUTER_API_KEY|model-client|openrouter\.ai/);
    }
  });

  it('only the server route reads the key', () => {
    const files = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]
      );
    const readers = files('src').filter((f) => fs.readFileSync(f, 'utf8').includes('process.env.OPENROUTER_API_KEY'));
    expect(readers.map((f) => f.replace(/\\/g, '/'))).toEqual(['src/app/api/role/route.ts']);
  });

  it('a key-like string is not committed anywhere in the source or data', () => {
    const files = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]
      );
    for (const file of [...files('src'), ...files('data').filter((f) => f.endsWith('.json')), '.env.example']) {
      expect(fs.readFileSync(file, 'utf8'), file).not.toMatch(/sk-or-[A-Za-z0-9-]{10,}/);
    }
  });
});

describe('Limit on runs (spec section 8)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('allows up to the limit in a window, refuses the next, and allows again once the window passes', () => {
    let t = 0;
    const limiter = new RequestLimiter(3, 1000, () => t);
    expect([1, 2, 3].map(() => limiter.allow('a').allowed)).toEqual([true, true, true]);
    const refused = limiter.allow('a');
    expect(refused.allowed).toBe(false);
    expect(!refused.allowed && refused.retryAfterSeconds).toBe(1);
    expect(limiter.allow('b').allowed).toBe(true);
    t = 1000;
    expect(limiter.allow('a').allowed).toBe(true);
  });

  it('the route refuses with 429 once a visitor has used up the limit, before calling a model', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-key');
    vi.resetModules();
    const { POST } = await import('../src/app/api/role/route');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const bad = () =>
      POST(new Request('http://test/api/role', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.9' }, body: '{}' }));
    for (let i = 0; i < 42; i++) expect((await bad()).status).toBe(400);
    const refused = await bad();
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it("explains a provider's rate limits in plain words, as a failure, never a verdict", async () => {
    const failWith = (message: string): ModelClient => ({ call: async () => { throw new Error(message); } });
    const daily = await runRole({ roleId: 'jon-snow', model: 'm', chargeSheet: loadChargeSheet(), client: failWith('OpenRouter 429: Rate limit exceeded: free-models-per-day') });
    expect(daily.status === 'failed' && daily.errors[0]).toContain('today’s free model limit');
    const busy = await runRole({ roleId: 'jon-snow', model: 'm', chargeSheet: loadChargeSheet(), client: failWith('OpenRouter 429: Provider returned error (google/gemma-4-31b-it:free is temporarily rate-limited upstream.)') });
    expect(busy.status === 'failed' && busy.errors[0]).toContain('busy at its provider');
    expect('output' in busy).toBe(false);
  });
});
