import type { RunRecord, UserVerdict } from './types';

/** The part of the browser's localStorage this module needs, so tests can pass their own. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEY = 'tribunal:runs:v1';
/** The newest runs are kept, so the browser's storage can't fill up. */
export const MAX_SAVED_RUNS = 25;

/** The one home for saved runs (D6). Each run is stored whole, once, under its id. */
export class RunStorage {
  constructor(private store: KeyValueStore) {}

  list(): RunRecord[] {
    try {
      const parsed = JSON.parse(this.store.getItem(STORAGE_KEY) ?? '[]');
      return Array.isArray(parsed) ? (parsed as RunRecord[]) : [];
    } catch {
      return [];
    }
  }

  get(id: string): RunRecord | undefined {
    return this.list().find((r) => r.id === id);
  }

  /** Saves a run, newest first. Returns false if the browser refused, for example because storage is full. */
  save(run: RunRecord): boolean {
    const runs = [run, ...this.list().filter((r) => r.id !== run.id)].slice(0, MAX_SAVED_RUNS);
    try {
      this.store.setItem(STORAGE_KEY, JSON.stringify(runs));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Records the user's own verdict on a completed run. A failed run can't take
   * a verdict (D5), because its panel is incomplete.
   */
  recordVerdict(
    id: string,
    input: { verdict: unknown; reason: unknown },
    now: () => Date = () => new Date()
  ): { ok: true; run: RunRecord } | { ok: false; error: string } {
    const run = this.get(id);
    if (!run) return { ok: false, error: 'This run is not saved in this browser.' };
    if (run.status !== 'completed') {
      return { ok: false, error: 'This run failed, so its panel is incomplete. Run the Tribunal again to give your verdict.' };
    }
    if (input.verdict !== 'JUSTIFIED' && input.verdict !== 'NOT JUSTIFIED') {
      return { ok: false, error: 'Choose JUSTIFIED or NOT JUSTIFIED.' };
    }
    const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
    if (!reason) return { ok: false, error: 'Write a reason for your verdict.' };
    if (reason.length > 3000) return { ok: false, error: 'Keep your reason under 3,000 characters.' };

    const userVerdict: UserVerdict = { verdict: input.verdict, reason, recordedAt: now().toISOString() };
    const updated = { ...run, userVerdict };
    if (!this.save(updated)) return { ok: false, error: 'The browser could not save your verdict.' };
    return { ok: true, run: updated };
  }
}

/** The browser's storage, or none during server rendering. */
export function browserRunStorage(): RunStorage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return new RunStorage(window.localStorage);
  } catch {
    return undefined;
  }
}
