# Working on pitwall

This repo is the plugin, not a project. It is skills, a manifest template and one hook (`hooks/`, the merge guard, tested by `npm run validate`). The one exception is `office/`, its own package (React, Vite, react-three-fiber) that draws ticket state as a 3D war map (terrain, roads and obstacles in `office/web/world/`, routing in `office/web/scene/path.ts`; the logic you can test lives in `roles.ts`, `legend.ts`, `audio.ts` and `world/{enemies,vehicles,fire,blasts,tank,air}.ts`, and the React components only draw what those return); it is not part of the plugin's skills. Set up once with `npm --prefix office install`, run with `npm run board` (builds, then serves on 127.0.0.1:4173), develop with `npm --prefix office run dev`, test with `npx tsx --test office/*.test.ts office/web/*.test.ts office/web/*/*.test.ts`, typecheck with `npm --prefix office run typecheck`.

- `skills/<name>/SKILL.md` is the product. A skill's `name:` must equal its folder, and it needs a `description:`. `npm run validate` (`scripts/validate.ts`) checks that and that both manifests share one `version`.
- Only generic things live here. Project scripts, device handling and a project's own `AGENTS.md` stay in the project.
- PRs target `develop`; `main` is for releases. Commit messages start `docs:`, `feat:` or `fix:`.
- The plugin is read from this folder, so edits are live after `/reload-plugins` in each running session. Sessions that were already running keep the old text.
- A skill change cannot be unit tested. Run it on a sandbox repo (`pitwall-sandbox*`) and say in the PR what you did not run.
- Playbook rules, such as when to merge and one worker at a time per worktree, belong in `skills/manager/SKILL.md`. Do not duplicate them elsewhere.
