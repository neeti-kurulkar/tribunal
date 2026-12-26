'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { RunRecord } from '@/lib/types';
import { browserRunStorage } from '@/lib/run-storage';

/**
 * Runs saved in this browser. Each line shows only the user's own verdict,
 * never the judges', so the list can't become a tally of rulings.
 */
export function PastRuns() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  useEffect(() => setRuns(browserRunStorage()?.list() ?? []), []);
  if (runs.length === 0) return null;

  return (
    <section className="card">
      <h2>Your past runs</h2>
      <p className="muted small">Saved in this browser only.</p>
      <ul className="past-runs">
        {runs.map((run) => (
          <li key={run.id}>
            <Link href={`/runs/${run.id}`}>
              {new Date(run.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
            </Link>
            <span className="muted small">Version {run.version}</span>
            <span className="small">
              {run.status === 'failed'
                ? 'Failed'
                : run.userVerdict
                  ? `Your verdict: ${run.userVerdict.verdict}`
                  : 'No verdict from you yet'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
