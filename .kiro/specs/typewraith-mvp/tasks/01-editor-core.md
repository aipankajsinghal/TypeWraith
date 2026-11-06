# M1 — Editor, Keymap, Commands, Undo

**Priority**: P0  
**Depends on**: M0  
**Status**: in progress (pure command engine done; CodeMirror integration next)  
**Requirements**: FR-001, FR-002, FR-003, FR-004, FR-008, FR-009 (status/prefix), FR-012

## Goal

A working keyboard-first editor: diamond cursor, ^Q motion, deletion, block operations, multi-key prefixes, and single-step undo/redo.

## Deliverables

- `src/editor/cm-setup.ts`, `src/editor/extensions.ts`, `src/editor/theme-retro.ts`
- `src/editor/decorations/block-highlight.ts`
- `src/commands/keymap.ts` (single source of truth)
- `src/commands/state-machine.ts`
- `src/commands/registry.ts`, `src/commands/handlers/{cursor,block,find,reflow}.ts`
- `src/editor/command-adapter.ts` (the only CodeMirror command executor)
- `src/commands/modes/{classic,compatible}.ts`
- `src/components/{Editor,StatusBar}.tsx`
- Unit tests for keymap and sequence machine; E2E for keyboard and blocks

## Subtasks

- [ ] `T-M1-01` — Build the CodeMirror 6 editor with history, line numbers off, and a replaceable theme compartment (`FR-012-AC-5`)
- [x] `T-M1-02` — Author `keymap.ts` with all bindings, `mode` fields, and descriptions (`FR-008-AC-6`)
- [x] `T-M1-03` — Implement `resolveBindings(mode)` and the duplicate-binding test (`FR-008-AC-9`)
- [x] `T-M1-04` — Implement the pure `KeySequenceMachine` for ^K/^Q/^O prefixes with a 600ms menu callback (`FR-002-AC-5`, `FR-009-AC-3`)
- [ ] `T-M1-05` — Wire one CodeMirror keymap handler that feeds the machine and calls `preventDefault()` (`FR-008-AC-2`)
- [ ] `T-M1-06` — Implement diamond keys, word motion, page motion, and arrow-key alternates (`FR-001-AC-1`…`FR-001-AC-9`)
- [ ] `T-M1-07` — Implement ^Q line/document extremes (`FR-002-AC-1`…`FR-002-AC-4`)
- [ ] `T-M1-08` — Implement delete char/word/line and Backspace (`FR-003-AC-1`…`FR-003-AC-4`)
- [ ] `T-M1-09` — Implement block begin/end state and highlighting (`FR-004-AC-1`, `FR-004-AC-2`, `FR-004-AC-7`)
- [ ] `T-M1-10` — Implement block copy/move/delete/hide as transactions (`FR-004-AC-3`…`FR-004-AC-6`)
- [ ] `T-M1-11` — Implement undo/redo bindings over CodeMirror history (`FR-012-AC-1`, `FR-012-AC-2`, `FR-012-AC-4`)
- [ ] `T-M1-12` — Add the status line skeleton (file name, line, column, mode, AI state placeholder) (`FR-009-AC-1`)
- [ ] `T-M1-13` — Add the prefix-menu overlay component driven by the machine (`FR-009-AC-3`)
- [ ] `T-M1-14` — Generate `docs/KEYS.md` from `keymap.ts`
- [ ] `T-M1-15` — Add `src/editor/command-adapter.ts`; commands return intents, never import CodeMirror (`design.md` §4.3)
- [ ] `T-M1-16` — Add a test that `src/commands/` has no React/CodeMirror imports
- [x] `T-M1-17` — Property test: for arbitrary key streams the sequence machine never throws and Escape always clears the pending prefix (`NFR-007-AC-6`, `FR-002-AC-5`)

## Tests

- Unit: no duplicate combos per mode; every command has at least one binding; ^K/^Q/^O timeout and Escape reset.
- E2E: diamond navigation; block mark/copy/move/delete; undo/redo of a block move.

## Definition of Done

- [ ] All subtasks complete
- [ ] `keymap.ts` is the only place bindings are declared
- [ ] Keyboard interpreter is unit-tested without DOM
- [ ] Compatible mode works in Chromium without fullscreen
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- Classic fullscreen + Keyboard Lock is P1 (`FR-020`); do not block M1 on it.
- Esc must leave no pending prefix state behind.
