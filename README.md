# pitwall

Orchestration playbook for [Orca](https://orcabuild.com): a manager bot per project directs worker agents, one per ticket. The core is tool-neutral; adapters implement it for each VCS and tracker.

## Layout

- `skills/manager`: the manager bot's playbook.
- `skills/manager-init`: connects an existing repo to Pitwall (bot, manifest, PR monitor).
- `skills/handoff-template`: task spec and report formats.
- `skills/vcs-*`, `skills/tracker-*`: adapters. Add `vcs-gitlab` for a GitLab project without touching the others.
- `templates/project.yaml`: per-project manifest, copied to `<repo>/.workflow/project.yaml`.

## Use in a project

In the project's `.claude/settings.json`:

```json
"extraKnownMarketplaces": {
  "pitwall": { "source": { "source": "github", "repo": "<org>/pitwall" } }
},
"enabledPlugins": { "pitwall@pitwall": true }
```

For local development: `/plugin marketplace add <path to this folder>`.

## Rules

- One manager bot per project. Workers from several repos mix in one sidebar list under one bot, so each project gets its own bot.
- Only generic things live here. Project scripts, device handling and `AGENTS.md` stay in the project.
- Projects pin a git tag. Bump `version` in both manifests when you release.
- PRs target `develop`; `main` is for releases.

## Office

`office/` is a local 3D view of every ticket's state, read live from Orca. Set up once with `npm --prefix office install`, then `npm run board` and open http://localhost:4173. It only reads Orca; nothing here writes to it. `?lab` shows the agent poses side by side.
