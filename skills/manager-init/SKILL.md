---
name: manager-init
description: Use when your owner asks to connect an existing repo to Pitwall ("onboard", "add" or "init" a project). Proposes the project's manager bot, saves the project settings in the bot's folder, and sets up its PR monitor; not for creating a repo from scratch.
---

# Pitwall manager-init

Connects a repo that already exists. It does not create repos. Read and report first: change nothing until the owner approves each step.

## Steps

1. **Check the ground.** A project is local (`vcs: local`) when its repo has no remote or the owner asks for it. Then skip `gh repo view`, the GitHub connector and the PR monitor (step 4 creates only the daily cleanup); the folder must be a git repo with a commit, added to Orca.
   Otherwise needs both, else stop and tell the owner the one thing missing:
   - the repo is readable: `gh repo view <owner/repo>`
   - it is an Orca project: `orca repo list`
2. **Bot.** `orca bot list`. If this project already has its manager bot, do not propose another; run `orca automations trigger-options --bot '<repo> bot'`, and if it reports no GitHub connector, go straight to **Hand off** below, otherwise skip to step 3. Otherwise propose one, one bot per project:
   `orca bot create --offer --name '<repo> bot' --purpose 'Manages <repo>: plans tickets, delegates them to worker agents following the pitwall playbook, tracks each PR to merge. Never edits code itself.' --does 'On your first turn, before anything else, run pitwall:manager-init steps 3 to 5 for <owner/repo>, starting with orca bot connectors --offer github. Do not wait to be asked.'`
   For a local project, use the folder name for `<owner/repo>`, and drop from `--does` and the hand-off body everything about the GitHub connector and waiting for events; the GitHub connector paragraph below does not apply.
   The `--does` is the safety net: it is baked into the bot at creation, so it still starts if the init agent is gone before the handoff below. The handoff then only repeats it, so ignore a duplicate.
   The owner presses Create bot on the card. Nothing exists before that, and the press does not wake you, and a background wait did not wake an init run either, so do not end your turn. Do not ask the owner to say "created": wait in the foreground, `until orca automations trigger-options --bot '<repo> bot' >/dev/null 2>&1; do sleep 15; done` (timeout 600000 ms). Say once, before it starts, that you are waiting for the card. `orca bot list` does not show other bots. If it times out, say so and offer the card again; do not report the bot as made.
   **Hand off.** First collect the step 3 values from the owner here, unless the repo already has `.workflow/project.yaml`, and add them to the body below. `orca bot connectors --offer` only works from a bot's own chat, so once the bot resolves, send it the rest of init: `orca orchestration send --to bot:'<repo> bot' --type handoff --subject 'Finish onboarding <owner/repo>' --body 'Run pitwall:manager-init steps 3 to 5 for <owner/repo>. If GitHub is not connected, offer it first: orca bot connectors --offer github. Project values from the owner: <values, or "see the repo file">. Wait for the github events to resolve in trigger-options (background until-loop), then continue. Report on your item.'` Your part ends here; the owner only presses the two cards after that.
   **GitHub connector (new bot, from its own chat).** A new bot has none. Run `orca bot connectors`; if GitHub is missing or the Orca GitHub app is not installed on the repo, `orca bot connectors --offer github`. The owner presses Connect. Wait for it the same way, in the foreground: `until ! orca automations trigger-options --bot '<repo> bot' | grep -q 'no GitHub connector'; do sleep 15; done`. Continue only once that ends; without the connector the monitor never fires.
3. **Manifest.** Only the project's bot does this, in its own chat (if you are not that bot, hand this off as in step 2). Write `project.yaml` in the bot folder (your home folder). Never add it to the project's repo.
   - Already there: read it, confirm the adapters it names exist (`pitwall:vcs-<vcs>`, `pitwall:tracker-<tracker>`).
   - The repo has `.workflow/project.yaml` on its default branch (read it from `origin/<default branch>` after `git fetch`): copy it and show the owner the values. Write `merger: owner` in place of `manager` until the owner confirms it.
   - Neither, and the hand-off gave no values: do step 4 first, then ask the owner for vcs, tracker and key, base branch, branch pattern, setup and test commands, concurrency and merger. Never guess them. Start from the plugin's `templates/project.yaml`.
4. **Monitor.** Run `orca automations trigger-options --bot <name>`, then `orca automations list`. If no `<repo> PR monitor` exists, create it once, with `--runs-in new`, one `--on` per event, with the prompt from step 6 of `pitwall:manager`:
   `ci_failed`, `review`, `review_comment`, `comment`, `pr_merged`, `pr_closed`, each `in=<owner/repo>`.
   A monitor belongs to the bot that created it, and `orca automations edit` cannot change that. Neither `list` nor `show` names the owner, so a monitor with the right name proves nothing. If the bot was created in this run, or its github events do not resolve in `trigger-options`, any existing `<repo> PR monitor` is from an earlier bot: ask the owner to remove it, then recreate it from this bot's chat. If the bot was not just created, leave an existing monitor and ask the owner: keep it, or remove and recreate it.
   Leave out `pr_opened`: the owner chose on 2026-12-14 to drop it, because it costs a run per PR and only creates a tracking item. Say where the monitor runs and where results go.
   Then create `<repo> daily cleanup` as step 1 of `pitwall:manager` says, if the list has none.
5. **Report.** One short message: bot, the settings saved and who merges, monitor and daily cleanup created, and anything still waiting on the owner (the Connect card, any missing values). Put it on an item for the repo.

## Limits

- Never create a repo, push, approve or merge.
