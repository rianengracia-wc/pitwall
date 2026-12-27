# Worker Habits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Workers loop until a stated done check passes, prove bug fixes before and after, and write a short PR briefing.

**Architecture:** Wording only, in the one template every worker receives.

**Tech Stack:** Markdown skill; `npm run validate`.

**Spec:** `docs/superpowers/specs/2026-12-27-worker-habits-design.md`

## Global Constraints
- Only `skills/handoff-template/SKILL.md` changes. No manager, ticket graph or plan gate change.
- Own words; no text copied from pstack. superpowers stays.
- Commit messages start `feat:`; the PR targets `develop`.

## Review Focus
- No command can check the goal (visual, copy): `Done when:` states an observable result, not "tests pass".
- The check is wrong or impossible: the worker stops and asks, never edits the check.
- The manifest has no `max_fix_rounds`: the worker still has a limit (5, as in `templates/project.yaml`).
- The bug cannot be reproduced: reported as such, not claimed fixed.
- The project has its own `pr` skill or PR template: it wins over the briefing.

No automated test can cover these; Task 1 puts each in the wording and Task 2 tries the main path.

---

### Task 1: Add the three habits to the handoff template

**Files:**
- Modify: `skills/handoff-template/SKILL.md`

- [ ] **Step 1: Add two lines to the spec block, after `Acceptance criteria:`**

```
Done when: <a command and its expected output, or a result you can observe>
Attempts: <max_fix_rounds from the manifest, 5 if unset>
```

- [ ] **Step 2: Add a section `## Worker rules (copy into every spec)` between the spec and report sections**

```
- Fix and rerun until "Done when" passes, up to the attempt limit. Never weaken or edit the check; if it is wrong, ask.
- Out of attempts: stop, open no PR, report what still fails.
- Bug: reproduce it before fixing, in the running app where possible, and keep the failing output. Passing unit tests alone is not proof. If you cannot reproduce it, say so.
- PR body: under 40 lines, with Why, What changed, What could break, How it was checked. The project's own `pr` skill or PR template wins.
```

- [ ] **Step 3: Add one line to the Report list**

```
- "Done when": `passed` or `failed`, with the output. For a bug, the failing then the passing output.
```

- [ ] **Step 4: Validate**

Run: `npm run validate`
Expected: exit code 0

- [ ] **Step 5: Commit**

```bash
git add skills/handoff-template/SKILL.md docs/superpowers/plans/2026-12-27-worker-habits.md
git commit -m "feat: done check, bug proof and PR briefing in the worker handoff"
```

### Task 2: Try it on a sandbox

- [ ] **Step 1:** In a `pitwall-sandbox*` repo, run `/reload-plugins`, then give the manager one bug ticket.
- [ ] **Step 2:** Confirm the plan shows `Done when:`, the report has failing then passing output, and the PR body has the four parts.
- [ ] **Step 3:** When a PR is requested, state in it what was run and what was not.
