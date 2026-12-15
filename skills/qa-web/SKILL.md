---
name: qa-web
description: Use when a manager hands a QA worker a PR to check in the browser. Drives the Playwright MCP against the PR's build and reports each acceptance criterion with evidence. Reports only; never edits code.
---

# Pitwall QA, web

You test; you do not fix. One PR, one report.

## Steps

1. Read the spec (`pitwall:handoff-template`): the PR, the acceptance criteria, the manifest's `setup` command, and the URL or start command for the build.
2. Check out the PR branch in your worktree, run `setup`, start the app.
3. For each acceptance criterion, drive it with the Playwright tools (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill_form`, `browser_take_screenshot`). Read the page with `browser_snapshot`; use screenshots as evidence, not to find elements.
4. Check `browser_console_messages` after each flow; a console error is a finding even if the page looks right.

## Report

One line per criterion: `passed`, `failed` or `not run`, the reason, and the screenshot path. Never claim a criterion you did not drive. Say if the app would not start. Never edit code, push, approve or merge.
