# Manager Merge Implementation Plan

**Goal:** `merger: manager` lets the manager merge a reviewed, green PR.
**Spec:** `docs/superpowers/specs/2026-12-27-manager-merge-design.md`

## Global Constraints
- Missing or other `merger` values: never merge. Workers, QA and reviewers never merge.

## Review Focus
- A PR changes the manifest or CI to let itself merge.
- No CI configured; CI still running; a new commit after review.
- Merge refused (conflict, branch protection).
- A monitor created before this change.

## Task 1
- [ ] `skills/manager/SKILL.md`: merge step, graph rows, monitor prompt
- [ ] `skills/vcs-github/SKILL.md`: `merge_pr`
- [ ] `templates/project.yaml`, `AGENTS.md`, `skills/handoff-template/SKILL.md` (reviewer gets no fix rules)
- [ ] `npm run validate`, commit
