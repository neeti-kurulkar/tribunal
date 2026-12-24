import fs from 'node:fs';
import path from 'node:path';
import type { ChargeSheet, AdvocateProfile, JudgeProfile } from './types.js';

const DATA_DIR = path.join(process.cwd(), 'data');

export function loadChargeSheet(): ChargeSheet {
  return JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'charge-sheet.json'), 'utf8')
  ) as ChargeSheet;
}

export function loadInstructions(): unknown {
  return JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'instructions.json'), 'utf8')
  );
}

export function loadAdvocateProfile(id: string): AdvocateProfile {
  return JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'advocates', `${id}.json`), 'utf8')
  ) as AdvocateProfile;
}

export function loadJudgeProfile(id: string): JudgeProfile {
  return JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'judges', `${id}.json`), 'utf8')
  ) as JudgeProfile;
}

export function factIds(chargeSheet: ChargeSheet): Set<string> {
  return new Set(chargeSheet.agreedFacts.map((f) => f.id));
}
