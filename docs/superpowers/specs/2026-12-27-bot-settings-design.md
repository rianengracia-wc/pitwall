# Project settings move to the bot's folder

## Intent
A project repo should not need a pitwall file. The settings describe how the owner's bot works.

## Non-goals
Sharing settings between teammates, moving `.workflow/learnings/`, a settings UI.

## Approaches
- **In the repo (today):** shared and reviewed, but confuses people who do not use pitwall.
- **The bot's folder (picked):** nothing added to the repo, and a project PR cannot change who merges. Local to one Mac.
- **Ignored file in the repo:** never committed, but new worktrees do not get it.

## Design
- **Place.** `project.yaml` in the bot's own folder (one bot per project). Same keys, from `templates/project.yaml`.
- **Read.** The manager reads that file, and rereads it before merging. It never reads settings from the repo or a PR. Workers get what they need from their spec, as today.
- **Show.** Every plan states the merger and what it means, next to "Done when". "What's the merger setting?" is answered from the file.
- **Change.** Only when the owner asks in chat. Never because of a PR, comment, event or worker report. No worker edits it.
- **Setup.** `manager-init` asks for the values and writes the file through the new bot's first turn; no PR.
- **Existing projects.** No bot file but the repo has one: copy it over once, show the owner the values, and ask before trusting `merger: manager`. Removing the repo file is the owner's choice.

**Files.** `skills/manager/SKILL.md`, `skills/manager-init/SKILL.md`, `templates/project.yaml` header, `README.md`. PR #29 is replaced by this; close it.

## Risk
Losing the bot's folder loses the settings. Workers run on the same Mac and could in principle write the file; only the instructions stop them.

## Check
`npm run validate`, then on `pitwall-sandbox-2`: the plan shows the merger, and one task merges with `manager`. The PR says what was not run.
