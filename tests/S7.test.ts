import { describe, it, expect } from 'vitest';
import { FakeModelClient } from '../src/lib/model-client.fake.js';
import { runAdvocate } from '../src/lib/run-advocate.js';
import { runJudge } from '../src/lib/run-judge.js';
import { loadChargeSheet, loadAdvocateProfile, loadJudgeProfile } from '../src/lib/case-loader.js';
import { store } from '../src/lib/store.js';
import models from '../src/config/models.json';

const chargeSheet = loadChargeSheet();

function freshRun(id: string) {
  store.createRun(id);
}

describe('S7 - advocate retry and failure (Jon Snow)', () => {
  it('marks run Failed and names the role after two invalid-JSON attempts', async () => {
    freshRun('s7-adv-json');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    expect(fake.callCount).toBe(0);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's7-adv-json',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('failed');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-adv-json');
    expect(run!.status).toBe('failed');
    expect(run!.failedRole).toBe('jon-snow');
    expect(run!.results['jon-snow']).toBeUndefined();
  });

  it('marks run Failed after two timeouts', async () => {
    freshRun('s7-adv-timeout');
    const fake = new FakeModelClient(['timeout', 'timeout']);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's7-adv-timeout',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('failed');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-adv-timeout');
    expect(run!.status).toBe('failed');
    expect(run!.failedRole).toBe('jon-snow');
  });

  it('marks run Failed after two empty replies', async () => {
    freshRun('s7-adv-empty');
    const fake = new FakeModelClient(['empty', 'empty']);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's7-adv-empty',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('failed');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-adv-empty');
    expect(run!.status).toBe('failed');
    expect(run!.failedRole).toBe('jon-snow');
  });

  it('marks run Failed after two wrong-content replies', async () => {
    freshRun('s7-adv-wrong');
    const fake = new FakeModelClient(['wrong-content', 'wrong-content']);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's7-adv-wrong',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('failed');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-adv-wrong');
    expect(run!.status).toBe('failed');
    expect(run!.failedRole).toBe('jon-snow');
  });

  it('logs every attempt including failed ones, with every field filled', async () => {
    freshRun('s7-adv-log');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const profile = loadAdvocateProfile('jon-snow');
    await runAdvocate({
      runId: 's7-adv-log',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    const run = store.getRun('s7-adv-log');
    expect(run!.callLog.length).toBe(2);
    for (const entry of run!.callLog) {
      expect(entry.role).toBe('jon-snow');
      expect(entry.model).toBe(models['jon-snow']);
      expect(entry.tokensIn).toBeGreaterThan(0);
      expect(entry.tokensOut).toBeGreaterThan(0);
      expect(entry.cost).toBe(0);
      expect(entry.timeMs).toBeGreaterThanOrEqual(0);
      expect(entry.outcome).toBe('failure');
      expect(entry.attempt).toBeGreaterThan(0);
      expect(entry.timestamp).toBeDefined();
    }
  });

  it('succeeds on the second attempt after the first fails', async () => {
    freshRun('s7-adv-retry');
    const fake = new FakeModelClient(['invalid-json', 'valid']);
    const profile = loadAdvocateProfile('jon-snow');
    const result = await runAdvocate({
      runId: 's7-adv-retry',
      chargeSheet,
      instructions: {},
      profile,
      modelClient: fake,
      model: models['jon-snow'],
    });
    expect(result.kind).toBe('success');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-adv-retry');
    expect(run!.status).toBe('running');
    expect(run!.results['jon-snow']).toBeDefined();
  });
});

describe('S7 - judge retry and failure (Judge A)', () => {
  it('marks run Failed and names the role after two invalid-JSON attempts', async () => {
    freshRun('s7-judge-json');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const profile = loadJudgeProfile('judge-a');
    const result = await runJudge({
      runId: 's7-judge-json',
      chargeSheet,
      instructions: {},
      profile,
      advocateArguments: [],
      modelClient: fake,
      model: models['judge-a'],
    });
    expect(result.kind).toBe('failed');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-judge-json');
    expect(run!.status).toBe('failed');
    expect(run!.failedRole).toBe('judge-a');
    expect(run!.results['judge-a']).toBeUndefined();
  });

  it.each<['timeout' | 'empty' | 'invalid-json' | 'wrong-content']>([
    ['timeout'],
    ['empty'],
    ['invalid-json'],
    ['wrong-content'],
  ])('marks run Failed after two %s attempts', async (outcome) => {
      freshRun(`s7-judge-${outcome}`);
      const fake = new FakeModelClient([outcome, outcome]);
      const profile = loadJudgeProfile('judge-a');
      const result = await runJudge({
        runId: `s7-judge-${outcome}`,
        chargeSheet,
        instructions: {},
        profile,
        advocateArguments: [],
        modelClient: fake,
        model: models['judge-a'],
      });
      expect(result.kind).toBe('failed');
      expect(fake.callCount).toBe(2);
      const run = store.getRun(`s7-judge-${outcome}`);
      expect(run!.status).toBe('failed');
      expect(run!.failedRole).toBe('judge-a');
    }
  );

  it('logs every failed attempt with every field filled', async () => {
    freshRun('s7-judge-log');
    const fake = new FakeModelClient(['invalid-json', 'invalid-json']);
    const profile = loadJudgeProfile('judge-a');
    await runJudge({
      runId: 's7-judge-log',
      chargeSheet,
      instructions: {},
      profile,
      advocateArguments: [],
      modelClient: fake,
      model: models['judge-a'],
    });
    const run = store.getRun('s7-judge-log');
    expect(run!.callLog.length).toBe(2);
    for (const entry of run!.callLog) {
      expect(entry.role).toBe('judge-a');
      expect(entry.model).toBe(models['judge-a']);
      expect(entry.tokensIn).toBeGreaterThan(0);
      expect(entry.tokensOut).toBeGreaterThan(0);
      expect(entry.cost).toBe(0);
      expect(entry.timeMs).toBeGreaterThanOrEqual(0);
      expect(entry.outcome).toBe('failure');
    }
  });

  it('succeeds on the second attempt after the first fails', async () => {
    freshRun('s7-judge-retry');
    const fake = new FakeModelClient(['invalid-json', 'valid']);
    const profile = loadJudgeProfile('judge-a');
    const result = await runJudge({
      runId: 's7-judge-retry',
      chargeSheet,
      instructions: {},
      profile,
      advocateArguments: [],
      modelClient: fake,
      model: models['judge-a'],
    });
    expect(result.kind).toBe('success');
    expect(fake.callCount).toBe(2);
    const run = store.getRun('s7-judge-retry');
    expect(run!.status).toBe('running');
    expect(run!.results['judge-a']).toBeDefined();
  });
});
