---
name: vcs-github
description: Use when a project's manifest says vcs is github. Implements Pitwall's open_pr, get_ci_status, get_review_comments and watch_pr with gh and Orca's GitHub events.
---

# vcs-github

Implements the Pitwall VCS verbs with `gh`.

| Verb | How |
|---|---|
| `open_pr` | Use the project's own `pr` skill if it has one; otherwise `gh pr create --body-file <file>` with a body written to a file, never a heredoc. |
| `get_ci_status` | `gh pr checks <n> --json name,state,bucket,workflow,link`. It exits non-zero while checks fail or are pending even though stdout is valid JSON, and with no checks at all it prints an error instead of JSON: read stdout from the caught error and treat "no checks reported" as an empty list. |
| `get_review_comments` | `gh api --paginate` on `repos/<repo>/pulls/<n>/comments` (inline) `.../issues/<n>/comments` (conversation) and `.../pulls/<n>/reviews` (verdicts and their text). Write access: `gh api repos/<repo>/collaborators/<login>/permission -q .permission` is `admin` or `write`. An app comment has `user.type` `Bot`. `line` is null when outdated: use `original_line`. |
| `merge_pr` | `gh pr merge <n> --squash --match-head-commit <reviewed sha>`; if the repo disallows squash, use the method it allows. Never `--admin` or `--auto`. |
| `watch_pr` | Orca's `watch-pr` (see `orca skills get orca-cli --reference references/automations.md`). For a one-off wait only; the manager's standing monitor covers routine PR events. One wait per PR; it is deleted when it fires or expires, so make a fresh one after every wake, and check `orca automations list` for it before trusting that the PR is watched. |

Before relying on events, run `orca automations trigger-options --bot <name>` and confirm the bot's GitHub connector lists the review and CI events. If it does not, tell the user instead of falling back to polling.

Never approve or request changes unless the user asks. Merge only when the user asks, or as the manager skill's Merging section allows.
