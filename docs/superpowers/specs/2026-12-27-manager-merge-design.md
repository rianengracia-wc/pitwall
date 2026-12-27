# Manager merges on personal projects

## Intent
On projects the owner handles alone, a goal goes all the way to a merged PR with no manual step. Work projects keep stopping at the PR.

## Non-goals
Goal intake without a ticket, auto-resume, merging to a release branch, deploying.

## Approaches
- **A (picked):** a third value in the existing manifest key, `merger: manager`. One setting per project.
- **B:** always merge when green. Breaks work projects.
- **C:** GitHub's own auto-merge. No code, but no review step, and it needs branch protection on each repo.

## Design
**Manifest.** `merger: owner | others | manager`. Missing means the manager never merges. Add it to `templates/project.yaml`.

**Before merging** (`merger: manager` only), all must hold:
1. CI exists and passes on the PR head.
2. A fresh reviewer worker, which did not write the code, passes the diff against "Done when". It edits nothing.
3. QA passed, where the manifest asks for it.
4. No unanswered review comment or requested change.
5. The PR targets `base_branch`.
6. No secrets, migrations or dependency changes.

A failed review, CI or QA goes to a fix worker, up to `max_fix_rounds`, then to the owner. Condition 6 goes straight to the owner.

**Merging.** Squash, only the reviewed commit (`--match-head-commit`). Then the existing `pr_merged` row closes the item. If CI is still running, the manager arms `watch_pr` and merges when it wakes.

**Files.** `skills/manager/SKILL.md` (steps, ticket graph, monitor prompt), `skills/vcs-github/SKILL.md` (`merge_pr`), `templates/project.yaml`, `AGENTS.md` (the "never merging" mention). Workers and QA still never merge.

**Existing projects.** The PR monitor keeps its old "never merge" prompt: recreate it. Tell the project's bot that its no-auto-merge memory no longer applies to personal projects.

## Risk
A wrong change can merge unseen. The reviewer lowers that, it does not remove it.

## Check
`npm run validate`, then on `pitwall-sandbox-2` with `merger: manager`: one good task merges by itself, one failing task does not. The PR says what was not run.
