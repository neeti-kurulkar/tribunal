import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RunStorage, STORAGE_KEY, MAX_SAVED_RUNS, type KeyValueStore } from '../src/lib/run-storage';
import { VerdictForm } from '../src/components/VerdictForm';
import { runWithFake } from './helpers';
import type { RunRecord } from '../src/lib/types';

/** Stands in for localStorage. A "reload" is a new RunStorage on the same store. */
class MemoryStore implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const completedRun = async (id = 'run-1') => ({ ...(await runWithFake(['valid'])).run, id });
const failedRun = async () => ({ ...(await runWithFake((r) => (r === 'judge-a' ? 'empty' : 'valid'))).run, id: 'failed-1' });

describe('S9 - the user records a verdict, and it survives a reload', () => {
  it('saves the verdict and reason, and they are still there after a reload', async () => {
    const store = new MemoryStore();
    const original = await completedRun();
    new RunStorage(store).save(original);
    const result = new RunStorage(store).recordVerdict(
      'run-1',
      { verdict: 'NOT JUSTIFIED', reason: '  No trial, and other options were untried.  ' },
      () => new Date('2026-12-25T10:00:00Z')
    );
    expect(result.ok).toBe(true);

    const reloaded = new RunStorage(store).get('run-1')!;
    expect(reloaded.userVerdict).toEqual({
      verdict: 'NOT JUSTIFIED',
      reason: 'No trial, and other options were untried.',
      recordedAt: '2026-12-25T10:00:00.000Z',
    });
    // The rest of the run is unchanged.
    expect({ ...reloaded, userVerdict: undefined }).toEqual(JSON.parse(JSON.stringify(original)));
  });

  it('accepts only the two verdicts, and needs a reason', async () => {
    const storage = new RunStorage(new MemoryStore());
    storage.save(await completedRun());
    expect(storage.recordVerdict('run-1', { verdict: 'PARTLY JUSTIFIED', reason: 'x' }).ok).toBe(false);
    expect(storage.recordVerdict('run-1', { verdict: undefined, reason: 'x' }).ok).toBe(false);
    expect(storage.recordVerdict('run-1', { verdict: 'JUSTIFIED', reason: '   ' }).ok).toBe(false);
    expect(storage.get('run-1')!.userVerdict).toBeUndefined();
  });

  it('refuses a verdict on a failed run (D5)', async () => {
    const storage = new RunStorage(new MemoryStore());
    storage.save(await failedRun());
    const result = storage.recordVerdict('failed-1', { verdict: 'JUSTIFIED', reason: 'x' });
    expect(result.ok).toBe(false);
    expect(storage.get('failed-1')!.userVerdict).toBeUndefined();
  });

  it('can change the verdict later', async () => {
    const storage = new RunStorage(new MemoryStore());
    storage.save(await completedRun());
    storage.recordVerdict('run-1', { verdict: 'JUSTIFIED', reason: 'first' });
    storage.recordVerdict('run-1', { verdict: 'NOT JUSTIFIED', reason: 'second' });
    expect(storage.get('run-1')!.userVerdict).toMatchObject({ verdict: 'NOT JUSTIFIED', reason: 'second' });
    expect(storage.list()).toHaveLength(1);
  });

  it('the verdict form starts with neither option chosen', async () => {
    const html = renderToStaticMarkup(<VerdictForm run={await completedRun()} onRecord={() => undefined} />);
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).not.toMatch(/checked/);
    expect(html).not.toContain('chosen');
  });

  it('the verdict form is closed on a failed run', async () => {
    const html = renderToStaticMarkup(<VerdictForm run={await failedRun()} onRecord={() => undefined} />);
    expect(html).not.toContain('type="radio"');
    expect(html).toContain('can’t take your verdict');
  });

  it('keeps the newest runs, newest first, each stored once', async () => {
    const store = new MemoryStore();
    const storage = new RunStorage(store);
    const base = await completedRun();
    for (let i = 0; i < MAX_SAVED_RUNS + 3; i++) storage.save({ ...base, id: `r${i}` } as RunRecord);
    storage.save({ ...base, id: 'r5' } as RunRecord);
    const ids = storage.list().map((r) => r.id);
    expect(ids).toHaveLength(MAX_SAVED_RUNS);
    expect(ids[0]).toBe('r5');
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('survives corrupted storage instead of crashing', () => {
    const store = new MemoryStore();
    store.setItem(STORAGE_KEY, '{broken');
    expect(new RunStorage(store).list()).toEqual([]);
  });

  it('reports a full or blocked storage instead of pretending to save', async () => {
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(new RunStorage(full).save(await completedRun())).toBe(false);
  });
});
