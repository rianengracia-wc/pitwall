# Local mode

Status: proposed, waiting for the owner's approval.

## Intent

The owner sometimes works on a project without creating a GitHub repo. Pitwall should work there too, chosen per project, with the same flow: plan, workers, tests, QA, review, merge, cleanup.

Non-goals: pull requests or review comments without a host, a local CI server, moving history anywhere.
Anti-goal: a merge that disturbs the owner's unsaved work.

## Approaches

- **A. `vcs: local` adapter (chosen).** Workers commit on a branch; the bot checks and merges it on this machine. Real work, same flow.
- **B. A bare repo standing in for the remote.** Still no PRs or checks, so it solves little.
- **C. A self-hosted Git server.** Real PRs, but heavy to run and needs its own adapter.

## Design

`skills/vcs-local/SKILL.md` implements the verbs:

| Verb | Local |
|---|---|
| `open_pr` | Nothing is pushed. The worker commits and reports branch and head SHA; the bot records both on the item. |
| `get_ci_status` | The bot runs the manifest's `test` in the task's worktree at that SHA, with a clean tree. No test command is not a pass. |
| `get_review_comments`, `watch_pr` | None. The owner comments in the chat. |
| `merge_pr` | See below. |

**Merging.** `merger: owner`: the bot says which branch is ready and the owner merges it. `merger: manager`: the existing Merging conditions apply. A fix worker first merges `base_branch` into the task branch if it has moved (tests, QA and review then start over). The bot merges only if the main folder is on `base_branch` with a clean `git status`, using `git merge --no-ff <reviewed sha>`. Otherwise it asks the owner. `others` is not offered in local mode.

**Events.** There is no PR monitor. The bot continues when its workers report. After its own merge it does the after-merge steps itself (close the item, release workers, check other branches for conflicts, start dependent tasks). Under `merger: owner`, it notices a merge when the owner says so or on the daily run, by `git merge-base --is-ancestor <sha> <base_branch>`. A squash merge by the owner is not detected; the owner has to say it.

**Cleanup.** Same rules, with "merged" meaning the SHA is in `base_branch`, and the three days counted from a `merged: <date>` comment on the item.

**Setup.** `manager-init` skips the GitHub check, the connector and the PR monitor when the repo has no remote or the owner asks for local. It still needs the folder to be a git repo added to Orca.

**Merge guard.** `hooks/merge-guard.mjs` also blocks `git merge` in a bot folder unless `merger: manager`, without catching `git merge-base`. New cases in `hooks/merge-guard.test.mjs`.

**Docs.** README and `templates/project.yaml` list `local`. The manager skill says which steps are GitHub only.

Moving to GitHub later: create the repo, then ask the bot to set `vcs: github`.

## Checking

`npm run validate` for the guard. Skill text cannot be unit tested: run one task on a local sandbox repo and say in the PR what was not run.
