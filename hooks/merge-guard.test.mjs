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
  "gh pr merge 5 --squash",
  "cd repo && gh pr merge 5",
  "rtk gh -R o/r pr merge 5",
  "GH_TOKEN=x gh pr merge 5",
  "gh api -X PUT repos/o/r/pulls/5/merge",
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
  for (const command of ["gh pr view 5", "git merge develop", 'git commit -m "docs: gh pr merge rules"'])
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
