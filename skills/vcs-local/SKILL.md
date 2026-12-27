---
name: vcs-local
description: Use when a project's manifest says vcs is local (a git repo with no remote). Implements Pitwall's open_pr, get_ci_status, get_conflicts, is_merged and merge_pr with git only.
---

# vcs-local

Implements the Pitwall VCS verbs with `git`. When they apply and who may merge is in the manager skill's Local mode section. `<repo>` is the project's main folder.

| Verb | How |
|---|---|
| `open_pr` | Nothing is pushed. Commit on the task branch, then report the branch name and `git rev-parse HEAD`, with what changed and why. |
| `get_ci_status` | In the task's worktree: `git status --porcelain` is empty and `git rev-parse HEAD` is the recorded SHA, then run the manifest's `test`. Exit 0 passes. |
| `get_conflicts` | `git -C <repo> merge-tree --write-tree <base_branch> <branch>`; exit 1 means they conflict. |
| `merge_pr` | All four first, else do not merge: `git -C <repo> branch --show-current` is `base_branch`; `git -C <repo> status --porcelain` is empty; `git -C <repo> merge-base --is-ancestor <base_branch> <reviewed sha>` succeeds (the base has not moved); and no file the branch adds (`git -C <repo> diff --name-only --diff-filter=A <base_branch>...<reviewed sha>`) already exists in `<repo>`, because git overwrites ignored files without asking. Then `git -C <repo> merge --no-ff <reviewed sha>`. If it fails, `git -C <repo> merge --abort`. |
| `is_merged` | `git -C <repo> merge-base --is-ancestor <sha> <base_branch>` succeeds, or `git -C <repo> merge-tree --write-tree <base_branch> <sha>` prints the same tree as `git -C <repo> rev-parse '<base_branch>^{tree}'` (squashed or rebased: the branch adds nothing). |
| `get_review_comments`, `watch_pr` | None. |

To review or diff a task: `git -C <repo> diff <base_branch>...<sha>`.
