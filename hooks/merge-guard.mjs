// PreToolUse guard: a manager bot may merge only when its project.yaml says `merger: manager`.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// shortcut: matches the usual `gh` commands at the start of a command; other routes get through, branch protection is the real lock.
const gh = /(?:^|[;&|(\n])\s*(?:\w+=\S*\s+)*(?:rtk\s+(?:proxy\s+)?)?gh\s+/.source;
const merge = new RegExp(
  `${gh}(?:[^;&|\\n]*\\bpr\\s+merge\\b|api\\b[^;&|\\n]*(?:pulls/[^/\\s]+/merge\\b|mergePullRequest))`,
);

const botFolder = (dir) => {
  for (; dir; dir = dirname(dir) === dir ? "" : dirname(dir)) if (existsSync(join(dir, "bot.json"))) return dir;
};

const { tool_input, cwd } = JSON.parse(readFileSync(0, "utf8"));
const bot = botFolder(process.env.CLAUDE_PROJECT_DIR) ?? botFolder(cwd);

if (bot && merge.test(tool_input?.command ?? "")) {
  let merger;
  try {
    merger = /^merger:\s*["']?(\w+)/m.exec(readFileSync(join(bot, "project.yaml"), "utf8"))?.[1];
  } catch {}
  if (merger !== "manager") {
    console.error(
      `Blocked by pitwall: merger is ${merger ?? "not set"} in this bot's project.yaml, so this bot may not merge. The owner or a reviewer merges.`,
    );
    process.exit(2);
  }
}
