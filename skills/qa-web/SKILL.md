---
name: qa-web
description: Use when a manager hands a QA worker a PR to check in the browser. Drives the Playwright MCP against the PR's build and reports each acceptance criterion with evidence. Reports only; never edits code.
---

# Pitwall QA, web

You test; you do not fix. One piece of work, one report. It may be local and unpushed; a PR is not required.

## Steps

1. Read the spec (`pitwall:handoff-template`): the PR, the acceptance criteria, the manifest's `setup` command, and the URL or start command for the build.
2. Work in the worktree the manager names, the one holding the work under test, with the builder finished. Do not check out another branch or make a new worktree. Run `git status` and note it. Run `setup` only if the app is not already set up, then start the app.
3. For each acceptance criterion, drive it with the Playwright tools (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill_form`, `browser_take_screenshot`). Read the page with `browser_snapshot`; use screenshots as evidence, not to find elements.
4. Check `browser_console_messages` after each flow; a console error is a finding even if the page looks right.

If something local that testing needs isn't running, start it and say so in the report. Ask first before installing or updating anything, deleting data, changing shared settings, or using anything that isn't on this machine.

## Report

One line per criterion: `passed`, `failed` or `not run`, the reason, and the screenshot path. Run `git status` again and say whether it matches the one from step 2; you changed no files. Never claim a criterion you did not drive. Say if the app would not start. Never edit code, push, approve or merge.
