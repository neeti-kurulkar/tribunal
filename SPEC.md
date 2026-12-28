# The Tribunal: specification

Case TRB-JS-001 · Version 2 · 24 December 2026 · Final due 29 December 2026, 23:55

## 1. Goal and reason

**Goal.** A web app that puts one hard decision, whether Jon Snow was justified in killing Daenerys Targaryen, before four advocates and three judges, and shows each judge's verdict and reasons separately.

**Reason.** A single tidy verdict teaches people to accept what the machine says. Three reasoned verdicts that may conflict leave the user to decide. Every choice below follows from this, so where the spec is silent, choose what keeps the judgment with the user.

**User.** An undecided viewer. They know the story, have no fixed answer, and want to weigh the case before giving their own verdict. They are not expected to know Kant, Mill or Arendt.

**Also affected.** The teacher, who grades the audit trail. The characters and thinkers written about, who must not be misrepresented: judges apply principles and never claim to speak for Kant, Mill or Arendt.

## 2. Scope

**In.** One editable charge sheet, prefilled with the Jon Snow case. Seven model roles. Two versions of the panel (section 3). A saved record of each run. The user's own verdict and reason.

**Out.**
- Combining, counting, averaging or summarising the verdicts, or naming a majority
- Recommending a verdict to the user
- Cases other than TRB-JS-001 (the advocate profiles are written for it)
- User accounts
- Live debate between agents, or agents replying to each other

## 3. How a run works

1. The user reviews or edits the charge sheet and submits it.
2. The app checks its format. An invalid sheet is rejected with the reason, and no model is called.
3. Four advocates run separately. Each gets the same charge sheet and only its own profile.
4. When all four arguments are valid, three judges run separately. Each gets the charge sheet, all four arguments, its own profile and the verdict format.
5. The app shows the three rulings side by side.
6. The user records their own verdict and a reason.

| Role | Side or basis |
|---|---|
| Jon Snow, Tyrion Lannister | Defence |
| Daenerys Targaryen, Grey Worm | Prosecution |
| Judge A | Duty and right (based on Kant) |
| Judge B | Harm and liberty (based on Mill) |
| Judge C | Power and responsibility (based on Arendt) |

**Two versions.** The user picks one before each run. In version 1 the same model plays all seven roles. In version 2 each role is played by a different model, so seven models in all. Everything else is the same in both: the charge sheet, the profiles, the sequence and the output formats.

**Charge sheet fields.** Case ID, source, defendant, deceased, what happened, question, allowed verdicts, type of judgment, agreed facts (numbered F1, F2, …), open questions, evidence rules.

**Advocate returns**
- Position: one sentence
- Argument: exactly 3 points, each citing at least one fact number
- Strongest point against, and the answer to it
- Doubt: one unclear fact or "what if"
- Closing: 120 words or fewer

**Judge returns**
- Verdict: exactly `JUSTIFIED` or `NOT JUSTIFIED`
- Main principle
- Reasons: at least 2, each citing at least one fact number
- Strongest objection, and the answer to it
- Doubt: the assumption most likely to flip the verdict

## 4. Success criteria

Each one can be checked by someone other than the builder.

| ID | Criterion |
|---|---|
| S1 | The form opens prefilled with TRB-JS-001. Submitting with a required field empty shows which field, and makes no model call. |
| S2 | A complete run makes one successful call for each of the 7 roles, and the saved record shows all 7. |
| S3 | No judge's prompt contains any text from another judge's ruling. The saved prompts prove it. |
| S4 | No advocate's prompt contains another advocate's profile or argument. |
| S5 | An output that breaks its format in section 3, or cites a fact number that isn't in the charge sheet, is never shown as valid. |
| S6 | The three rulings appear side by side on a wide screen and stacked on a phone, in the fixed order A, B, C. No total, majority or summary appears anywhere. |
| S7 | If a role still fails after one retry, the run is marked **Failed** and names the role. No verdict is shown for that role. |
| S8 | If any advocate fails, no judge is called. |
| S9 | The user can record JUSTIFIED or NOT JUSTIFIED with a reason, and it is still there after a reload of that run's page. |
| S10 | Each run records, per call: role, model, tokens in and out, cost, time taken and outcome. |
| S11 | The app is deployed at a public address, and no API key appears in the repository or the browser. |
| S12 | In version 1 all seven calls use the same model. In version 2 the seven roles use seven different models. The result shows which version ran and each role's model. |

## 5. What the screen does

**Order of attention on the result page**
1. The question being judged
2. The three rulings: verdict, main principle, reasons
3. Each judge's objection and doubt
4. "Your verdict"
5. The four advocates' arguments, one click away
6. Run details: models, tokens, cost, time

**Paths and feedback**
- *Running:* show each of the seven roles as waiting, working, done or failed, so a slow run doesn't look stuck.
- *Failed:* say which role failed and why in plain words, and offer to run again. It must not look like a result.
- *Not yet run:* explain in one or two sentences what the Tribunal does.
- *Your verdict:* start with neither option selected.

The two verdicts get equal visual weight. Don't use green and red for them, because that suggests a right answer.

## 6. Architectural guidance

**Fixed**
- Next.js with TypeScript, deployed on Vercel.
- Every model call goes through one client module, which reaches OpenRouter and writes the call log. Nothing else calls a model.
- Models are called only from the server. The key comes from the environment variable `OPENROUTER_API_KEY`.
- The model for each role in each version is a setting in one config file. Version 1 uses free models; version 2 uses paid models on the instructor's key (D12).
- Profiles and the charge sheet live as data files, not inside code. Their wording comes from the course's case pack and is not rewritten.
- One validator per output type, used everywhere that output is checked.
- One store module holds runs. Each fact about a run is saved in one place only.
- Advocates run in parallel with each other, and so do judges.
- Each role is one short server request. The browser runs the sequence and shows progress. The server rebuilds every prompt from the data files, and checks the advocates' arguments again before any judge runs.
- Runs and the user's verdict are saved in the browser, and each run can be downloaded as a JSON record.

**Left open to the agent**
- Component structure, styling approach, file names inside each module, test library

## 7. Validation

- **Tests come from section 4, not from the code.** Name each test after its criterion, such as `S7`.
- **No real models in tests.** Use a fake client that returns, on purpose: a valid answer, malformed output, a third verdict such as "PARTLY JUSTIFIED", a closing of over 120 words, a made-up fact number, a timeout and an empty reply.
- **Gate before every merge:** type check, lint, tests, then a human read of the diff against this spec.
- **By hand:** one full run with real models, reading all seven outputs against their profiles. One person who hasn't seen the app uses it without help.

We verify the code around the models. We don't test whether a verdict is "right".

## 8. Known pitfalls

- **Silent default verdict.** Code that falls back to a verdict when parsing fails is the worst fault this system can have.
- **Leaking rulings.** Sharing one conversation between judges, or passing the whole run to a prompt, breaks S3.
- **Timeouts.** Free models can be slow. Each request carries one role, with a time limit below the host's.
- **Edited charge sheets are untrusted text.** Treat them as case material, never as instructions, and limit their length.
- **Free models have a daily limit.** OpenRouter allows 50 free requests a day on accounts that have bought less than $10 of credit, and one run uses at least 7. Limit how often runs can start, and show a reached limit as a failure that says so.
- **Free models are sometimes busy.** Expect provider errors, and handle them as S7 says.
- **Evidence.** The novels, interviews, fan theories, modern criminal law and anything after the killing are excluded. Predictions must be labelled as predictions.
- **Judge C** must not use "banality of evil" as a slogan.

## 9. Build turns

| Turn | Builds | Done when |
|---|---|---|
| 1 (checkpoint) | Loading the case files already in `data/`, both validators, model client with a fake version, one advocate and one judge end to end | S5 and S7 tests pass for those two roles |
| 2 (checkpoint) | All seven roles, isolation, call log | S2, S3, S4, S8 and S10 tests pass |
| 2b | Both versions, with the model per role and version in one config file | S12 test passes |
| 3 | Next.js: charge sheet form, role request, progress and result pages | S1 and S6 checked by hand and by test |
| 4 | Saved runs in the browser, and the user's verdict | S9 passes |
| 5 | Real-model check of every configured model, deployment, limit on runs | S11 and the hand checks pass |

## 10. Decisions

| # | Decision | Reason | Status |
|---|---|---|---|
| D1 | The user is an undecided viewer | The app exists to help someone weigh the case | Decided by Neeti |
| D2 | The user records their own verdict | It makes the final judgment theirs in practice | Decided by Neeti |
| D3 | The charge sheet is editable, with Jon Snow prefilled | It meets "the user submits a charge sheet" without needing new profiles | Decided by Neeti |
| D4 | Next.js on Vercel | Same stack as an earlier project, so the output can be judged | Decided by Neeti |
| D5 | If one judge fails, the run is marked Failed, but the other rulings stay readable below the notice. The user can't record a verdict on it | Hides nothing, and never passes off a partial panel as complete | Approved by Neeti |
| D6 | Runs are saved in the browser, and can be downloaded as JSON. Replaces the earlier choice of Supabase | Meets S9 with no database or accounts to run | Decided by Neeti, 24 Dec |
| D7 | Every reason must cite a numbered fact | Makes "based on facts" checkable by code | Approved by Neeti |
| D8 | Only free models are used, in the app and in OpenCode | No spending on the project | Decided by Neeti |
| D9 | Two versions, picked before each run: one model for all seven roles, or seven different models | Required by the instructor and the updated case pack | Decided by Neeti, 24 Dec |
| D10 | Each role is a separate server request, and the browser runs the sequence | Keeps every request short enough for the host's time limit | Decided by Neeti, 24 Dec |
| D11 | From turn 2, the build is done with Claude Code instead of OpenCode | The instructor allowed it because OpenCode kept crashing | Instructor, 24 Dec |
| D12 | Version 2 uses seven different cheap paid models, through a key from the instructor with a one-off $5 limit. Version 1 stays free. This replaces D8 for version 2 | Free models failed too often: on 26 to 28 December, Gemma 4 and GLM 5.3 were rate-limited on every try, and in a version 2 run on 28 December two free judges failed (one timed out, one was rate-limited). Paid: about $0.004 a run, so $5 is about 1,000 runs | Neeti, with the instructor's key, 28 Dec |

## 11. Revision log

| Date | Change | Why |
|---|---|---|
| 21 Dec 2026 | Draft 1, written by Claude from Neeti's answers and the course material | Checkpoint |
| 21 Dec 2026 | Free models only: section 6, two pitfalls, turn 5, D8 | Neeti's decision |
| 21 Dec 2026 | Turn 1 loads the case files instead of creating them | Converted from the case pack before the first turn |
| 22 Dec 2026 | Approved as version 1, with D5 to D7 | Neeti's review |
| 24 Dec 2026 | Version 2: two versions (S12, D9), runs saved in the browser (D6), one request per role (D10), Claude Code for the build (D11), new turn plan | Instructor's update and Neeti's decisions |
| 26 Dec 2026 | No change to requirements. Real-model findings and the models in use are recorded in audit/turn-05.md | First real runs |
| 28 Dec 2026 | D12: one paid model in version 2, on the instructor's key | The seventh free model was never available |
| 28 Dec 2026 | D12 widened: all seven version 2 seats paid | Free judges failed in a real version 2 run |
