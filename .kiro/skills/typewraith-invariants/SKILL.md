---
name: typewraith-invariants
description: Review TypeWraith changes against product and architectural invariants. Use when reviewing ghost text, AI, keymap, dot-command, storage, or export changes, or before a demo.
---

# TypeWraith Invariants Review

Check the following against the change. Cite file and line for each violation; do not rewrite code unless asked.

## AI safety

- Ghost text is a decoration only. The document is never modified before explicit acceptance (`FR-007-AC-1`).
- AI acceptance is exactly one CodeMirror transaction and one undo restores the original (`FR-007-AC-3`, `FR-012-AC-3`).
- Only one AI request is in flight; Phase 2 MailMerge batches must queue sequentially (`FR-007-AC-7`, `FR-014-AC-5`).
- Edits during streaming invalidate the suggestion; stale text never overwrites (`FR-007-AC-8`).
- `.ai`/`.ghost` never auto-execute on open or import (`FR-006-AC-9`).
- No provider credential or document text reaches the client or logs (`NFR-005`).

## Architecture

- `src/commands/`, `src/ai/ghost-text.ts`, and `src/mailmerge/` do not import React or CodeMirror.
- Ghost state lives in `src/ai/ghost-text.ts`; only `src/editor/decorations/ghost-text.ts` renders decorations.
- `src/commands/keymap.ts` is the single source of truth for bindings; no duplicate combo in a mode.
- The dot parser is pure and preserves unknown dot lines as text (`FR-006-AC-8`).

## Data and storage

- A recovery draft never overwrites the committed version (`FR-005-AC-8`).
- Snapshots retain at least the 5 most recent and survive ^KQ (`FR-005-AC-9`).
- Quota errors surface; the in-memory document is not cleared (`FR-005-AC-15`).

## Scope and demo

- Every P0 criterion is demoable; nothing from `tasks/p1-backlog.md` has leaked in before the P0 gate.
- The submission has a deployed public URL, and a local production build remains the recording fallback (`CON-004-AC-3`).
- The root `README.md` exists, is the GitHub landing page, and its live-app link matches the submitted URL (`CON-002-AC-6`).
- No "WordStar" branding in product UI (`CON-001-AC-2`).

## Output

Return a short table: invariant, pass/fail, evidence. If everything passes, say so and list the commands you ran.
