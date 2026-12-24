import type { AdvocateOutput, ChargeSheet } from '../types.js';
import { factIds } from '../case-loader.js';

export function validateAdvocateOutput(
  output: unknown,
  chargeSheet: ChargeSheet
): { valid: boolean; errors: string[]; data?: AdvocateOutput } {
  const errors: string[] = [];

  let parsed: unknown;
  if (typeof output === 'string') {
    try {
      parsed = JSON.parse(output);
    } catch {
      return { valid: false, errors: ['output is not valid JSON'] };
    }
  } else {
    parsed = output;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, errors: ['output must be a JSON object'] };
  }

  const obj = parsed as Record<string, unknown>;

  const requiredStringFields: string[] = [
    'position',
    'strongestAgainst',
    'answer',
    'doubt',
    'closing',
  ];
  for (const field of requiredStringFields) {
    const value = obj[field];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${field} must be a non-empty string`);
    }
  }

  // points: exactly 3
  const points = obj['points'];
  if (!Array.isArray(points) || points.length !== 3) {
    errors.push('points must be an array of exactly 3 items');
  } else {
    const ids = factIds(chargeSheet);
    points.forEach((p, i) => {
      if (!p || typeof p !== 'object') {
        errors.push(`points[${i}] must be an object`);
        return;
      }
      const pt = p as Record<string, unknown>;
      if (typeof pt.text !== 'string' || pt.text.trim() === '') {
        errors.push(`points[${i}].text must be a non-empty string`);
      }
      const facts = pt.facts;
      if (!Array.isArray(facts) || facts.length === 0) {
        errors.push(`points[${i}].facts must be a non-empty array`);
      } else {
        for (const f of facts) {
          if (typeof f !== 'string' || !ids.has(f)) {
            errors.push(
              `points[${i}].facts contains unknown fact id: ${String(f)}`
            );
          }
        }
      }
    });
  }

  // closing word count (split on whitespace)
  if (typeof obj.closing === 'string') {
    const words = obj.closing
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);
    if (words.length > 120) {
      errors.push(`closing has ${words.length} words (max 120)`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: obj as unknown as AdvocateOutput,
  };
}
