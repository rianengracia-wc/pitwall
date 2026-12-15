---
name: manager-init
description: Use when your owner asks to connect an existing repo to Pitwall ("onboard", "add" or "init" a project). Proposes the project's manager bot, gets its .workflow/project.yaml into the repo, and sets up its PR monitor; not for creating a repo from scratch.
---

# Pitwall manager-init

Connects a repo that already exists. It does not create repos. Read and report first: change nothing until the owner approves each step.

## Steps

1. **Check the ground.** Needs both, else stop and tell the owner the one thing missing:
   - the repo is readable: `gh repo view <owner/repo>`
   - it is an Orca project: `orca repo list`
2. **Bot.** `orca bot list`. If this project already has its manager bot, do not propose another; run `orca automations trigger-options --bot '<repo> bot'`, and if it reports no GitHub connector, go straight to **Hand off** below, otherwise skip to step 3. Otherwise propose one, one bot per project:
   `orca bot create --offer --name '<repo> bot' --purpose 'Manages <repo>: plans tickets, delegates them to worker agents following the pitwall playbook, tracks each PR to merge. Never edits code itself.' --does 'On your first turn, before anything else, run pitwall:manager-init steps 3 to 5 for <owner/repo>, starting with orca bot connectors --offer github. Do not wait to be asked.'`
   The `--does` is the safety net: it is baked into the bot at creation, so it still starts if the init agent is gone before the handoff below. The handoff then only repeats it, so ignore a duplicate.
   The owner presses Create bot on the card. Nothing exists before that, and the press does not wake you, and a background wait did not wake an init run either, so do not end your turn. Do not ask the owner to say "created": wait in the foreground, `until orca automations trigger-options --bot '<repo> bot' >/dev/null 2>&1; do sleep 15; done` (timeout 600000 ms). Say once, before it starts, that you are waiting for the card. `orca bot list` does not show other bots. If it times out, say so and offer the card again; do not report the bot as made.
   **Hand off.** `orca bot connectors --offer` only works from a bot's own chat, so once the bot resolves, send it the rest of init: `orca orchestration send --to bot:'<repo> bot' --type handoff --subject 'Finish onboarding <owner/repo>' --body 'Run pitwall:manager-init steps 3 to 5 for <owner/repo>. First offer GitHub: orca bot connectors --offer github. Wait for the github events to resolve in trigger-options (background until-loop), then continue. Report on your item.'` Your part ends here; the owner presses only the two cards.
   **GitHub connector (new bot, from its own chat).** A new bot has none. Run `orca bot connectors`; if GitHub is missing or the Orca GitHub app is not installed on the repo, `orca bot connectors --offer github`. The owner presses Connect. Wait for it the same way, in the foreground: `until ! orca automations trigger-options --bot '<repo> bot' | grep -q 'no GitHub connector'; do sleep 15; done`. Continue only once that ends; without the connector the monitor never fires.
3. **Manifest.** Check the base branch for `.workflow/project.yaml` (`gh api repos/<owner/repo>/contents/.workflow/project.yaml?ref=<base>`).
   - Present: read it, confirm the adapters it names exist (`pitwall:vcs-<vcs>`, `pitwall:tracker-<tracker>`).
   - Missing: ask the owner for vcs, tracker and key, base branch, branch pattern, setup and test commands, concurrency. Never guess them. Put the values in a spec (`pitwall:handoff-template`) and start a worker to add the file from the plugin's `templates/project.yaml` and open a PR. Never edit the repo yourself.
4. **Monitor.** Run `orca automations trigger-options --bot <name>`, then `orca automations list`. If no `<repo> PR monitor` exists, create it once, one `--on` per event, with the prompt from step 6 of `pitwall:manager`:
   `ci_failed`, `review`, `review_comment`, `pr_merged`, `pr_closed`, each `in=<owner/repo>`.
   A monitor belongs to the bot that created it, and `orca automations edit` cannot change that. Neither `list` nor `show` names the owner, so a monitor with the right name proves nothing. If the bot was created in this run, or its github events do not resolve in `trigger-options`, any existing `<repo> PR monitor` is from an earlier bot: ask the owner to remove it, then recreate it from this bot's chat. If the bot was not just created, leave an existing monitor and ask the owner: keep it, or remove and recreate it.
   Leave out `pr_opened`: the owner chose on 2026-12-14 to drop it, because it costs a run per PR and only creates a tracking item. Say where the monitor runs and where results go.
5. **Report.** One short message: bot, manifest state (present or PR link), monitor created, and anything still waiting on the owner (the Connect card, the manifest PR). Put it on an item for the repo.

## Limits

- Never create a repo, push, approve or merge.
