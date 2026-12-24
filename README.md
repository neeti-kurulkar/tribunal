# The Tribunal

A web app where four advocate agents and three judge agents examine whether Jon Snow was justified in killing Daenerys Targaryen. Shows each judge's verdict and reasons separately; the user makes the final judgment.

## Stack

- TypeScript, with Next.js and Vercel from turn 3
- Models via OpenRouter (free models only)
- Vitest for tests

## Install

```bash
npm install
```

## Run tests

```bash
npm test
```

## Typecheck

```bash
npm run typecheck
```

## Configuration

- `src/config/models.json`: the model for each role in each version. Version 1 uses one model for all seven roles; version 2 uses seven different models. Free OpenRouter models only.
- `OPENROUTER_API_KEY`: set in `.env.local`, which Git ignores (see `.env.example`). Tests don't need it, because they use a fake model.
- `src/lib/model-client.ts` is the only code that calls a model.

## How a run works

1. Four advocates run in parallel. Each gets the charge sheet and only its own profile.
2. If all four succeed, three judges run in parallel. Each gets the charge sheet, all four arguments and its own profile, and never another judge's ruling.
3. Each role gets one retry. A role that still fails marks the run Failed and is never shown as a verdict.

## Data

The case files in `data/` come from the course's Jon Snow case asset pack, unchanged. See `data/README.md`.

## Build record

`SPEC.md` section 9 lists the build turns, and `audit/` holds a record of each one.
