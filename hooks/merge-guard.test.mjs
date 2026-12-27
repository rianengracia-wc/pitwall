import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "merge-guard.mjs");

const folder = (yaml, bot = true) => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  if (bot) writeFileSync(join(dir, "bot.json"), "{}");
  if (yaml !== undefined) writeFileSync(join(dir, "project.yaml"), yaml);
  return dir;
};
const run = (command, cwd, projectDir = "") =>
  spawnSync("node", [script], {
    input: JSON.stringify({ tool_input: { command }, cwd }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
  }).status;

const merges = [
  "git merge --no-ff abc123",
  "git merge fix--help-text",
  "git merge feat/--abort-button",
  "git pull . feat/x",
  "git -C /repo pull . feat/x",
  "git -C /repo merge feat/x",
  "cd /repo && rtk git merge feat/x",
  "gh pr merge 5 --squash",
  "cd repo && gh pr merge 5",
  "rtk gh -R o/r pr merge 5",
  "GH_TOKEN=x gh pr merge 5",
  "gh api -X PUT repos/o/r/pulls/5/merge",
  'gh api "repos/o/r/pulls/5/merge" --method=PUT',
  "if gh pr checks 5; then gh pr merge 5; fi",
  "for p in 5 6; do gh pr merge $p; done",
  "command gh pr merge 5",
  "env GH_TOKEN=x gh pr merge 5",
  'GH_TOKEN="$(cat t)" gh pr merge 5',
  "/opt/homebrew/bin/gh pr merge 5",
  "gh pr --repo o/r merge 5",
  "echo 5 | xargs gh pr merge",
  "{ gh pr merge 5; }",
  "gh api graphql -f query='\n  mutation { mergePullRequest(input:{}) { clientMutationId } }'",
  "gh api graphql -f query='mutation{enablePullRequestAutoMerge(input:{})}'",
  "gh api graphql -f query='mutation{mergePullRequest(input:{})}'",
];

test("blocks merges unless the bot's merger is manager", () => {
  for (const yaml of ["merger: owner\n", "merger: others\n", "vcs: github\n", undefined]) {
    const dir = folder(yaml);
    for (const command of merges) assert.equal(run(command, dir), 2, `${yaml} ${command}`);
  }
});

test("allows merges when merger is manager", () => {
  const dir = folder("merger: manager   # confirmed\n");
  for (const command of merges) assert.equal(run(command, dir), 0, command);
});

test("leaves other commands alone", () => {
  const dir = folder("merger: owner\n");
  for (const command of [
    "gh pr view 5",
    "git merge-base --is-ancestor HEAD develop",
    "git merge-tree --write-tree develop feat/x",
    "git merge --abort",
    "git pull --ff-only",
    "git pull origin develop",
    "git log --merges",
    'git commit -m "docs: gh pr merge rules"',
    'git commit -m "fix: guard; gh pr merge rule"',
    'gh pr comment 5 --body "Owner, please merge with gh pr merge 5"',
    'gh pr list --search "pr merge"',
    'gh pr create --body "$(cat <<EOF\ngh pr merge 5\nEOF\n)"',
    "gh api repos/o/r/pulls/5/merge",
    "gh pr merge --help",
  ])
    assert.equal(run(command, dir), 0, command);
});

test("ignores sessions outside a bot folder", () => {
  assert.equal(run("gh pr merge 5", folder("merger: owner\n", false)), 0);
});

test("finds the bot folder from a subfolder or the session's start folder", () => {
  const dir = folder("merger: owner\n");
  mkdirSync(join(dir, "memory"));
  assert.equal(run("gh pr merge 5", join(dir, "memory")), 2);
  assert.equal(run("gh pr merge 5", tmpdir(), dir), 2);
});

test("stays quiet on input it cannot read", () => {
  assert.equal(spawnSync("node", [script], { input: "" }).status, 0);
});
