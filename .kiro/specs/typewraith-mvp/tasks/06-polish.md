# M6 — Polish: Themes, Status, Unicode

**Priority**: P0 core / P1 extras  
**Depends on**: M1–M4  
**Status**: complete (P1 polish remains)  
**Requirements**: FR-009, FR-011, NFR-003, NFR-007-AC-3 (P0); FR-015, FR-016, FR-018, FR-019, FR-022 (P1)

## Goal

The app looks like a phosphor terminal and reports positions correctly for Unicode. The ruler, help-delay setting, and in-app help screen are P1; the MVP ships `docs/KEYS.md` and the on-screen prefix menus instead.

## Deliverables

- `src/theme/{index,green-phosphor,amber-phosphor}.ts`
- `src/components/PrefixMenu.tsx`
- `src/utils/{unicode,text}.ts`
- `tests/unit/unicode/*.test.ts`
- `docs/KEYS.md` (generated), `docs/DOT_COMMANDS.md`

## Subtasks

### P0

- [x] `T-M6-01` — Implement green and amber phosphor themes with the CSS variables (`FR-011-AC-2`, `FR-011-AC-3`)
- [x] `T-M6-02` — Implement theme toggle and persistence (`FR-011-AC-4`)
- [x] `T-M6-03` — Implement grapheme-aware line/column reporting with `Intl.Segmenter` fallback (`FR-009-AC-6`)
- [x] `T-M6-04` — Add Hindi and combining-character fixtures plus example and property tests: columns never exceed grapheme length and are monotonic along a line (`NFR-007-AC-3`, `NFR-007-AC-6`)
- [x] `T-M6-05` — Implement the insert/overwrite toggle on the Insert key only (no Ctrl/Alt binding) and show it in the status line (`FR-009-AC-5`)
- [x] `T-M6-08` — Generate `docs/KEYS.md` from `keymap.ts` (`FR-008-AC-6`)

### P1 (only after the P0 gate)

- [ ] `T-M6-06` — Implement the basic ruler with margins and 8-column tab stops (`FR-009-AC-2`)
- [ ] `T-M6-07` — Implement the help-delay setting (^JH / Alt+J H) and persistence (`FR-009-AC-4`)
- [ ] `T-M6-15` — Implement the in-app help screen generated from `keymap.ts` (`FR-019-AC-1`)
- [ ] `T-M6-09` — Implement find/replace with whole-word, ignore-case, and regex (`FR-015-AC-1`…`AC-6`)
- [ ] `T-M6-10` — Implement ^B paragraph reflow honoring `.lm`/`.rm` (`FR-016-AC-1`…`AC-4`)
- [ ] `T-M6-11` — Implement print-to-PDF rendering (`FR-018-AC-1`…`AC-3`)
- [ ] `T-M6-12` — Add configurable tab stops and `.tb`-style persistence (`FR-022-AC-2`, `FR-022-AC-3`)
- [ ] `T-M6-13` — Add a third theme (`FR-019-AC-2`)
- [ ] `T-M6-14` — Improve paragraph spacing/layout (`FR-019-AC-3`)

## Tests

- Unit: grapheme columns for Hindi, emoji ZWJ, combining marks (example and property tests).
- E2E: theme toggle persists; overwrite mode overwrites and Ctrl+V paste still works.

## Definition of Done

- [ ] P0 subtasks complete and verified
- [ ] Unicode position tests are deterministic across runs
- [ ] `docs/KEYS.md` matches `keymap.ts`
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- Do not start P1 polish until M0–M4, M6's P0 subtasks, and M7 P0 tests are green. M5 (MailMerge) is Phase 2 and does not block this milestone.
- The prefix-menu delay is fixed at 600ms in the MVP.
- A page number is a display convention (`design.md` §3.8), not real pagination.
