# Turn 2: all seven roles and both versions

- **Date:** 24 December 2026
- **Built with:** Claude Code (Claude Opus 5.5), directed by Neeti. From this turn on, the instructor allowed Claude Code instead of OpenCode because OpenCode kept crashing (spec D11).
- **Spec version:** 2. Criteria covered: S2, S3, S4, S8, S10, S12, with S5 and S7 kept from turn 1.
- **Commit before the turn:** the baseline commit. Turn 1's code was not committed before this turn started, so this turn's commit also contains turn 1's code. Turn 1's OpenCode session is in `turn-01-session.json`.

## What changed in the requirements

The instructor asked for two versions: one model for all seven roles, and seven different models. The updated case pack was compared paragraph by paragraph with version 1.0: one paragraph was added ("Two versions") and nothing else changed. Neeti decided:

- the user picks the version before each run (D9)
- runs are saved in the browser, not Supabase (D6)
- each role is a separate server request, and the browser runs the sequence (D10)

## What was built

- One role runner (`src/lib/run-role.ts`) replaces turn 1's separate advocate and judge runners, which were near-copies. It also checks every request from the browser before any model call: the role, the version, the charge sheet, and, for a judge, all four advocate arguments.
- The run sequence (`src/lib/orchestrator.ts`): four advocates in parallel, then three judges in parallel, but only if all four advocates succeeded.
- A charge sheet check (`src/lib/charge-sheet-check.ts`), so the server never trusts the charge sheet the browser sends.
- Models per role and version in `src/config/models.json`. Version 2's seven models are a first choice and haven't been tried with real calls yet.
- Model calls now have a 50-second time limit, and failed attempts record why they failed.
- Case files are imported rather than read from disk, so they ship with the server build.

## Faults found in turn 1's code

- Its end-to-end runner called the judge even when the advocate had failed (breaks S8).
- One shared in-memory store across runs, which won't work with one request per role.
- No time limit on model calls.
- A reply wrapped in a ```json fence was rejected, though many models add one. Now exactly one fenced block is accepted; any other text around the JSON is still rejected.

## Checks

- `npm run typecheck`: passed.
- `npm test`: 55 tests in 8 files passed. Every turn 1 case in S5 and S7 was kept; S2, S3, S4, S8, S10 and S12 are new.
- Checking the tests catch faults: three faults were put in on purpose, one at a time, then removed:

| Fault put in | Tests that failed |
|---|---|
| Judges called after an advocate failed | 6 |
| A third attempt allowed | 12 |
| "PARTLY JUSTIFIED" accepted as a verdict | 1 |

## Not checked yet

- No real model has been called. The version 2 models still need a real check in turn 5.
- No web pages yet (turn 3).
