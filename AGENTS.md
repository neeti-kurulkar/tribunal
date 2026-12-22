# The Tribunal

A web app where four advocate agents and three judge agents examine whether Jon Snow was justified in killing Daenerys Targaryen. It shows three separate verdicts. The user makes the final judgment.

`SPEC.md` says what to build. Read it before planning. `LESSONS.md` holds corrections from earlier turns and loads automatically.

## Rules that must never break

1. Never combine, count, average or summarise the verdicts.
2. Never show a failed or malformed output as a verdict. There is no default verdict.
3. Never put one judge's ruling into another judge's prompt.
4. Call models only through the one model client, on the server.
5. Never write a key or secret into a file that Git tracks.

## Stack

Next.js, TypeScript, Vercel. Models through OpenRouter. The key is in `OPENROUTER_API_KEY`.

## Code

- Profiles and the charge sheet are data files. Don't reword them, and don't copy their text into code.
- Look for an existing home before creating a new store, helper or type.
- Keep it simple. Don't add features, controls or dependencies the spec doesn't ask for.

## Tests

- Write tests from the success criteria in `SPEC.md`, and name them after the criterion, such as `S7`.
- Use the fake model client. Tests never call a real model.
- If a test fails, fix the code. Don't weaken the test. If the test looks wrong, stop and say so.

## How we work

- Plan first: list the files you'll change and what you're assuming, then wait for approval.
- Work on one build turn at a time, from section 9 of the spec.
- If the spec is unclear or seems wrong, ask. Don't guess.
- When done, report what you ran, what passed, what failed and what you didn't check.
- Never commit or push. The engineer does that.
- When corrected, add the rule it implies to `LESSONS.md` in one line.
