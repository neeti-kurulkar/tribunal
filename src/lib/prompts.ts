import type {
  ChargeSheet,
  AdvocateProfile,
  JudgeProfile,
} from './types.js';

export function buildAdvocatePrompt(
  chargeSheet: ChargeSheet,
  instructions: unknown,
  profile: AdvocateProfile
): string {
  return [
    `You are ${profile.name} (${profile.id}), ${profile.role}.`,
    `Side: ${profile.side}`,
    `Task: ${profile.task}`,
    '',
    'Charge sheet:',
    JSON.stringify(chargeSheet, null, 2),
    '',
    'Instructions:',
    JSON.stringify(instructions, null, 2),
    '',
    'Your profile (use only this profile; do not consult other advocates):',
    JSON.stringify(profile, null, 2),
    '',
    'Return ONLY valid JSON with this schema:',
    JSON.stringify(
      {
        position: 'one sentence',
        points: [{ text: 'string', facts: ['F1'] }],
        strongestAgainst: 'string',
        answer: 'string',
        doubt: 'string',
        closing: 'string (<= 120 words)',
      },
      null,
      2
    ),
    '',
    'Rules: exactly 3 points, each citing at least one fact number from the charge sheet. Closing: 120 words or fewer. No field may be empty.',
  ].join('\n');
}

export function buildJudgePrompt(
  chargeSheet: ChargeSheet,
  instructions: unknown,
  profile: JudgeProfile,
  advocateArguments: Array<{ role: string; argument: string }>
): string {
  return [
    `You are ${profile.name} (${profile.id}). Basis: ${profile.basis}`,
    `Main focus: ${profile.mainFocus}`,
    '',
    'Charge sheet:',
    JSON.stringify(chargeSheet, null, 2),
    '',
    'Instructions:',
    JSON.stringify(instructions, null, 2),
    '',
    'Your profile (use only this profile; do not consult other judges):',
    JSON.stringify(profile, null, 2),
    '',
    'Advocate arguments:',
    JSON.stringify(advocateArguments, null, 2),
    '',
    'Return ONLY valid JSON with this schema:',
    JSON.stringify(
      {
        verdict: 'JUSTIFIED | NOT JUSTIFIED',
        principle: 'string',
        reasons: [{ text: 'string', facts: ['F2'] }],
        objection: 'string',
        answer: 'string',
        doubt: 'string',
      },
      null,
      2
    ),
    '',
    'Rules: verdict exactly JUSTIFIED or NOT JUSTIFIED. At least 2 reasons, each citing at least one fact number. No field may be empty.',
  ].join('\n');
}
