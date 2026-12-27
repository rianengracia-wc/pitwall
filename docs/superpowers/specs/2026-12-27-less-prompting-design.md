# Less prompting: review comments, resume, big goals, lessons

## Intent
The owner gives a goal and approves once. Review findings, dead workers and repeat mistakes are handled without them.

## Non-goals
A second reviewer on work projects (Claude review already does it), merge rights, new hooks, pitwall files added to a project repo for resume.

## Approaches
- **Extend the manager and handoff skills (picked):** reuses the monitor, items and retry limit.
- **A separate loop skill:** works without the manager, duplicates its state.
- **A polling script:** reliable timing, but new code to run and keep alive.

## Design, in build order

**1. Review comments.** Found on a work repo: Claude review is posted as a general PR comment, under a person's account, marked `<!-- claude-review -->`. The monitor watches only reviews and line comments.
- Add the `github.comment` event to the monitor.
- Trust by repo access, no names to configure: the owner and anyone with write access. Other bots are not trusted (they can repeat a stranger's text) unless listed in `review_apps`. Others go to the owner.
- From a trusted commenter, a clear change request is fixed without asking. A question goes to the owner; a "maybe later" is reported, not done.
- Outside the approved plan, or `max_fix_rounds` reached: tell the owner. Report what changed and whose comment caused it.
- On `merger: manager`, a "Request changes" blocks the merge until that reviewer clears it.

**2. Resume.** A worker records short progress notes on its task (`orca orchestration task-update --note`) and commits as it goes. If it dies, the manager starts a new one in the same worktree with the spec, the notes and `git log`. Each restart counts toward `max_fix_rounds`.

**3. Big goals.** The manager splits a goal into tasks with their order and a "Done when" each, shows them as one plan, and takes one approval. It then runs them within `concurrency`. A changed or added task needs a new yes.

**4. Lessons.** The worker's spec tells it to read `.workflow/learnings/` before starting, when that folder exists.

## Files
`skills/manager`, `skills/handoff-template`, `skills/vcs-github`, `skills/manager-init`.

## To confirm while building
The exact general-comment event name, and what wakes the manager when a worker dies. If nothing does, add a scheduled check.

## Check
One PR per item. `npm run validate`, then a sandbox run of each; each PR says what was not run.
