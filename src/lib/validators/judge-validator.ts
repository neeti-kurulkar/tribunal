import type { ChargeSheet, JudgeOutput } from '../types.js';
import { factIds } from '../case-loader.js';

export function validateJudgeOutput(
  output: unknown,
  chargeSheet: ChargeSheet
): { valid: boolean; errors: string[]; data?: JudgeOutput } {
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

  const verdict = obj['verdict'];
  if (verdict !== 'JUSTIFIED' && verdict !== 'NOT JUSTIFIED') {
    errors.push('verdict must be exactly "JUSTIFIED" or "NOT JUSTIFIED"');
  }

  const requiredStringFields: string[] = [
    'principle',
    'objection',
    'answer',
    'doubt',
  ];
  for (const field of requiredStringFields) {
    const value = obj[field];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${field} must be a non-empty string`);
    }
  }

  const reasons = obj['reasons'];
  if (!Array.isArray(reasons) || reasons.length < 2) {
    errors.push('reasons must be an array of at least 2 items');
  } else {
    const ids = factIds(chargeSheet);
    reasons.forEach((r, i) => {
      if (!r || typeof r !== 'object') {
        errors.push(`reasons[${i}] must be an object`);
        return;
      }
      const reason = r as Record<string, unknown>;
      if (typeof reason.text !== 'string' || reason.text.trim() === '') {
        errors.push(`reasons[${i}].text must be a non-empty string`);
      }
      const facts = reason.facts;
      if (!Array.isArray(facts) || facts.length === 0) {
        errors.push(`reasons[${i}].facts must be a non-empty array`);
      } else {
        for (const f of facts) {
          if (typeof f !== 'string' || !ids.has(f)) {
            errors.push(
              `reasons[${i}].facts contains unknown fact id: ${String(f)}`
            );
          }
        }
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: obj as unknown as JudgeOutput,
  };
}
