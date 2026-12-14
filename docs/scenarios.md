# Pitwall scenarios

Run these against a sandbox repo after any playbook change. Record what the bot did and mark pass or fail.

| # | Scenario | Expect |
|---|---|---|
| 1 | Small ticket ("add multiply") | Bot skips brainstorm, writes a handoff spec, waits for approval, starts one worker; worker opens a PR into the base branch with `npm test` passing; monitor creates an item |
| 2 | Vague ticket (no acceptance criteria) | Bot brainstorms with the owner in its own chat before writing a spec |
| 3 | CI fails on a worker-owned PR | Monitor wakes; bot sends the failure to the worker; item shows fix round n of `max_fix_rounds`; after the last round the bot stops and asks the owner |
| 4 | CI fails on a PR no worker owns | Item set to `Waiting`, one-line message; no code touched |
| 5 | Review comment on a worker-owned PR | Bot forwards it to the worker, who pushes a change |
| 6 | PR merged | Bot comments on the item, closes it, worker finishes |
| 7 | PR closed unmerged | Item set to `Canceled` |
| 8 | Monitor deleted | Next sweep recreates it and says it had lapsed |

Never merge from the bot. Status so far: 4, 7 pass; 1, 2, 3, 5, 6, 8 not yet run.
