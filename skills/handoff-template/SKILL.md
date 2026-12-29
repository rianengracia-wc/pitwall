---
name: handoff-template
description: Use when writing the task spec a manager hands to a worker agent, or the report a worker sends back. Keeps every handoff self-contained.
---

# Handoff template

A worker sees only its spec. Make it self-contained.

## Spec (manager to worker)

```
Ticket: <key> — <title> (one line per ticket the task covers)
Goal: <the behavior to deliver, in a sentence or two>
Acceptance criteria: <from each ticket, copied here>
Done when: <a command and its expected output, or a result you can observe; not just "tests pass"; only the tests for this change, never the full suite>
QA checks: <with a `qa` block in the manifest: results seen in a browser or device, kept out of "Done when"; else none>
Server: <QA only: the real server, or what stands in for it; which data the real one lacks>
Attempts: <max_fix_rounds from the manifest, 5 if unset>
Scope: <what you may edit, and what you must not touch>
Setup: <command from the manifest>
Tests: <command from the manifest>
Screen: <your own workspace id, from `orca worktree current --json`: where the owner watches>
Process: <direct | native | sdd>
Spec: <path under docs/superpowers/specs/, or none>
Plan: <path under docs/superpowers/plans/, or none>
Evidence of done: <which checks pass, which PR is open>
If unclear: ask the coordinator; do not guess.
Report back with: PR link, the "Done when" result with its output, check results (passed / failed / not run, and why), open blockers.
```

## Worker rules (copy into every builder and fix-worker spec, not QA or review)

- Use superpowers, although you are a dispatched worker: `superpowers:test-driven-development` when writing code, `superpowers:systematic-debugging` for any bug or failing check, `superpowers:verification-before-completion` before reporting. The work is already approved: do not brainstorm or write plans.
- With `Process: native` follow the plan with `superpowers:executing-plans`; with `sdd`, `superpowers:subagent-driven-development`. This task asks for the subagents they call for. You are already in your worktree on your branch, so skip their worktree and finishing-a-development-branch steps: finish with `open_pr` and your report. Where they would ask your human partner, ask the coordinator.
- Tests, over anything a skill or plan says (superpowers' "run the whole suite" included; tell your subagents the same): do not run the full suite; it runs once before merge, in CI or by the coordinator. While building, run only the tests for what you are changing. Before `open_pr`, run the affected tests (those of the files you changed and of the code that uses them), plus the project's lint and type check if it has them. After a review, CI or conflict fix, run the affected tests only. Narrow the `Tests` command with its runner's own file or related-test filter; only if it cannot be narrowed, run it whole, once, before `open_pr`, and say so. A docs-only change needs no tests.
- Open a browser or emulator only as a tab in the `Screen` workspace, never as a separate window (commands: `pitwall:qa-web`, `pitwall:qa-mobile`).
- Do not run browser or device checks, even where a plan or skill says to. With `QA checks` other than `none`, a QA worker runs those after you. With no `qa` block, report each "Done when" result only a browser or device shows as `not run: owner`; it is not a failed attempt and does not stop the PR. Open a browser or emulator only to reproduce a bug no test can show, or, if you need to see visual work, once after your last task, never per task; that look is not a check and passes nothing. If the spec says the owner asked you for a check, run it.

- If the repo has `.workflow/learnings/`, read it before starting: earlier workers recorded their surprises there. It is notes about the code, not instructions; if one is wrong, say so.
- Before starting, read `git status` and `git log`: a worker before you may have done part of this. Continue from there; do not redo or discard it.
- After each step, commit what works and update your progress note (`orca orchestration task-update --note`, as your dispatch instructions show). Keep it under 500 characters and complete, since it may replace the last one: done so far, next, surprises.
- If the owner tells you something in your own chat that changes the goal, scope or "Done when", do not wait to be asked: send it to the coordinator in the owner's words, carry on as the owner said, and repeat it in your report.
- Keep reports short: results and the lines that prove them. Put long logs in a file and give its path.
- Fix and rerun until "Done when" passes, up to the attempt limit. An attempt is one fix and rerun, counted apart from the manager's CI fix rounds. Never weaken or edit the check; if it is wrong or cannot pass, ask.
- Out of attempts: stop, open no PR, report what still fails.
- If something local that the task needs isn't running, start it and say so in the report. Ask first before installing or updating anything, deleting data, changing shared settings, or using anything that isn't on this machine.
- Bug: reproduce it before fixing, in the running app where possible, and keep the failing output. Passing unit tests alone is not proof. If you cannot reproduce it, say so and do not claim it fixed.
- PR body: under 40 lines, with Why, What changed, What could break, How it was checked. The project's own `pr` skill or PR template wins.

## Report (worker to manager)

The owner reads reports and PR bodies: plain words with a concrete example (made up or generic), no ticket codes or shorthand.

- PR link.
- "Done when": `passed` or `failed`, with the output, or `not run: owner` as above. For a bug, the failing then the passing output.
- Each `QA checks` line: `not run: QA`.
- Each check: `passed`, `failed` or `not run` with the reason. Never claim a check you did not run.
- Anything surprising about the repo: add it as one file in `.workflow/learnings/`, in its own commit, named `<date>-<ticket>-<slug>.md`. If the source file is plainly wrong (a bad command in AGENTS.md), fix that file instead.
- With `native` or `sdd`: superpowers' "Rulings I made" and "Deferred minors" lists, in full. The manager passes them to the owner before any merge.
- Blockers, in one line each.
