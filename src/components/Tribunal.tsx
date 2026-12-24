'use client';

import { useRef, useState } from 'react';
import type { ChargeSheet, RunRecord, Version } from '@/lib/types';
import { loadChargeSheet } from '@/lib/case-loader';
import { runTribunal, type RoleState } from '@/lib/orchestrator';
import { callRoleOverHttp } from '@/lib/http-client';
import { ChargeSheetForm } from './ChargeSheetForm';
import { Progress } from './Progress';
import { RunResult } from './RunResult';

type Screen = { name: 'form' } | { name: 'running' } | { name: 'result'; run: RunRecord };

export function Tribunal() {
  const [screen, setScreen] = useState<Screen>({ name: 'form' });
  const [chargeSheet, setChargeSheet] = useState<ChargeSheet>(loadChargeSheet);
  const [version, setVersion] = useState<Version>(1);
  const [states, setStates] = useState<Record<string, RoleState>>({});
  const startedAt = useRef(0);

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
    setScreen({ name: 'result', run });
    window.scrollTo({ top: 0 });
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
        <ChargeSheetForm initial={chargeSheet} initialVersion={version} onSubmit={start} />
      )}
      {screen.name === 'running' && <Progress states={states} version={version} startedAt={startedAt.current} />}
      {screen.name === 'result' && (
        <RunResult
          run={screen.run}
          onRunAgain={() => start(screen.run.chargeSheet, screen.run.version)}
          onEdit={() => setScreen({ name: 'form' })}
        />
      )}
    </main>
  );
}
