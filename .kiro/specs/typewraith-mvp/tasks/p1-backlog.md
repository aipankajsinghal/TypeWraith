# P1 Backlog (After the P0 Gate)

**Priority**: P1  
**Status**: not started  
**Rule**: Do not pull anything here until every P0 subtask in `00`–`04`, `06`, and `07` is `[x]`.

P1 requirements are defined in `../requirements.md`. This file only orders them. MailMerge is not here; it is Phase 2.

## Order

1. `T-P1-01` — Find/replace with whole-word, ignore-case, regex, repeat (`FR-015`)
2. `T-P1-02` — Paragraph reflow and margin handling (`FR-016`)
3. `T-P1-03` — Review-type proofreading with annotations (`FR-017`)
4. `T-P1-04` — Print to PDF (`FR-018`)
5. `T-P1-05` — In-app help screen, adjustable prefix-menu delay, third theme, formatting polish (`FR-019`, `FR-009-AC-4`)
6. `T-P1-06` — Classic fullscreen + Keyboard Lock with fallback (`FR-020`)
7. `T-P1-07` — Service worker offline shell with update prompt (`FR-021`)
8. `T-P1-08` — Ruler and configurable tab stops (`FR-022`, `FR-009-AC-2`)
9. `T-P1-09` — Snapshot browser and reversion UI (`FR-027`, `FR-005-AC-14`; see `T-M2-09`)
10. `T-P1-10` — Large-document performance: 500,000-character target (`NFR-001-AC-2`)

## Phase 2 (P2, post-MVP)

1. MailMerge (`FR-013`, `FR-014`) → [phase2/mailmerge.md](phase2/mailmerge.md) — start here
2. Legacy WordStar import (`FR-023`)
3. DOCX round-tripping (`FR-024`)
4. Persistent `.ghost on` (`FR-025`)
5. Collaboration/cloud/native (`FR-026`)

## Notes

- Every P1 item still needs a unit or E2E test and a docs update.
- Re-check the P0 demo after each P1 entry to avoid regressions.
