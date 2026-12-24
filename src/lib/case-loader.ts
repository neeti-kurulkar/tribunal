// The case files are imported, not read from disk, so they ship with the
// server build and can also prefill the charge sheet form in the browser.
import chargeSheetData from '../../data/charge-sheet.json';
import instructionsData from '../../data/instructions.json';
import jonSnow from '../../data/advocates/jon-snow.json';
import tyrionLannister from '../../data/advocates/tyrion-lannister.json';
import daenerysTargaryen from '../../data/advocates/daenerys-targaryen.json';
import greyWorm from '../../data/advocates/grey-worm.json';
import judgeA from '../../data/judges/judge-a.json';
import judgeB from '../../data/judges/judge-b.json';
import judgeC from '../../data/judges/judge-c.json';
import type { AdvocateProfile, ChargeSheet, JudgeProfile, RoleKind } from './types';

/** Panel order: defence, then prosecution; judges A, B, C. */
export const ADVOCATE_IDS = ['jon-snow', 'tyrion-lannister', 'daenerys-targaryen', 'grey-worm'] as const;
export const JUDGE_IDS = ['judge-a', 'judge-b', 'judge-c'] as const;
export const ROLE_IDS = [...ADVOCATE_IDS, ...JUDGE_IDS] as const;

const advocates: Record<string, AdvocateProfile> = {
  'jon-snow': jonSnow,
  'tyrion-lannister': tyrionLannister,
  'daenerys-targaryen': daenerysTargaryen,
  'grey-worm': greyWorm,
};

const judges: Record<string, JudgeProfile> = {
  'judge-a': judgeA,
  'judge-b': judgeB,
  'judge-c': judgeC,
};

export function roleKind(roleId: string): RoleKind | undefined {
  if (roleId in advocates) return 'advocate';
  if (roleId in judges) return 'judge';
  return undefined;
}

/** A fresh copy each time, so an edit in one place can't change another. */
export function loadChargeSheet(): ChargeSheet {
  return structuredClone(chargeSheetData) as ChargeSheet;
}

export function loadInstructions(): typeof instructionsData {
  return instructionsData;
}

export function loadAdvocateProfile(id: string): AdvocateProfile {
  const profile = advocates[id];
  if (!profile) throw new Error(`Unknown advocate: ${id}`);
  return profile;
}

export function loadJudgeProfile(id: string): JudgeProfile {
  const profile = judges[id];
  if (!profile) throw new Error(`Unknown judge: ${id}`);
  return profile;
}

export function roleName(roleId: string): string {
  return (advocates[roleId] ?? judges[roleId])?.name ?? roleId;
}

export function factIds(chargeSheet: ChargeSheet): Set<string> {
  return new Set(chargeSheet.agreedFacts.map((f) => f.id));
}
