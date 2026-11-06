# M3 — Dot Parser, Decorations, Export

**Priority**: P0  
**Depends on**: M1  
**Status**: complete  
**Requirements**: FR-006-AC-1, FR-006-AC-2, FR-006-AC-8, FR-006-AC-10, FR-006-AC-11, FR-010

## Goal

Dot commands are recognized, dimmed, target-resolvable, preserved when unknown, and stripped correctly on export.

## Deliverables

- `src/commands/dot-parser.ts` (pure, no DOM)
- `src/editor/decorations/dot-lines.ts`
- `src/export/{markdown,plaintext}.ts`
- `tests/unit/commands/dot-parser.test.ts`
- `tests/unit/export/*.test.ts`
- `tests/fixtures/documents/*.txt`

## Subtasks

- [x] `T-M3-01` — Define `ParsedDot` types and `parseLine`/`parseDocument` (`FR-006-AC-1`)
- [x] `T-M3-02` — Parse classic commands: `.pa`, `.he`, `.fo`, `.lm`, `.rm`, `.cp` (`FR-006-AC-2`)
- [x] `T-M3-03` — Parse `.ai` instructions and `.ghost [n]` (`FR-006-AC-3`, `FR-006-AC-7`)
- [x] `T-M3-04` — Return unknown dot lines as `unknown` and never drop them (`FR-006-AC-8`)
- [x] `T-M3-05` — Implement `resolveTarget`: selection → directive-line next paragraph → cursor paragraph → null (`FR-006-AC-10`)
- [x] `T-M3-06` — Add dot-line dimming via a ViewPlugin, excluding unknown lines (`FR-006-AC-1`, `FR-006-AC-8`)
- [x] `T-M3-07` — Implement Markdown export with `.pa` → `---` and AI/formatting stripped (`FR-010-AC-1`, `FR-010-AC-3`)
- [x] `T-M3-08` — Implement plain-text export with `.pa` → `\f` (`FR-010-AC-2`)
- [x] `T-M3-09` — Implement source-preserving export (`FR-010-AC-4`)
- [x] `T-M3-10` — Add fixtures for CRLF, leading spaces, malformed margins, unknown commands
- [x] `T-M3-11` — Add export UI entries (menu or palette) without a mouse-only dependency
- [x] `T-M3-12` — Add a separate `resolveGhostInsertion` for `.ghost`: preceding context + anchor after the directive, valid at EOF (`FR-006-AC-10`)
- [x] `T-M3-13` — Expose `registerDotHandler` so Phase 2 directives can be added without editor/keymap changes (`design.md` §4.3)
- [x] `T-M3-14` — Property tests: arbitrary text (CRLF, Unicode, lone dots) round-trips through parse + source export unchanged; unknown dot lines survive every rendered export (`NFR-007-AC-6`, `FR-006-AC-8`, `FR-010-AC-4`)
- [x] `T-M3-15` — Property test: `resolveGhostInsertion` returns an in-bounds anchor for any document, including `.ghost` as the final line with no trailing newline (`FR-006-AC-10`)

## Tests

- Unit: all commands, unknown preserved, `.ghost` default/count, selection vs directive-line vs cursor targets, export stripping.
- E2E: export a document with all dot types; unknown lines survive.

## Definition of Done

- [ ] All subtasks complete
- [ ] Parser has zero DOM/React/CodeMirror imports
- [ ] Parser tests cover every `ParsedDot` variant
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- `.ai`/`.ghost` are instructions, not content; rendered export must omit them (`FR-006-AC-11`).
- Do not auto-execute directives on open/import (`FR-006-AC-9`).
