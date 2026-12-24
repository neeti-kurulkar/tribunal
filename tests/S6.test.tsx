import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { RunResult } from '../src/components/RunResult';
import { runWithFake } from './helpers';

const render = (run: Parameters<typeof RunResult>[0]['run']) => renderToStaticMarkup(<RunResult run={run} />);

// Words or patterns that would count, combine or summarise the verdicts.
const COMBINING = /majority|unanimous|consensus|overall verdict|final verdict|split decision|\b[0-3]\s*(of|out of|\/)\s*3\b|\b[0-3]\s+(judges?|verdicts?)\b|verdicts?:\s*\d/i;

describe('S6 - the rulings are shown separately and never combined', () => {
  it('shows the three rulings in the order A, B, C', async () => {
    const { run } = await runWithFake(['valid']);
    const html = render(run);
    const a = html.indexOf('Judge A — Duty and Right');
    const b = html.indexOf('Judge B — Harm and Liberty');
    const c = html.indexOf('Judge C — Power and Responsibility');
    expect(a).toBeGreaterThan(-1);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });

  it('shows exactly three verdicts, one in each ruling, and nothing that counts or combines them', async () => {
    // Make the judges disagree, so any counting would have something to say.
    const { run } = await runWithFake(['valid']);
    (run.judges['judge-b'] as { output: { verdict: string } }).output.verdict = 'NOT JUSTIFIED';
    const html = render(run);
    expect(html.match(/class="verdict"/g)).toHaveLength(3);
    expect(html.match(/class="ruling"/g)).toHaveLength(3);
    expect(html).not.toMatch(COMBINING);
  });

  it('gives both verdicts the same style, with no colour that suggests a right answer', async () => {
    const { run } = await runWithFake(['valid']);
    (run.judges['judge-c'] as { output: { verdict: string } }).output.verdict = 'NOT JUSTIFIED';
    const verdicts = render(run).match(/<p class="[^"]*verdict[^"]*">[^<]*<\/p>/g)!;
    expect(new Set(verdicts.map((v) => v.replace(/>[^<]*</, '><')))).toEqual(new Set(['<p class="verdict"></p>']));
    const css = fs.readFileSync('src/app/globals.css', 'utf8');
    expect(css).not.toMatch(/\.verdict[^{]*\{[^}]*(green|red|#0f0|#f00)/i);
  });

  it('lays the rulings side by side on wide screens and stacked on phones', () => {
    const css = fs.readFileSync('src/app/globals.css', 'utf8');
    expect(css).toMatch(/\.rulings\s*\{[^}]*grid-template-columns:\s*1fr;/);
    expect(css).toMatch(/@media \(min-width: 900px\)\s*\{\s*\.rulings\s*\{\s*grid-template-columns:\s*repeat\(3, 1fr\)/);
  });

  it('a failed judge shows as a failure with no verdict, and the others stay readable (S7, D5)', async () => {
    const { run } = await runWithFake((role) => (role === 'judge-b' ? 'wrong-content' : 'valid'));
    const html = render(run);
    expect(html).toContain('This run failed.');
    expect(html).toContain('No ruling. This judge failed to give a valid answer.');
    expect(html.match(/class="verdict"/g)).toHaveLength(2);
    expect(html).not.toContain('PARTLY JUSTIFIED');
  });

  it('when an advocate failed, no rulings section appears at all (S8)', async () => {
    const { run } = await runWithFake((role) => (role === 'tyrion-lannister' ? 'empty' : 'valid'));
    const html = render(run);
    expect(html).toContain('No judge was called');
    expect(html).not.toContain('class="verdict"');
    expect(html).not.toContain('The rulings');
  });
});
