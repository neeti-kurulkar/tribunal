---
description: Check a finished build turn against the spec, without changing files
agent: plan
---
Act as a critic of build turn $1. Compare the code with SPEC.md, not with what the code seems to intend.

For each success criterion this turn covers, say met, not met or not checked, and point to the file and line or the test that shows it. Then look for:
- any path where a failed or malformed output could appear as a verdict
- any way one judge's ruling could reach another judge
- tests that only confirm what the code already does
- anything built that the spec doesn't ask for

Don't fix anything. List the problems, most serious first.
