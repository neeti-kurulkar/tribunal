'use client';

import { useEffect, useState } from 'react';
import type { Version } from '@/lib/types';
import type { RoleState } from '@/lib/orchestrator';
import { ADVOCATE_IDS, JUDGE_IDS, roleName } from '@/lib/case-loader';
import { modelFor } from '@/lib/models';

const LABELS: Record<RoleState, string> = {
  waiting: 'Waiting',
  working: 'Working…',
  done: 'Done',
  failed: 'Failed',
  skipped: 'Not called',
};

export function Progress({ states, version, startedAt }: { states: Record<string, RoleState>; version: Version; startedAt: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  const group = (title: string, ids: readonly string[], note: string) => (
    <section className="card">
      <h2>{title}</h2>
      <p className="muted small">{note}</p>
      <ul className="progress">
        {ids.map((id) => {
          const state = states[id] ?? 'waiting';
          return (
            <li key={id} className={`state-${state}`}>
              <span>{roleName(id)}</span>
              <span className="muted small">{modelFor(version, id)}</span>
              <span className="state">{LABELS[state]}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="stack" aria-live="polite">
      <p className="lede">Running version {version}. {seconds} seconds so far.</p>
      {group('Advocates', ADVOCATE_IDS, 'All four argue at the same time, each from their own profile.')}
      {group('Judges', JUDGE_IDS, 'The judges start once all four arguments are in. Each rules alone.')}
    </div>
  );
}
