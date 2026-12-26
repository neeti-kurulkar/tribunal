/**
 * Checks every configured model with one real role: the Jon Snow advocate
 * prompt, through the app's own model client and format check.
 *
 * One attempt per model (the client may wait and retry once on an upstream
 * rate limit), started a few seconds apart so the check itself doesn't
 * trigger rate limits. At most two free requests per model. Run with:
 *   npm run check:models
 */
import fs from 'node:fs';
import config from '../src/config/models.json';
import { OpenRouterModelClient } from '../src/lib/model-client';
import { buildAdvocatePrompt } from '../src/lib/prompts';
import { loadAdvocateProfile, loadChargeSheet } from '../src/lib/case-loader';
import { validateAdvocateOutput } from '../src/lib/validators/advocate-validator';

const STAGGER_MS = 3000;

function readKey(): string {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY;
  const line = fs.existsSync('.env.local')
    ? fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).find((l) => l.startsWith('OPENROUTER_API_KEY='))
    : undefined;
  const key = line?.slice('OPENROUTER_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
  if (!key) throw new Error('No OPENROUTER_API_KEY in the environment or .env.local');
  return key;
}

async function check(client: OpenRouterModelClient, model: string): Promise<{ ok: boolean; line: string }> {
  const chargeSheet = loadChargeSheet();
  const prompt = buildAdvocatePrompt(chargeSheet, loadAdvocateProfile('jon-snow'));
  const started = Date.now();
  const secs = () => ((Date.now() - started) / 1000).toFixed(1);
  try {
    const reply = await client.call({ role: 'jon-snow', model, prompt });
    const result = validateAdvocateOutput(reply.output, chargeSheet);
    return result.valid
      ? { ok: true, line: `PASS  ${model}  ${secs()} s  ${reply.tokensOut} tokens out` }
      : { ok: false, line: `FAIL  ${model}  ${secs()} s  format: ${result.errors.slice(0, 2).join('; ')}` };
  } catch (error) {
    const message = error instanceof Error ? (error.name === 'TimeoutError' ? 'timed out' : error.message) : String(error);
    return { ok: false, line: `FAIL  ${model}  ${secs()} s  ${message.slice(0, 140)}` };
  }
}

async function main() {
  const only = process.argv.slice(2);
  const client = new OpenRouterModelClient(readKey());
  const all = [...new Set(Object.values(config).flatMap((roles) => Object.values(roles)))];
  // Named models are checked as given, so candidates can be tried before they go into the config.
  const models = only.length ? only : all;
  console.log(`Checking ${models.length} models with the Jon Snow advocate prompt…\n`);

  const results = await Promise.all(
    models.map(async (model, i) => {
      await new Promise((r) => setTimeout(r, i * STAGGER_MS));
      return check(client, model);
    })
  );
  for (const r of results) console.log(r.line);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} of ${results.length} models gave a valid answer.`);
  process.exitCode = failed > 0 ? 1 : 0;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
