# Merge guard hook

## Intent
The owner can leave a bot running without it merging where it may not. A written rule was already skipped once (plan approval), so the merge rule gets a check in code.

## Non-goals
Enforcing plan approval or the other merge conditions, guarding the owner's own sessions, non-Claude agents, a complete security boundary.

## Approaches
- **Hook in the plugin (picked):** applies to every project with pitwall, nothing to switch on. Claude Code only.
- **GitHub branch protection:** a real lock, but set up per repo and it also blocks `merger: manager`.
- **Instruction only (today):** no code, can be skipped.

## Design
A `PreToolUse` hook on shell commands, `hooks/hooks.json` plus one script with no dependencies.

- **Matches** merge commands: `gh pr merge`, and `gh api` calls to a pull request's `/merge` endpoint.
- **Applies** only in a bot folder (the working folder or a parent has `bot.json`). Elsewhere it does nothing.
- **Allows** when that folder's `project.yaml` says `merger: manager`.
- **Blocks** otherwise, including a missing or unreadable file, with a message saying who merges. This also blocks a bot the owner asks to merge on such a project.
- **Never** blocks any other command.

## Risk
A merge run another way (another tool, a script file, a changed directory) gets through. Workers run outside the bot folder and are not covered.

## Check
A test for the script: blocked for `owner`, `others`, missing file; allowed for `manager`; ignored outside a bot folder and for other commands. Then one real blocked attempt on `pitwall-sandbox-2`.
