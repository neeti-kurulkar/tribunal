# Turn 6: version 2 on paid models

- **Date:** 28 December 2026
- **Built with:** Claude Code (Claude Opus 5.5), directed by Neeti (spec D11)
- **Spec version:** 2. Decision added: D12. Criteria covered: S12 (version 2 with seven different models), with S7 strengthened.
- **Commit before the turn:** the turn 5 deploy record

## Why

Version 2 needs seven different models. Only six free models worked reliably: Gemma 4 and GLM 5.3 were rate-limited by their providers on every try from 26 to 28 December (see turn 5). Neeti asked the instructor, who provided an OpenRouter key with a one-off $5 limit. The key is kept in `.env.local` and Vercel's environment settings only.

## Decision D12

1. Neeti first put a paid Gemma 4 31B in the Daenerys seat only, keeping the other six free.
2. A real version 2 run then failed anyway:
   - Judge A (free Nemotron Lightning) timed out twice on the larger judge prompt.
   - Judge B (free Intellect-4) was rate-limited twice.
   - Two free advocates needed a second try.
3. Offered the choice, Neeti chose to make all seven version 2 seats paid. Version 1 stays free.

### Version 2 models

Every model was checked with the real advocate prompt before it went in.

| Seat | Model | Check |
|---|---|---|
| Jon Snow | `thinkingmachines/inkling-2-mini` | Passed in 4 s |
| Tyrion Lannister | `mistralai/mistral-nemo` | Passed in 4 s |
| Daenerys Targaryen | `google/gemma-4-31b-it` | Passed in 25 s and 61 s |
| Grey Worm | `amazon/nova-micro-v1` | Passed in 2 s |
| Judge A | `deepseek/deepseek-v4.1-flash-1214` | Passed in 17 s |
| Judge B | `upstage/solar-mini-4-5` | Passed in 14 s |
| Judge C | `openai/gpt-oss-120b` | Passed in 2 s |

Also checked and not used:

- `qwen/qwen3.7-flash`: left a field out on its first check, and was slow (43 to 52 s)
- `tencent/hy4-flash`: timed out at 85 s

## What changed in the code

- `src/config/models.json`: version 2's seven paid models.
- **Prompt:** the advocate's closing now asks for "about 90 words, and never more than 120". The 120-word limit in the case pack is unchanged.
  - Why: in a real run, Jon Snow's model wrote closings of 126 and 125 words, the format check correctly rejected both, and the run failed. Aiming lower keeps small models inside the limit.
- **Retry with the reason:** when a reply is rejected for its format, the second try tells the model why, for example "closing has 126 words (max 120)".
  - A timeout or provider error is not passed back, since it isn't about the answer.
  - The model only sees its own reply's faults, so roles stay separate.
  - The saved prompt is still the role's own prompt.
- **Spec:** D12 added, and the section 6 note on models updated.
- **S12 test:** version 1 uses only free models, and version 2 uses only paid ones. It replaces the free-only test.
- **Two new S7 tests:** the retry carries the reason for a format fault, and does not repeat a timeout.

## Checks

- `npm run typecheck`: passed. `npm test`: 94 tests passed.
- **Real version 2 run, local app, paid models:**
  - Completed, with all seven roles valid on the first try and seven different models.
  - About 80 seconds; total cost $0.0027.
  - Judge A, Judge B and Judge C each ruled NOT JUSTIFIED, each from its own principle.
- **Spending:** about $0.01 of the $5 used, across all checks and runs.

## Live

Neeti put the instructor's key in Vercel's environment settings and redeployed. On https://tribunal-gold-one.vercel.app/ (29 December):

- The page lists version 2's seven paid models.
- **A real version 2 run completed:**
  - All seven roles were valid on the first try, using seven different models.
  - About 75 seconds; total cost $0.0033.
  - Judge A: NOT JUSTIFIED
  - Judge B: JUSTIFIED
  - Judge C: NOT JUSTIFIED
  - The verdict form was open.

Both versions have now completed real runs on the live app: version 1 on 26 December (turn 5), and version 2 here.
