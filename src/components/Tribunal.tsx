'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ChargeSheet, RunRecord, Version } from '@/lib/types';
import { loadChargeSheet } from '@/lib/case-loader';
import { runTribunal, type RoleState } from '@/lib/orchestrator';
import { callRoleOverHttp } from '@/lib/http-client';
import { browserRunStorage } from '@/lib/run-storage';
import { ChargeSheetForm } from './ChargeSheetForm';
import { Progress } from './Progress';
import { RunResult } from './RunResult';
import { PastRuns } from './PastRuns';

type Screen = { name: 'form'; key: number } | { name: 'running' } | { name: 'unsaved'; run: RunRecord };

export function Tribunal() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>({ name: 'form', key: 0 });
  const [chargeSheet, setChargeSheet] = useState<ChargeSheet>(loadChargeSheet);
  const [version, setVersion] = useState<Version>(1);
  const [states, setStates] = useState<Record<string, RoleState>>({});
  const startedAt = useRef(0);

  // "Change the charge sheet" on a saved run opens the form with that run's sheet and version.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const from = params.get('from');
    const run = from ? browserRunStorage()?.get(from) : undefined;
    if (run && params.get('again') === '1') {
      window.history.replaceState(null, '', '/');
      void start(run.chargeSheet, run.version);
    } else if (run) {
      setChargeSheet(run.chargeSheet);
      setVersion(run.version);
      setScreen({ name: 'form', key: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start(sheet: ChargeSheet, v: Version) {
    setChargeSheet(sheet);
    setVersion(v);
    setStates({});
    startedAt.current = Date.now();
    setScreen({ name: 'running' });
    window.scrollTo({ top: 0 });
    const run = await runTribunal({
      id: crypto.randomUUID(),
      version: v,
      chargeSheet: sheet,
      callRole: callRoleOverHttp,
      onProgress: (roleId, state) => setStates((s) => ({ ...s, [roleId]: state })),
    });
    if (browserRunStorage()?.save(run)) {
      router.push(`/runs/${run.id}`);
    } else {
      setScreen({ name: 'unsaved', run });
      window.scrollTo({ top: 0 });
    }
  }

  return (
    <main className="page">
      <header className="masthead">
        <p className="eyebrow">Case {chargeSheet.caseId}</p>
        <h1>The Tribunal</h1>
        {screen.name === 'form' && (
          <p className="lede">
            Four advocates argue the case and three judges each rule on it alone. You read their reasons side by side,
            then give your own verdict. The judges are never combined into one answer.
          </p>
        )}
      </header>

      {screen.name === 'form' && (
        <div className="stack">
          <ChargeSheetForm key={screen.key} initial={chargeSheet} initialVersion={version} onSubmit={start} />
          <PastRuns />
        </div>
      )}
      {screen.name === 'running' && <Progress states={states} version={version} startedAt={startedAt.current} />}
      {screen.name === 'unsaved' && (
        <div className="stack">
          <div className="notice failed" role="alert">
            This browser could not save the run, so it will be lost when you leave the page, and you can’t record your
            verdict on it.
          </div>
          <RunResult run={screen.run} onEdit={() => setScreen({ name: 'form', key: Date.now() })} />
        </div>
      )}
    </main>
  );
}
