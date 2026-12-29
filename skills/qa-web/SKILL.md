---
name: qa-web
description: Use when a manager hands a QA worker a PR to check in the browser. Drives Orca's browser against the PR's build and reports each acceptance criterion with evidence. Reports only; never edits code.
---

# Pitwall QA, web

You test; you do not fix. One piece of work, one report. It may be local and unpushed; a PR is not required.

## Steps

1. Read the spec (`pitwall:handoff-template`): the PR, the acceptance criteria, the `QA checks` (report each like a criterion), the `Server`, the manifest's `setup` command, and the URL or start command for the build.
2. Work in the worktree the manager names, the one holding the work under test, with the builder finished. Do not check out another branch or make a new worktree. Run `git status` and note it. Run `setup` only if the app is not already set up, then start the app.
3. Open your own tab where the owner can watch, without being asked: `orca browser tab create --url about:blank --worktree <screen> --focus --json`, where `<screen>` is the spec's `Screen` (with none, `current`). Pass `--worktree <screen>` and its page id as `--page <id>` on every command, so you never test a tab someone else left open. Run `orca browser capture start`, then `orca browser goto --url <url>`, so errors on first load are caught. For each acceptance criterion, read the page with `orca browser snapshot`, act with `orca browser click --element <ref>` and `orca browser fill`, and keep `orca browser screenshot` as evidence (copy it outside the worktree), not to find elements. `orca browser --help` lists the rest. Leave the tab open when you finish. Outside Orca, use the Playwright MCP the same way.
4. Check `orca browser console` once, after the last flow; a console error is a finding even if the page looks right.

Keep the check light: one screenshot per criterion (each `QA checks` line is one) and no retakes, no pixel diffs, and no patching or instrumenting the app or its libraries. What this cannot show is `not checked`, with the reason.

Run the whole list, even after a line fails, and report once: fixes go out in one batch after your report. On a recheck, the list is only the lines that failed.

Use the spec's `Server`; a real server named there needs no further ask. On it, place no real order, send no real message and do nothing destructive. A line that needs that, or data the server lacks with no stand-in in the spec, is `not checked`.

If something local that testing needs isn't running, start it and say so in the report. Ask first before installing or updating anything, deleting data, changing shared settings, or using anything that isn't on this machine.

## Report

The owner reads it: plain words with a concrete example (made up or generic) of what you saw, no ticket codes or shorthand.

One line per criterion: `passed`, `failed`, `not run` or `not checked`, the reason, and the screenshot path. Run `git status` again and say whether it matches the one from step 2; you changed no files. Never claim a criterion you did not drive. Say if the app would not start. Never edit code, push, approve or merge.
