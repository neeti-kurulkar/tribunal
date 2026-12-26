# Turn 4: saved runs and your verdict

- **Date:** 25 December 2026
- **Built with:** Claude Code (Claude Opus 5.5), directed by Neeti (spec D11)
- **Spec version:** 2. Criterion covered: S9, with S1 to S12 still passing. Decisions applied: D2 (the user records their own verdict), D5 (no verdict on a failed run) and D6 (runs saved in the browser).
- **Commit before the turn:** "Turn 3: Next.js app…"

## What was built

- **`src/lib/run-storage.ts`:** the one home for saved runs. It keeps the newest 25 runs in the browser's storage, newest first, each stored once. It reports full or blocked storage instead of pretending to save, and recovers from corrupted storage.
- **Your verdict:** recorded only on a completed run, only as JUSTIFIED or NOT JUSTIFIED, and only with a reason. You can change it later.
- **After a run:** it is saved, and the browser opens its own page at `/runs/<id>`, so a reload keeps it.
- **On each run's page:**
  - your verdict form, which starts with neither option chosen and gives both options the same look
  - a download of the full run as JSON
  - "Run again" with the same charge sheet and version
  - "Change the charge sheet or version"
- **Past runs list on the home page:** each line shows only the date, the version, and either your verdict or "Failed". It never shows the judges' verdicts, so it can't turn into a tally.

## Checks

- `npm run typecheck` and `npm run build`: passed.
- `npm test`: 79 tests in 11 files passed. S9 is new (9 tests).
- One new test failed on its first run. The fault was in the test: it compared the saved run with a second, separate run, whose timestamps differed. It now compares with the run that was saved.
- Checking the tests catch faults: two faults put in on purpose, then removed:

| Fault put in | Tests that failed |
|---|---|
| Recording a verdict on a failed run | 1 |
| JUSTIFIED preselected in the form | 1 |

### In the browser

Two runs made with the fake model were loaded into the local app's storage, as test data. Their text is marked "[from judge-a]" and similar.

- At 1280 px wide, the three rulings sit side by side in the order A, B, C.
- Submitting the verdict form empty showed "Choose JUSTIFIED or NOT JUSTIFIED."
- After recording NOT JUSTIFIED with a reason and reloading the page, the verdict, the reason and the time were all still shown.
- The failed run's page named Judge C and the reason, kept the other two rulings readable, and closed the verdict form.
- "Run again" reran the same version with the same sheet. With no key, that run failed, was saved, and opened on its own page.
- The test runs were removed from the browser's storage afterwards.

## Found and fixed during the browser check

- Judge C's longer name wrapped onto two lines and pushed its verdict lower than the other two. The headers now share a height on wide screens.
- A failed run told the user to run again but gave no button for it. "Run again" was added to saved runs.

## Not checked yet

- A run with real models, and deployment, come in turn 5.
