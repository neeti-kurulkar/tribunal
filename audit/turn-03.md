# Turn 3: the web app

- **Date:** 25 December 2026
- **Built with:** Claude Code (Claude Opus 5.5), directed by Neeti (spec D11)
- **Spec version:** 2. Criteria covered: S1 and S6, with S2 to S12 still passing.
- **Commit before the turn:** "Turn 2: all seven roles, both versions…"

## What was built

- Next.js 16 with React 19, in `src/app`.
- `POST /api/role` runs one role per request (D10). It is the only place that reads `OPENROUTER_API_KEY`. It answers:
  - 400 with the reason for a bad request
  - 413 for an oversized request
  - 503 when the server has no key
  - in each case, without calling a model
- **Charge sheet form:** prefilled with TRB-JS-001, with every field editable. Facts can be added or removed and are renumbered F1, F2, … automatically. "Reset to the original" undoes changes, and the version picker shows the model for each role.
- **Progress view:** each of the seven roles shows Waiting, Working, Done, Failed or Not called.
- **Result view:**
  - The question comes first, then the three rulings side by side, in the order A, B, C.
  - Every cited fact shows its text on hover.
  - Each judge's objection and doubt are shown, and the advocates' arguments are one click away.
  - The run details list every call: model, tokens, cost and time.
- A failed run says which roles failed and why. A failed judge shows "No ruling" in its place, and the other rulings stay readable (D5).

## Checks

- `npm run typecheck` and `npm run build`: passed.
- `npm test`: 70 tests in 10 files passed. S1 and S6 are new:
  - **S1:** the route returns 400 with no network call for a bad sheet.
  - **S6:** the rulings are shown in the order A, B, C, exactly three verdicts appear, both verdicts have the same style, and nothing counts or combines them.
- Checking the tests catch faults: two faults put in on purpose, then removed:

| Fault put in | Tests that failed |
|---|---|
| A "2 of 3 judges found it justified" line on the result page | 1 |
| The server skipping the charge sheet check | 2 |

- **In the browser** (phone width): emptying the Question field and submitting showed "Question is empty." at the top and on the field, with no request sent. Running without a key showed every advocate as "could not run" with the reason, no judges called, and no verdict anywhere.

## Found and fixed during the browser check

- A role refused by the server said "gave no valid answer after 0 tries". It now says "could not run".
- That role's model showed as "unknown". It now shows the configured model.

## Not checked yet

- A run with real models, and the layout of real rulings on a wide screen. Both need the OpenRouter key, and come in turn 5.
- The user's own verdict and saved runs come in turn 4.
