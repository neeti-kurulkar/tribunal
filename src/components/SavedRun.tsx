'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { RunRecord } from '@/lib/types';
import { browserRunStorage } from '@/lib/run-storage';
import { RunResult } from './RunResult';
import { VerdictForm } from './VerdictForm';

/** One saved run, read from this browser's storage, so it is still here after a reload (S9). */
export function SavedRun({ id }: { id: string }) {
  const router = useRouter();
  const [run, setRun] = useState<RunRecord | null | undefined>(undefined);

  useEffect(() => {
    setRun(browserRunStorage()?.get(id) ?? null);
  }, [id]);

  if (run === undefined) return <main className="page"><p className="muted">Loading the run…</p></main>;

  if (run === null) {
    return (
      <main className="page stack">
        <h1>Run not found</h1>
        <p>This run isn’t saved in this browser. Runs are kept only in the browser that made them.</p>
        <p><Link href="/">Start a new run</Link></p>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="masthead">
        <p className="eyebrow">
          <Link href="/">The Tribunal</Link> · Case {run.chargeSheet.caseId} ·{' '}
          {new Date(run.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
        <h1>{run.status === 'completed' ? 'The panel has ruled' : 'This run failed'}</h1>
      </header>
      <RunResult
        run={run}
        onRunAgain={() => router.push(`/?from=${encodeURIComponent(run.id)}&again=1`)}
        onEdit={() => router.push(`/?from=${encodeURIComponent(run.id)}`)}
        verdictSlot={
          <VerdictForm
            run={run}
            onRecord={(input) => {
              const result = browserRunStorage()?.recordVerdict(run.id, input);
              if (!result) return 'This browser does not allow saving.';
              if (!result.ok) return result.error;
              setRun(result.run);
              return undefined;
            }}
          />
        }
      />
      <div className="actions downloads">
        <button type="button" className="secondary" onClick={() => download(run)}>Download this run as JSON</button>
        <span className="muted small">The full record: charge sheet, every prompt, every answer and every call.</span>
      </div>
    </main>
  );
}

function download(run: RunRecord) {
  const blob = new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tribunal-run-${run.createdAt.slice(0, 10)}-${run.id.slice(0, 8)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
