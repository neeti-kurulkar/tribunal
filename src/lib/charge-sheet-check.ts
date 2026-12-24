import type { ChargeSheet } from './types';

export const MAX_FIELD_CHARS = 2000;
export const MAX_FACTS = 30;
export const MAX_TOTAL_CHARS = 30_000;

const TEXT_FIELDS = [
  ['caseId', 'Case ID'],
  ['title', 'Title'],
  ['source', 'Source'],
  ['defendant', 'Defendant'],
  ['deceased', 'Deceased'],
  ['whatHappened', 'What happened'],
  ['question', 'Question'],
  ['allowedVerdicts', 'Allowed verdicts'],
  ['typeOfJudgment', 'Type of judgment'],
  ['noteToJudges', 'Note to the judges'],
  ['notAllowedAsEvidence', 'Not allowed as evidence'],
] as const;

export interface ChargeSheetProblem {
  field: string;
  message: string;
}

/**
 * Checks a submitted charge sheet before any model is called (S1).
 * Facts must be numbered F1, F2, … in order, so citations stay checkable.
 */
export function checkChargeSheet(input: unknown): { ok: true; chargeSheet: ChargeSheet } | { ok: false; problems: ChargeSheetProblem[] } {
  const problems: ChargeSheetProblem[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, problems: [{ field: 'chargeSheet', message: 'The charge sheet is missing.' }] };
  }
  const sheet = input as Record<string, unknown>;

  for (const [key, label] of TEXT_FIELDS) {
    const value = sheet[key];
    if (typeof value !== 'string' || value.trim() === '') {
      problems.push({ field: key, message: `${label} is empty.` });
    } else if (value.length > MAX_FIELD_CHARS) {
      problems.push({ field: key, message: `${label} is longer than ${MAX_FIELD_CHARS} characters.` });
    }
  }

  const facts = sheet.agreedFacts;
  if (!Array.isArray(facts) || facts.length === 0) {
    problems.push({ field: 'agreedFacts', message: 'Add at least one agreed fact.' });
  } else if (facts.length > MAX_FACTS) {
    problems.push({ field: 'agreedFacts', message: `Use at most ${MAX_FACTS} agreed facts.` });
  } else {
    facts.forEach((fact, i) => {
      const f = fact as Record<string, unknown> | null;
      const id = `F${i + 1}`;
      if (!f || f.id !== id) {
        problems.push({ field: `agreedFacts.${i}`, message: `Fact ${i + 1} must be numbered ${id}.` });
      } else if (typeof f.text !== 'string' || f.text.trim() === '') {
        problems.push({ field: `agreedFacts.${i}`, message: `Fact ${id} is empty.` });
      } else if (f.text.length > MAX_FIELD_CHARS) {
        problems.push({ field: `agreedFacts.${i}`, message: `Fact ${id} is longer than ${MAX_FIELD_CHARS} characters.` });
      }
    });
  }

  for (const key of ['openQuestions', 'evidenceRules'] as const) {
    if (!Array.isArray(sheet[key])) problems.push({ field: key, message: `${key} must be a list.` });
  }

  if (JSON.stringify(sheet).length > MAX_TOTAL_CHARS) {
    problems.push({ field: 'chargeSheet', message: `The charge sheet is longer than ${MAX_TOTAL_CHARS} characters in all.` });
  }

  if (problems.length > 0) return { ok: false, problems };

  // Keep only the known fields, so nothing extra reaches a prompt.
  const s = sheet as unknown as ChargeSheet;
  const clean: ChargeSheet = {
    caseId: s.caseId,
    title: s.title,
    source: s.source,
    defendant: s.defendant,
    deceased: s.deceased,
    whatHappened: s.whatHappened,
    question: s.question,
    allowedVerdicts: s.allowedVerdicts,
    typeOfJudgment: s.typeOfJudgment,
    agreedFacts: s.agreedFacts.map((f) => ({ id: f.id, text: f.text })),
    openQuestions: s.openQuestions.map((q) => ({ name: String(q?.name ?? ''), text: String(q?.text ?? '') })),
    noteToJudges: s.noteToJudges,
    evidenceRules: s.evidenceRules.map(String),
    notAllowedAsEvidence: s.notAllowedAsEvidence,
  };
  return { ok: true, chargeSheet: clean };
}
