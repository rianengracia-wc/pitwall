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
- Add the general-comment event to the monitor.
- New setting `trusted_reviewers: [<login>]`. A comment from a trusted login, or from the owner, is fixed without asking: all findings, within the approved plan. Re-review comes from the reviewer's next comment.
- Anyone else, a finding outside the plan, or `max_fix_rounds` reached: tell the owner.
- On `merger: manager`, a trusted "Request changes" blocks the merge until a later verdict clears it.

**2. Resume.** A worker records short progress notes on its task (`orca orchestration task-update --note`) and commits as it goes. If it dies, the manager starts a new one in the same worktree with the spec, the notes and `git log`. Each restart counts toward `max_fix_rounds`.

**3. Big goals.** The manager splits a goal into tasks with their order and a "Done when" each, shows them as one plan, and takes one approval. It then runs them within `concurrency`. A changed or added task needs a new yes.

**4. Lessons.** The worker's spec tells it to read `.workflow/learnings/` before starting, when that folder exists.

## Files
`skills/manager`, `skills/handoff-template`, `skills/vcs-github`, `templates/project.yaml`.

## To confirm while building
The exact general-comment event name, and what wakes the manager when a worker dies. If nothing does, add a scheduled check.

## Check
One PR per item. `npm run validate`, then a sandbox run of each; each PR says what was not run.
