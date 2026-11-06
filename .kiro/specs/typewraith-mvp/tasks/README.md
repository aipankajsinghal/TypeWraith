# TypeWraith MVP — Task Index

**Version**: 1.0  
**Last Updated**: November 5, 2026  
**Implements**: `../requirements.md` v2.1 and `../design.md` v1.0  
**Status**: P0 tasks pending

This folder replaces a single large `tasks.md`. Each file is one milestone with its own subtasks. Work top to bottom; do not start a milestone until its dependency is green.

## File Map

| File | Milestone | Priority | Depends on |
|------|-----------|----------|------------|
| `00-scaffold.md` | M0 — Scaffold and tooling | P0 | — |
| `01-editor-core.md` | M1 — Editor, keymap, commands, undo | P0 | M0 |
| `02-storage-screens.md` | M2 — Storage, opening menu, recovery | P0 | M0, M1 |
| `03-dot-parser-export.md` | M3 — Dot parser, decorations, export | P0 | M1 |
| `04-ai-worker-ghost.md` | M4 — Worker, AI client, ghost text | P0 | M1, M3 |
| `06-polish.md` | M6 — Themes, status/ruler, Unicode, help | P0 / P1 | M1–M4 |
| `07-hardening-demo.md` | M7 — E2E, performance, docs, demo | P0 | M0–M6 |
| `p1-backlog.md` | P1 backlog | P1 | after all P0 |
| `phase2/mailmerge.md` | Phase 2 — MailMerge | P2 (post-MVP) | M2, M4 |
| `_template.md` | New subtask file template | — | — |

## Status Legend

- `[ ]` not started
- `[~]` in progress
- `[x]` done and verified
- `[!]` blocked (write the blocker inline)

Update the checkbox in the file, not this index. Change a milestone's `Status:` line when all its P0 subtasks are `[x]`.

## Task ID Convention

`T-<milestone>-<nn>` (for example `T-M1-99`). Reference requirement IDs (`FR-001-AC-1`) in the task line so tests and traceability stay linked.

## Definition of Done (every milestone)

1. All P0 subtasks checked.
2. `npm run typecheck`, `npm run lint`, `npm run test:unit`, and `npm run build` pass.
3. New behaviour has a unit test (pure modules) or an E2E test (user behaviour).
4. `docs/KEYS.md` / `docs/DOT_COMMANDS.md` updated if bindings or directives changed.
5. No new `any` without a justification comment.

## Kiro Integration

- `../tasks.md` is generated from these files by `scripts/build-kiro-tasks.mjs`, so Kiro's `/spec run typewraith-mvp` sees one checkbox per subtask, not just milestone headers. Regenerate after editing any subtask.
- `.kiro/hooks/*.json` automate lint-on-save, the pure-module boundary check, post-task verification, and session-start repo context.
- `.kiro/skills/typewraith-invariants/` is the on-demand review checklist for AI, keymap, storage, and scope invariants.
- `.kiro/skills/demo-rehearsal/` is the pre-record checklist and 3-minute script.
- `.kiro/skills/{dot-command-author,keymap-author,ai-prompt-author}/` are the repeatable workflows for the three most-changed areas.
- `.kiro/agents/reviewer.md` is a read-only reviewer; `.kiro/steering/testing.md` loads only around test files.
- `.kiro/specs/bugfix-template/` is the starting point for a Kiro bugfix spec; copy it per real bug.

## Working Rules

- Build the vertical slice first: M0 → M1 → M3 → M4 (editor, dot command, ghost accept/undo). Do not try to generate all features at once.
- Enforce the P0 gate: finish `00`–`04`, `06`, and `07` before pulling anything from `p1-backlog.md`.
- Phase 2 (MailMerge) is not a dependency of M6 or M7. A failed or unfinished MailMerge must not block testing, deployment, the video, or submission.
- Keep pure modules (`commands/`, `ai/ghost-text.ts`, `mailmerge/`) free of React and CodeMirror imports. Command execution adapters live in `src/editor/`.
- One task should be small enough to finish and verify in a single sitting.
- If an implementation deviates from `../design.md`, update the design first, then the task.
