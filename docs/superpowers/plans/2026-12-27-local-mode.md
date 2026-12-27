# Local mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** `vcs: local` runs the Pitwall flow on a repo with no remote.
**Spec:** `docs/superpowers/specs/2026-12-27-local-mode-design.md`
**Global constraints:** playbook rules live only in `skills/manager/SKILL.md`; the adapter holds commands. Never disturb the owner's unsaved work.
**Review focus:** dirty or wrong-branch main folder at merge time; base moved after review; `git merge-base`/`--abort` caught by the guard; owner squash-merge; `test` empty or "true".

- [ ] Task 1: guard blocks `git merge` (test first). Files: `hooks/merge-guard.mjs`, `hooks/merge-guard.test.mjs`. Check: `node --test hooks/merge-guard.test.mjs`.
- [ ] Task 2: `skills/vcs-local/SKILL.md`; "Local mode" section in the manager skill; init, template, README. Check: `npm run validate`.
