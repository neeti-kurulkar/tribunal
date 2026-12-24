import type { AdvocateOutput, CitedText, ChargeSheet, JudgeOutput, RoleOutcome, RunRecord } from '@/lib/types';
import { ADVOCATE_IDS, JUDGE_IDS, loadAdvocateProfile, loadJudgeProfile, roleName } from '@/lib/case-loader';

/**
 * The result of one run. The three rulings appear side by side, always in the
 * order A, B, C, with equal weight. Nothing on this page counts, combines or
 * summarises the verdicts (S6).
 */
export function RunResult({
  run,
  onRunAgain,
  onEdit,
  verdictSlot,
}: {
  run: RunRecord;
  onRunAgain?: () => void;
  onEdit?: () => void;
  verdictSlot?: React.ReactNode;
}) {
  const advocateFailed = ADVOCATE_IDS.some((id) => run.advocates[id]?.status === 'failed');

  return (
    <div className="stack">
      <section className="question">
        <p className="eyebrow">The question</p>
        <p>{run.chargeSheet.question}</p>
        <p className="muted small">
          Version {run.version}: {run.version === 1 ? 'one model played all seven roles' : 'seven models, one per role'}.
        </p>
      </section>

      {run.status === 'failed' && <FailureNotice run={run} advocateFailed={advocateFailed} />}

      {!advocateFailed && (
        <section aria-label="The rulings">
          <h2>The rulings</h2>
          <div className="rulings">
            {JUDGE_IDS.map((id) => (
              <Ruling key={id} outcome={run.judges[id]} roleId={id} chargeSheet={run.chargeSheet} />
            ))}
          </div>
        </section>
      )}

      {verdictSlot}

      <section className="card">
        <h2>The advocates’ arguments</h2>
        <div className="advocates">
          {ADVOCATE_IDS.map((id) => (
            <Argument key={id} outcome={run.advocates[id]} roleId={id} chargeSheet={run.chargeSheet} />
          ))}
        </div>
      </section>

      <RunDetails run={run} />

      {(onRunAgain || onEdit) && (
        <div className="actions">
          {onRunAgain && <button type="button" className="secondary" onClick={onRunAgain}>Run again</button>}
          {onEdit && <button type="button" className="link" onClick={onEdit}>Change the charge sheet or version</button>}
        </div>
      )}
    </div>
  );
}

function FailureNotice({ run, advocateFailed }: { run: RunRecord; advocateFailed: boolean }) {
  return (
    <div className="notice failed" role="alert">
      <strong>This run failed.</strong>{' '}
      {advocateFailed
        ? 'No judge was called, because every judge needs all four arguments.'
        : 'Not every judge gave a valid ruling, so this is not a complete panel. The rulings that did arrive are below.'}
      <ul>
        {run.failedRoles.map((id) => {
          const o = run.advocates[id] ?? run.judges[id];
          const why = o?.status === 'failed' ? o.errors[0] : undefined;
          return (
            <li key={id}>
              {o?.attempts
                ? `${roleName(id)} gave no valid answer after ${o.attempts} ${o.attempts === 1 ? 'try' : 'tries'}`
                : `${roleName(id)} could not run`}
              {why ? `: ${why}` : '.'}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Ruling({ outcome, roleId, chargeSheet }: { outcome?: RoleOutcome; roleId: string; chargeSheet: ChargeSheet }) {
  const profile = loadJudgeProfile(roleId);
  return (
    <article className="ruling">
      <header>
        <h3>{profile.name}</h3>
        <p className="muted small">{profile.basis}{outcome ? ` · ${outcome.model}` : ''}</p>
      </header>
      {outcome?.status === 'done' ? (
        <JudgeBody output={outcome.output as JudgeOutput} chargeSheet={chargeSheet} />
      ) : (
        <p className="no-ruling">No ruling. This judge failed to give a valid answer.</p>
      )}
    </article>
  );
}

function JudgeBody({ output, chargeSheet }: { output: JudgeOutput; chargeSheet: ChargeSheet }) {
  return (
    <>
      <p className="verdict">{output.verdict}</p>
      <Labelled label="Main principle">{output.principle}</Labelled>
      <Labelled label="Reasons">
        <Cited items={output.reasons} chargeSheet={chargeSheet} />
      </Labelled>
      <Labelled label="Strongest objection">{output.objection}</Labelled>
      <Labelled label="Answer to it">{output.answer}</Labelled>
      <Labelled label="What could flip this ruling">{output.doubt}</Labelled>
    </>
  );
}

function Argument({ outcome, roleId, chargeSheet }: { outcome?: RoleOutcome; roleId: string; chargeSheet: ChargeSheet }) {
  const profile = loadAdvocateProfile(roleId);
  const output = outcome?.status === 'done' ? (outcome.output as AdvocateOutput) : undefined;
  return (
    <details className="argument">
      <summary>
        <span className="argument-name">{profile.name}</span>{' '}
        <span className="muted small">{profile.side} · {profile.title}{outcome ? ` · ${outcome.model}` : ''}</span>
        {!output && <span className="state">Failed</span>}
      </summary>
      {output ? (
        <>
          <Labelled label="Position">{output.position}</Labelled>
          <Labelled label="Argument">
            <Cited items={output.points} chargeSheet={chargeSheet} />
          </Labelled>
          <Labelled label="Strongest point against">{output.strongestAgainst}</Labelled>
          <Labelled label="Answer to it">{output.answer}</Labelled>
          <Labelled label="Doubt">{output.doubt}</Labelled>
          <Labelled label="Closing">{output.closing}</Labelled>
        </>
      ) : (
        <p className="no-ruling">No argument. This advocate failed to give a valid answer.</p>
      )}
    </details>
  );
}

function Cited({ items, chargeSheet }: { items: CitedText[]; chargeSheet: ChargeSheet }) {
  const factText = (id: string) => chargeSheet.agreedFacts.find((f) => f.id === id)?.text ?? '';
  return (
    <ol className="cited">
      {items.map((item, i) => (
        <li key={i}>
          {item.text}{' '}
          {item.facts.map((f) => (
            <abbr key={f} className="fact" title={factText(f)}>{f}</abbr>
          ))}
        </li>
      ))}
    </ol>
  );
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="labelled">
      <p className="label">{label}</p>
      <div>{children}</div>
    </div>
  );
}

function RunDetails({ run }: { run: RunRecord }) {
  const tokens = run.callLog.reduce((n, c) => n + c.tokensIn + c.tokensOut, 0);
  const cost = run.callLog.reduce((n, c) => n + c.cost, 0);
  return (
    <details className="card run-details">
      <summary>Run details: models, tokens, cost and time</summary>
      <p className="muted small">
        {run.callLog.length} calls · {tokens.toLocaleString('en')} tokens · ${cost.toFixed(4)} · run {run.id}
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Role</th><th>Model</th><th>Try</th><th>Outcome</th><th>Tokens in</th><th>Tokens out</th><th>Cost</th><th>Time</th></tr>
          </thead>
          <tbody>
            {run.callLog.map((c, i) => (
              <tr key={i}>
                <td>{roleName(c.role)}</td>
                <td>{c.model}</td>
                <td>{c.attempt}</td>
                <td title={c.error}>{c.outcome === 'success' ? 'Valid' : 'Failed'}</td>
                <td>{c.tokensIn}</td>
                <td>{c.tokensOut}</td>
                <td>${c.cost.toFixed(4)}</td>
                <td>{(c.timeMs / 1000).toFixed(1)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
