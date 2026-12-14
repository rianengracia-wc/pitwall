---
name: handoff-template
description: Use when writing the task spec a manager hands to a worker agent, or the report a worker sends back. Keeps every handoff self-contained.
---

# Handoff template

A worker sees only its spec. Make it self-contained.

## Spec (manager to worker)

```
Ticket: <key> — <title>
Goal: <the behavior to deliver, in a sentence or two>
Acceptance criteria: <from the ticket, copied here>
Scope: <what you may edit, and what you must not touch>
Setup: <command from the manifest>
Tests: <command from the manifest>
Process: <direct | full>  (full means commit a spec and plan first)
Evidence of done: <which checks pass, which PR is open>
If unclear: ask the coordinator; do not guess.
Report back with: PR link, check results (passed / failed / not run, and why), open blockers.
```

## Report (worker to manager)

- PR link.
- Each check: `passed`, `failed` or `not run` with the reason. Never claim a check you did not run.
- Anything surprising about the repo: add it as one file in `.workflow/learnings/`, in its own commit, named `<date>-<ticket>-<slug>.md`. If the source file is plainly wrong (a bad command in AGENTS.md), fix that file instead.
- Blockers, in one line each.
