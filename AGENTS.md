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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
