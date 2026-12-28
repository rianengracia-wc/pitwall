# pitwall

Orchestration playbook for [Orca](https://orcabuild.com): a manager bot per project directs worker agents, one per pull request. The core is tool-neutral; adapters implement it for each VCS and tracker.

## Layout

- `skills/manager`: the manager bot's playbook.
- `skills/manager-init`: connects an existing repo to Pitwall (bot, manifest, PR monitor, daily cleanup).
- `hooks/`: blocks a manager bot from merging unless its settings say `merger: manager`. Needs `node` on the PATH.
- `skills/handoff-template`: task spec and report formats.
- Needs the `superpowers` plugin. Bigger work gets a spec and one plan per worktree under `docs/superpowers/`, which you approve once; workers build them with superpowers. Small fixes skip the files. A long list or many tickets is sorted first, with a separate bot chat per unrelated group.
- `skills/vcs-*`, `skills/tracker-*`: adapters. Add `vcs-gitlab` for a GitLab project without touching the others. `vcs: local` works on a git repo with no remote: no pull requests or review comments, and your `test` command is the only check.
- `templates/project.yaml`: per-project settings, kept as `project.yaml` in the manager bot's folder, not in the repo.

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

`office/` is a local 3D war map of every ticket's state, read live from Orca. Set up once with `npm --prefix office install`, then `npm run board` and open http://localhost:4173. It only reads Orca; nothing here writes to it.

Each state is a position on a 300 by 200 map (terrain, a river with a bridge, roads, trenches): planned = command post, in-progress = supply yard, needs-you = radio mast, waiting (in review / waiting) = rest area, done = landing zone. Agents walk the roads and run on long legs.

Controls: drag to orbit, WASD or arrow keys to pan, wheel to zoom, click an agent or a panel row to fly to it, click the minimap to fly there. `Quality: low` turns off shadows, bloom and fires. Each place has a colour-coded label with its ticket count, a ring (bright when active) and a beam over active places; `Labels` hides labels, tags and the feed, and the Legend (button or `L`) explains the colours. A feed of plain sentences at the bottom shows what just changed. `?lab` shows the agent poses side by side. Assets under `office/web/public/war` are CC0 (see `LICENSES.md` there).

### Who is who
Each agent stands for one ticket and its role comes from the ticket's state: planned = officer (cap, pistol, clipboard), in-progress = engineer (hard hat, toolbox), waiting = civilian, needs-you = radio operator, done = soldiers celebrating. A `needs-you` ticket brings an enemy scout; at most 12 in all, they appear in place and go down when the ticket moves on. Everything else is scenery and not a ticket: tanks, a jeep, a supply convoy, a helicopter (lands while a ticket is done), two jets, a destroyer and a gunboat, artillery and tracers. A blast goes off when a scout appears, when a ticket reaches done, and now and then on the horizon; a patrol tank is hit and burns every 90 seconds. `Sound` is synthesized, starts after your first click, and has a mute button; `Quality: low` removes the scenery, effects and explosions but keeps the enemies.
