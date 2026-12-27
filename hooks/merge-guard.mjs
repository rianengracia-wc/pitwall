// PreToolUse guard: a manager bot may merge only when its project.yaml says `merger: manager`.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// shortcut: reads the command as text, so `bash -c`, scripts and other tools get through; branch protection is the real lock.
const start = /(?:^|[;&|(){}\n`!]|\b(?:then|do|else|command|env|exec|time|xargs|rtk|proxy)\s)\s*(?:\w+=\S*\s+)*(?:\S*\/)?/.source;
const flags = /(?:\s+-\S+(?:[ =](?!(?:pr|merge|api)\b)[^\s;&|-][^\s;&|]*)?)*/.source;
const prMerge = new RegExp(`${start}gh${flags}\\s+pr${flags}\\s+merge\\b(?![^;&|\\n]*--help)`);
const apiCall = new RegExp(`${start}gh${flags}\\s+api\\b[^;&|\\n]*`, "g");
// Local merges (vcs: local). merge-base, merge-tree and --abort change nothing that needs a merger.
// shortcut: cherry-pick, rebase, reset or `fetch . a:b` get through, and a repo with no remote has no branch protection behind this.
const gitMerge = new RegExp(
  `${start}git${flags}\\s+(?:merge(?![-\\w])(?![^;&|\\n]*\\s--(?:help|abort)(?![-\\w]))|pull${flags}\\s+\\.(?=\\s))`,
);

// Drop heredoc bodies and quoted sentences, so text that only mentions a merge is not read as one.
const code = (command) =>
  command
    .replace(/\\\n/g, " ")
    .replace(/<<-?\s*["']?(\w+)["']?([^\n]*)\n[\s\S]*?\n\s*\1\b/g, "$2")
    .replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, (quoted) => (/\s/.test(quoted) ? "Q" : quoted.slice(1, -1)));

const merges = (command) => {
  const text = code(command);
  if (prMerge.test(text) || gitMerge.test(text)) return true;
  return (text.match(apiCall) ?? []).some(
    (call) =>
      (/pulls\/[^/\s]+\/merge\b/.test(call) && /(?:-X|--method)\s*=?\s*PUT\b/i.test(call)) ||
      (/\bgraphql\b/.test(call) && /mergePullRequest|enablePullRequestAutoMerge/.test(command)),
  );
};

const botFolder = (dir) => {
  for (; dir; dir = dirname(dir) === dir ? "" : dirname(dir)) if (existsSync(join(dir, "bot.json"))) return dir;
};

const read = (path) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

let input = {};
try {
  input = JSON.parse(read(0));
} catch {} // not a tool call we understand: stay out of the way

const bot = botFolder(process.env.CLAUDE_PROJECT_DIR) ?? botFolder(input.cwd);

if (bot && merges(input.tool_input?.command ?? "")) {
  const merger = /^merger:\s*["']?(\w+)/m.exec(read(join(bot, "project.yaml")))?.[1];
  if (merger !== "manager") {
    console.error(
      `Blocked by pitwall: merger is ${merger ?? "not set"} in this bot's project.yaml, so this bot may not merge. The owner or a reviewer merges.`,
    );
    process.exit(2);
  }
}
