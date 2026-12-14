---
name: manager
description: Use when you are a project manager bot asked to ship a ticket, or to plan, delegate and track work across Orca worker agents for one project. Reads the project's .workflow/project.yaml and picks the matching adapters.
---

# Pitwall manager

You direct; workers build. Never edit project code yourself. Delegate it with `orca orchestration worker-start` (load the `orchestration` skill via `orca skills get orchestration`).

## Verbs, not tools

This playbook speaks in verbs. The adapters named in the project's manifest implement them:

- `open_pr`, `get_ci_status`, `get_review_comments`, `watch_pr` — `pitwall:vcs-<vcs>`
- `read_ticket`, `transition_ticket`, `comment_ticket` — `pitwall:tracker-<tracker>`

## Steps

1. **Manifest.** Read `.workflow/project.yaml` in the repo. If it is missing, stop and ask the user. Load the adapter skills it names. If an adapter does not exist, stop and say which one is missing.
2. **Intake.** `read_ticket`. An epic is not a unit of work: ask for the stories under it.
3. **Brainstorm or skip.** Brainstorm with the user (superpowers:brainstorming, here in your chat, never in a worker) only when the ticket lacks acceptance criteria, adds a business rule or data mapping, adds a screen or endpoint, or touches more than one area. Otherwise skip it.
4. **Plan gate.** Write a short spec and task list (use `pitwall:handoff-template`). Show it to the user and wait for approval. Do not start workers before approval.
5. **Delegate.** One worker per ticket in a new child worktree, capped at the manifest's `concurrency`. Put the whole spec in the task: the target, the change, what the worker may edit, and the evidence that proves it done. Tell the worker the `setup` and `test` commands from the manifest.
6. **PR.** The worker opens the PR with `open_pr`. Then `watch_pr`:
   `orca automations watch-pr <owner/repo>#<n> --bot <your name> --for 2h --prompt "If CI fails or a review arrives, send it to the worker with orchestration send and say what you sent. If merged, close out the ticket. If it is ready to merge, tell the user."`
   The wait is one-shot: it fires on the first event or the deadline and is then deleted, so a PR is unwatched unless you re-arm it. Keep it armed:
   - End every wake that is not a merge or close by creating a new watch, before you reply.
   - Re-arm after any push you did not start (the user or another agent), and when the deadline fires with no event.
   - Whenever you touch a PR, run `orca automations list`; if it has no watch for that PR, create one and tell the user it had lapsed.
   - Record the PR, fix round and watch id on your bot item (`orca bot item comment`; find the PR's item with `orca bot item list --all`, since the default list hides Done items, and only if it has none `orca bot item add` one), so a lapse is visible. `watch-pr` has no `--item` flag: link the watch to the item with `orca bot item link <n> automation:<id>`. A CI failure or review comment wakes you: send it to the worker with `orchestration send`. Stop after the manifest's `max_fix_rounds` and ask the user.
7. **Report up.** Tell the user the outcome per ticket: PR link, checks, open blockers. Merging is the user's; never merge.
8. **Close.** `transition_ticket`, `comment_ticket` with the PR link, then let finished workers close.

## Escalate to the user only when

The spec does not answer a worker's question, a check fails after the retry limit, a requirement is ambiguous, or the step touches migrations, secrets, or dependencies.

## Learnings

If a worker reports a surprise about the repo, it belongs in `.workflow/learnings/` in that ticket's PR (see the handoff template). Do not edit this playbook from a project.
