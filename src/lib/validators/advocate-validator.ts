import type { AdvocateOutput, ChargeSheet } from '../types';
import { factIds } from '../case-loader';
import { checkCitedList, checkNonEmptyStrings, parseModelJson } from './parse';

export const MAX_CLOSING_WORDS = 120;

export function validateAdvocateOutput(
  output: unknown,
  chargeSheet: ChargeSheet
): { valid: boolean; errors: string[]; data?: AdvocateOutput } {
  const parsed = parseModelJson(output);
  if (!parsed.ok) return { valid: false, errors: [parsed.error] };
  const obj = parsed.value;
  const errors: string[] = [];

  checkNonEmptyStrings(obj, ['position', 'strongestAgainst', 'answer', 'doubt', 'closing'], errors);

  const points = obj.points;
  if (!Array.isArray(points) || points.length !== 3) {
    errors.push('points must be an array of exactly 3 items');
  } else {
    checkCitedList(points, 'points', factIds(chargeSheet), errors);
  }

  if (typeof obj.closing === 'string') {
    const words = obj.closing.trim().split(/\s+/).filter((w) => w.length > 0);
    if (words.length > MAX_CLOSING_WORDS) {
      errors.push(`closing has ${words.length} words (max ${MAX_CLOSING_WORDS})`);
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], data: obj as unknown as AdvocateOutput };
}
