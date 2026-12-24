# The Tribunal

A web app where four advocate agents and three judge agents examine whether Jon Snow was justified in killing Daenerys Targaryen. Shows each judge's verdict and reasons separately; the user makes the final judgment.

## Stack

- Next.js, TypeScript, Vercel (planned)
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

- `src/config/models.json` — per-role model setting (free OpenRouter models), read at run time.
- `OPENROUTER_API_KEY` — set in `.env` (never committed; see `.env.example`). Not required for tests, which use a fake model client.
- Model calls go through `src/lib/model-client.ts` using `fetch` to OpenRouter; no SDK.

## Data

Case files in `data/` are read-only and come from the course's Jon Snow case asset pack. They are never reworded or copied into code.

## Build turns

See `SPEC.md` section 9. This repository is at turn 1: case loading, both validators, model client with a fake version, one advocate (Jon Snow) and one judge (Judge A) end to end. Turn 1 done when S5 and S7 tests pass for those two roles.
