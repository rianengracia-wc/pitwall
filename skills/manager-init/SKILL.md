---
name: manager-init
description: Use when your owner asks to connect an existing repo to Pitwall ("onboard", "add" or "init" a project). Proposes the project's manager bot, gets its .workflow/project.yaml into the repo, and sets up its PR monitor; not for creating a repo from scratch.
---

# Pitwall manager-init

Connects a repo that already exists. It does not create repos. Read and report first: change nothing until the owner approves each step.

## Steps

1. **Check the ground.** Needs all three, else stop and tell the owner the one thing missing:
   - the repo is readable: `gh repo view <owner/repo>`
   - it is an Orca project: `orca repo list`
   - GitHub is connected and the Orca GitHub app is installed on it: `orca bot connectors`
2. **Bot.** `orca bot list`. If this project already has its manager bot, skip to step 3. Otherwise propose one, one bot per project:
   `orca bot create --offer --name '<repo> bot' --purpose 'Manages <repo>: plans tickets, delegates them to worker agents following the pitwall playbook, tracks each PR to merge. Never edits code itself.'`
   The owner presses Create bot on the card. Nothing exists before that. Continue from the new bot's chat.
3. **Manifest.** Check the base branch for `.workflow/project.yaml` (`gh api repos/<owner/repo>/contents/.workflow/project.yaml?ref=<base>`).
   - Present: read it, confirm the adapters it names exist (`pitwall:vcs-<vcs>`, `pitwall:tracker-<tracker>`).
   - Missing: ask the owner for vcs, tracker and key, base branch, branch pattern, setup and test commands, concurrency. Never guess them. Put the values in a spec (`pitwall:handoff-template`) and start a worker to add the file from the plugin's `templates/project.yaml` and open a PR. Never edit the repo yourself.
4. **Monitor.** Run `orca automations trigger-options --bot <name>`, then `orca automations list`. If no `<repo> PR monitor` exists, create it once, one `--on` per event, with the prompt from step 6 of `pitwall:manager`:
   `ci_failed`, `review`, `review_comment`, `pr_merged`, `pr_closed`, each `in=<owner/repo>`.
   Leave out `pr_opened`: the owner chose on 2026-12-14 to drop it, because it costs a run per PR and only creates a tracking item. Say where the monitor runs and where results go.
5. **Report.** One short message: bot, manifest state (present or PR link), monitor created, and anything still waiting on the owner. Put it on an item for the repo.

## Limits

- Never create a repo, push, approve or merge.
