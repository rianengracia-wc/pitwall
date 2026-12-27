# Worker habits borrowed from pstack

## Intent
Give a goal and have it carried through, using habits from Lauren Tan's pstack, while staying on superpowers.

## Non-goals
Installing pstack, a new "goal" skill, copying its playbooks, changing the plan gate or the ticket graph.

## Approaches
- **A (picked):** teach the three missing habits to workers through the handoff. Small; superpowers and approval unchanged. Only works through pitwall.
- **B:** a new goal skill that loops until done. Works without a ticket; more to build, overlaps the manager.
- **C:** copy pstack's playbooks. Most faithful; large, competes with superpowers.

## Design
One file changes: `skills/handoff-template/SKILL.md`, in our own words.

1. **Done check.** The spec gets `Done when:`, a command or observable result that the worker can check. The user sees it at the plan gate. The worker fixes and reruns until it passes, at most `max_fix_rounds` attempts (from the manifest; written into the spec). It never weakens the check. Out of attempts: stop and report what still fails.
2. **Bug proof.** For a bug, reproduce it before fixing, and paste the failing then passing output in the report. Use the running app where possible; passing unit tests alone is not proof. If it cannot be reproduced, say so.
3. **PR briefing.** Under 40 lines: Why, What changed, What could break, How it was checked. A project's own `pr` skill or PR template wins.

No manager change: a worker that gives up without a PR already moves the ticket to `waiting`.

## Check
`npm run validate`, then one bug ticket on a `pitwall-sandbox*` repo. The PR says what was not run.

## Left to the builder
Exact wording.
