# Audit trail

Links each build turn to its specification, context, agent session and checks.

After each turn, save the real OpenCode session here:

    opencode session list
    opencode session export <session-id> > audit/turn-01-session.json

Search the export for keys and personal details before committing it.

Then copy the record below to `audit/turn-01.md` and fill it in from what happened.

---

## Turn N

- **Spec sections and criteria covered:**
- **Model used in OpenCode:**
- **Session file:**
- **Commit before the run, and after:**
- **What I asked for:**
- **What I changed in the plan before approving it, and why:**
- **What the agent built:**
- **Checks I ran, and their results:**
- **What failed or surprised me:**
- **What I changed in the spec or context because of it:**
