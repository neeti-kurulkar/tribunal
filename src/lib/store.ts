import type { CallLogEntry, RoleResult, Run } from './types.js';

export class RunStore {
  private runs = new Map<string, Run>();

  createRun(id: string): Run {
    const run: Run = {
      id,
      status: 'running',
      results: {},
      callLog: [],
    };
    this.runs.set(id, run);
    return run;
  }

  getRun(id: string): Run | undefined {
    return this.runs.get(id);
  }

  addCallLogEntry(runId: string, entry: CallLogEntry): void {
    const run = this.runs.get(runId);
    if (run) run.callLog.push(entry);
  }

  setResult(runId: string, role: string, result: RoleResult): void {
    const run = this.runs.get(runId);
    if (run) run.results[role] = result;
  }

  markFailed(runId: string, role: string): void {
    const run = this.runs.get(runId);
    if (run) {
      run.status = 'failed';
      run.failedRole = role;
    }
  }

  completeRun(runId: string): void {
    const run = this.runs.get(runId);
    if (run) run.status = 'completed';
  }
}

export const store = new RunStore();
