import type { ChargeSheet, JudgeOutput } from '../types';
import { factIds } from '../case-loader';
import { checkCitedList, checkNonEmptyStrings, parseModelJson } from './parse';

export function validateJudgeOutput(
  output: unknown,
  chargeSheet: ChargeSheet
): { valid: boolean; errors: string[]; data?: JudgeOutput } {
  const parsed = parseModelJson(output);
  if (!parsed.ok) return { valid: false, errors: [parsed.error] };
  const obj = parsed.value;
  const errors: string[] = [];

  if (obj.verdict !== 'JUSTIFIED' && obj.verdict !== 'NOT JUSTIFIED') {
    errors.push('verdict must be exactly "JUSTIFIED" or "NOT JUSTIFIED"');
  }

  checkNonEmptyStrings(obj, ['principle', 'objection', 'answer', 'doubt'], errors);

  const reasons = obj.reasons;
  if (!Array.isArray(reasons) || reasons.length < 2) {
    errors.push('reasons must be an array of at least 2 items');
  } else {
    checkCitedList(reasons, 'reasons', factIds(chargeSheet), errors);
  }

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], data: obj as unknown as JudgeOutput };
}
