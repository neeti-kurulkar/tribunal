'use client';

import { useState } from 'react';
import type { RunRecord, UserVerdict } from '@/lib/types';

/**
 * The user's own verdict (D2). It starts with neither option chosen, and the
 * two options look the same, so the page doesn't lean either way.
 */
export function VerdictForm({
  run,
  onRecord,
}: {
  run: RunRecord;
  onRecord: (input: { verdict: UserVerdict['verdict'] | undefined; reason: string }) => string | undefined;
}) {
  const [verdict, setVerdict] = useState<UserVerdict['verdict'] | undefined>(run.userVerdict?.verdict);
  const [reason, setReason] = useState(run.userVerdict?.reason ?? '');
  const [editing, setEditing] = useState(!run.userVerdict);
  const [error, setError] = useState<string>();

  if (run.status !== 'completed') {
    return (
      <section className="card your-verdict">
        <h2>Your verdict</h2>
        <p className="muted">This run is incomplete, so it can’t take your verdict. Run the Tribunal again to give one.</p>
      </section>
    );
  }

  if (!editing && run.userVerdict) {
    return (
      <section className="card your-verdict">
        <h2>Your verdict</h2>
        <p className="verdict">{run.userVerdict.verdict}</p>
        <p>{run.userVerdict.reason}</p>
        <p className="muted small">
          Recorded {new Date(run.userVerdict.recordedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.{' '}
          <button type="button" className="link" onClick={() => setEditing(true)}>Change it</button>
        </p>
      </section>
    );
  }

  return (
    <form
      className="card your-verdict"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = onRecord({ verdict, reason });
        setError(problem);
        if (!problem) setEditing(false);
      }}
    >
      <h2>Your verdict</h2>
      <p className="muted">
        The judges have given their reasons. The final judgment is yours: was Jon Snow justified?
      </p>
      <div className="choices" role="radiogroup" aria-label="Your verdict">
        {(['JUSTIFIED', 'NOT JUSTIFIED'] as const).map((v) => (
          <label key={v} className={`choice ${verdict === v ? 'chosen' : ''}`}>
            <input type="radio" name="your-verdict" value={v} checked={verdict === v} onChange={() => setVerdict(v)} />
            {v}
          </label>
        ))}
      </div>
      <label className="field">
        <span className="field-label">Your reason</span>
        <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!error && !reason.trim()} />
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="primary">Record my verdict</button>
      </div>
    </form>
  );
}
