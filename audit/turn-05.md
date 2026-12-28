# Turn 5: real models, limits and deployment

- **Date:** 26 December 2026
- **Built with:** Claude Code (Claude Opus 5.5), directed by Neeti (spec D11)
- **Spec version:** 2. Criteria covered: S11, with S12 checked against real models.
- **Commit before the turn:** "Turn 4: runs saved in the browser…"

## What was built

- **Limit on runs:** each visitor gets 6 runs an hour, or 42 role requests, and the route answers 429 before calling a model. The count is kept in one server instance's memory, so on Vercel it slows misuse rather than stopping it. OpenRouter's daily free limit is the hard ceiling.
- **Clearer failures:** "today's free model limit has been reached" and "the free model is busy at its provider" are now told apart, using OpenRouter's own error details. A refused key is also named.
- **`npm run check:models`:** checks every configured model with the real Jon Snow prompt, through the app's own model client and format check. It makes one attempt per model, started 3 seconds apart.
- **S11 tests:** only the server route reads the key, no browser code touches it, and no key-like text is in the source.

## What the real models showed, and the fixes

| Finding | Cause | Fix |
|---|---|---|
| Nemotron Super and Lightning returned empty answers | The models spent all 2,000 tokens on hidden reasoning and were cut off before answering (checked: 2,000 reasoning tokens, finish reason "length") | Ask for low reasoning effort, allow 8,000 tokens, and say plainly when a model runs out of tokens |
| A reply that took about 50 seconds hit the 50-second limit | Free reasoning models are slow | 85 seconds per attempt; the route allows 300 seconds |
| Flint "returned an empty answer" at exactly 85.0 seconds | A bug: a timeout while the reply was still arriving was swallowed as an empty reply | Now reported as a timeout, with a test that fails on the old code |
| Gemma 4 (both sizes) and GLM 5.3 answered 429 | Rate-limited by their own providers (Google, Z.ai), not by the account: 11 of 50 daily requests were used at the time | The client waits 4 seconds and tries once more within the same attempt. Still failing at the time of writing |
| Nemotron 3 Ultra answered 404 | Listed as free but not served | Replaced |
| Flint did not answer within 140 seconds | Too slow for a request-based app | Not used |
| Scaledown Toolcall refused a request without tools | Built for tool calls only | Not used |

### Models that passed the real check on 26 December

- `nvidia/nemotron-3.5-super-vl:free`
- `nvidia/nemotron-3.5-lightning:free`
- `prime-intellect/intellect-4:free`
- `particle-ai/particle-1:free`
- `liquid/lfm-3-1.7b:free`
- `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`

Version 2's seventh seat (Daenerys) uses `google/gemma-4-31b-it:free`, which was rate-limited all afternoon.

## Real runs (local app, real models)

- **Version 1 (Nemotron 3.5 Super for all seven roles):** completed, with every role valid on the first try. The run took about 2.5 minutes and used about 22,000 tokens in and 25,000 out, at a cost of $0.
  - Judge A (Kant): NOT JUSTIFIED
  - Judge B (Mill): JUSTIFIED
  - Judge C (Arendt): NOT JUSTIFIED
  - Each judge's principle follows its own profile, and every reason cites existing facts. The result page showed the three rulings side by side, with no tally.
- **Version 2:** failed, as the spec requires. Daenerys (Gemma) was rate-limited upstream on both tries, so no judge was called, and the page named the role and the reason and blocked the user's verdict.

## Checks

- `npm run typecheck`: passed. `npm test`: 91 tests in 13 files passed.
- Faults put in on purpose, then removed:

| Fault put in | Tests that failed |
|---|---|
| The limit on runs turned off | 1 |
| The old swallowed-timeout code | 1 |

## Deployment

Neeti deployed the app on Vercel from the GitHub repository, with `OPENROUTER_API_KEY` set in Vercel's environment settings, not in the code: https://tribunal-gold-one.vercel.app/

Checked on the live app:

- The page loads with the current model setup.
- No key in the browser: the 8 scripts the page loads (605 KB) and the page itself contain no key-like text, no mention of `OPENROUTER_API_KEY` and no direct call to OpenRouter (S11).
- The server refuses bad requests with 400 and the reason: an unknown role, a charge sheet with empty fields, and broken JSON. It answered 400, not 503, so the key is set.
- **A real version 1 run completed:** all seven roles were valid on the first try, the slowest taking 66 seconds, and the whole run took about 2.5 minutes.
  - Judge A: NOT JUSTIFIED
  - Judge B: JUSTIFIED
  - Judge C: NOT JUSTIFIED
  - The verdict form was open on the result page.

## Recheck for version 2's seventh model, 27 December, 16:00

The free daily limit had reset (0 of 50 used). Each candidate got one attempt with the real Jon Snow prompt (`npm run check:models`):

| Model | Result |
|---|---|
| `google/gemma-4-31b-it:free` | 429, "temporarily rate-limited upstream" (Google) |
| `z-ai/glm-5.3:free` | 429, "temporarily rate-limited upstream" (Z.ai) |
| `google/gemma-4-26b-a4b-it:free` | 429, "temporarily rate-limited upstream" (Google) |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | 404, not served |

No other text model was on the free list that day. The new entries were aliases of Flint and GLM, or music models. The configuration is unchanged.

Retried the same evening (17:28 to 17:35): one immediate attempt at each of the three candidates, then six more spaced a minute apart, rotating through them. All nine answered 429, "temporarily rate-limited upstream".

## Not done yet

- A completed version 2 run with seven different models. This needs one more model that isn't rate-limited by its provider.
