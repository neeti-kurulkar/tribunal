# The Tribunal

A web app where four advocate agents and three judge agents examine whether Jon Snow was justified in killing Daenerys Targaryen. Shows each judge's verdict and reasons separately; the user makes the final judgment.

**Live app:** https://tribunal-gold-one.vercel.app/

Two versions: in version 1 one model plays all seven roles; in version 2 each role is played by a different model.

## Stack

- Next.js 16, React 19, TypeScript, deployed on Vercel
- Models via OpenRouter: free models in version 1, cheap paid models in version 2 (spec D12)
- Vitest for tests

## Install

```bash
npm install
```

## Run the app

Put your OpenRouter key in `.env.local`, on a line `OPENROUTER_API_KEY=...`. Then:

```bash
npm run dev
```

Open http://localhost:3000. Without a key the app still opens, and every role fails with a message saying so.

## Check the models

```bash
npm run check:models
```

Sends the real Jon Snow prompt to every configured model, once each, and reports which replies pass the format check. Uses up to two free requests per model. Free models are often rate-limited by their providers, so a model that fails may work later.

## Run tests

```bash
npm test
```

## Typecheck

```bash
npm run typecheck
```

## Configuration

- `src/config/models.json`: the model for each role in each version. Version 1 uses one model for all seven roles; version 2 uses seven different models. Version 1's model is free; version 2's are paid, at about $0.004 a run (spec D12).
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
