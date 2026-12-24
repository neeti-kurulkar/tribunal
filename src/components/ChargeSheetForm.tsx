'use client';

import { useState } from 'react';
import type { ChargeSheet, Version } from '@/lib/types';
import { loadChargeSheet, ROLE_IDS, roleName } from '@/lib/case-loader';
import { checkChargeSheet, type ChargeSheetProblem } from '@/lib/charge-sheet-check';
import { modelFor } from '@/lib/models';

const FIELDS: Array<[keyof ChargeSheet, string, 'line' | 'text']> = [
  ['question', 'Question', 'text'],
  ['whatHappened', 'What happened', 'text'],
  ['defendant', 'Defendant', 'line'],
  ['deceased', 'Deceased', 'line'],
  ['allowedVerdicts', 'Allowed verdicts', 'line'],
  ['typeOfJudgment', 'Type of judgment', 'text'],
  ['source', 'Source', 'text'],
  ['noteToJudges', 'Note to the judges', 'text'],
  ['notAllowedAsEvidence', 'Not allowed as evidence', 'text'],
];

export function ChargeSheetForm({
  initial,
  initialVersion,
  onSubmit,
}: {
  initial: ChargeSheet;
  initialVersion: Version;
  onSubmit: (sheet: ChargeSheet, version: Version) => void;
}) {
  const [sheet, setSheet] = useState<ChargeSheet>(initial);
  const [version, setVersion] = useState<Version>(initialVersion);
  const [problems, setProblems] = useState<ChargeSheetProblem[]>([]);

  const problemFor = (field: string) => problems.find((p) => p.field === field)?.message;
  const set = <K extends keyof ChargeSheet>(key: K, value: ChargeSheet[K]) => setSheet((s) => ({ ...s, [key]: value }));
  const renumber = (facts: ChargeSheet['agreedFacts']) => facts.map((f, i) => ({ id: `F${i + 1}`, text: f.text }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = checkChargeSheet(sheet);
    if (!result.ok) {
      setProblems(result.problems);
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'center' }));
      return;
    }
    setProblems([]);
    onSubmit(result.chargeSheet, version);
  }

  const edited = JSON.stringify(sheet) !== JSON.stringify(loadChargeSheet());

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <section className="card">
        <h2>Choose a version</h2>
        <div className="versions" role="radiogroup" aria-label="Version">
          {([1, 2] as const).map((v) => (
            <label key={v} className={`version ${version === v ? 'chosen' : ''}`}>
              <input type="radio" name="version" checked={version === v} onChange={() => setVersion(v)} />
              <span className="version-title">
                {v === 1 ? 'Version 1: one model plays all seven roles' : 'Version 2: seven models, one per role'}
              </span>
              {v === 1 ? (
                <span className="muted small">{modelFor(1, 'jon-snow')}</span>
              ) : (
                <ul className="model-list small">
                  {ROLE_IDS.map((id) => (
                    <li key={id}>
                      <span>{roleName(id)}</span> <span className="muted">{modelFor(2, id)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </label>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>The charge sheet</h2>
          {edited && (
            <button type="button" className="link" onClick={() => { setSheet(loadChargeSheet()); setProblems([]); }}>
              Reset to the original
            </button>
          )}
        </div>
        <p className="muted">
          This is the case every advocate and judge receives. You can change it before the run. Advocates and judges
          cite the agreed facts by number.
        </p>

        {problems.length > 0 && (
          <div className="notice failed" role="alert">
            <strong>Fix {problems.length === 1 ? 'this' : 'these'} before running:</strong>
            <ul>{problems.map((p) => <li key={p.field + p.message}>{p.message}</li>)}</ul>
          </div>
        )}

        {FIELDS.map(([key, label, kind]) => (
          <Field key={key} label={label} error={problemFor(key)}>
            {kind === 'line' ? (
              <input value={sheet[key] as string} aria-invalid={!!problemFor(key)} onChange={(e) => set(key, e.target.value as never)} />
            ) : (
              <textarea rows={3} value={sheet[key] as string} aria-invalid={!!problemFor(key)} onChange={(e) => set(key, e.target.value as never)} />
            )}
          </Field>
        ))}

        <fieldset className="facts">
          <legend>Agreed facts</legend>
          {problemFor('agreedFacts') && <p className="field-error">{problemFor('agreedFacts')}</p>}
          {sheet.agreedFacts.map((fact, i) => (
            <div className="fact-row" key={i}>
              <span className="fact-id">{fact.id}</span>
              <textarea
                rows={2}
                aria-label={`Fact ${fact.id}`}
                aria-invalid={!!problemFor(`agreedFacts.${i}`)}
                value={fact.text}
                onChange={(e) => set('agreedFacts', sheet.agreedFacts.map((f, j) => (j === i ? { ...f, text: e.target.value } : f)))}
              />
              <button type="button" className="link" onClick={() => set('agreedFacts', renumber(sheet.agreedFacts.filter((_, j) => j !== i)))}>
                Remove
              </button>
              {problemFor(`agreedFacts.${i}`) && <p className="field-error">{problemFor(`agreedFacts.${i}`)}</p>}
            </div>
          ))}
          <button type="button" className="secondary" onClick={() => set('agreedFacts', renumber([...sheet.agreedFacts, { id: '', text: '' }]))}>
            Add a fact
          </button>
        </fieldset>

        <details className="more">
          <summary>Open questions and evidence rules</summary>
          {sheet.openQuestions.map((q, i) => (
            <Field key={i} label={q.name}>
              <textarea rows={2} value={q.text} onChange={(e) => set('openQuestions', sheet.openQuestions.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
            </Field>
          ))}
          {sheet.evidenceRules.map((rule, i) => (
            <Field key={i} label={`Evidence rule ${i + 1}`}>
              <textarea rows={2} value={rule} onChange={(e) => set('evidenceRules', sheet.evidenceRules.map((x, j) => (j === i ? e.target.value : x)))} />
            </Field>
          ))}
        </details>
      </section>

      <div className="actions">
        <button type="submit" className="primary">Run the Tribunal</button>
        <span className="muted small">Seven model calls. Free models can take a minute or two.</span>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
