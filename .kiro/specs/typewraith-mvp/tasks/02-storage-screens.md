# M2 — Storage, Opening Menu, Recovery

**Priority**: P0  
**Depends on**: M0, M1  
**Status**: pending  
**Requirements**: FR-005, FR-011-AC-1, FR-008-AC-3

## Goal

Documents persist across reloads and autosave/recovery is visible and correct. The opening menu can create, open, import, and delete documents. Snapshots are created and retained in the MVP; the snapshot browser UI is P1.

## Deliverables

- `src/storage/{db,documents,autosave,recovery,preferences,snapshots}.ts`
- `src/components/{BootScreen,OpeningMenu}.tsx`
- `src/hooks/useStorage.ts`
- Unit tests for document lifecycle; E2E for save/reload/recovery

## Subtasks

- [ ] `T-M2-01` — Define the Dexie v1 schema from `design.md` §3.6 (`FR-005-AC-1`)
- [ ] `T-M2-02` — Implement document CRUD and explicit commit (`FR-005-AC-1`, `FR-005-AC-2`)
- [ ] `T-M2-03` — Implement the opening menu list with new/open/import (`FR-005-AC-4`…`FR-005-AC-7`)
- [ ] `T-M2-04` — Implement document deletion with confirmation (`FR-005-AC-13`)
- [ ] `T-M2-05` — Implement the 5s-idle recovery draft that never overwrites the committed version (`FR-005-AC-8`)
- [ ] `T-M2-06` — Implement the 2-minute durable snapshot and 5-snapshot retention (`FR-005-AC-9`)
- [ ] `T-M2-07` — Implement ^KQ discard semantics: restore the last explicit save, not the newest snapshot (`FR-005-AC-3`, `FR-005-AC-10`)
- [ ] `T-M2-08` — Implement startup recovery detection and the recover/discard prompt (`FR-005-AC-11`)
- [ ] `T-M2-10` — Request persistent storage and surface quota errors (`FR-005-AC-15`)
- [ ] `T-M2-11` — Persist keyboard mode and theme preferences (`FR-008-AC-3`)
- [ ] `T-M2-12` — Build the boot screen with skip-on-key and 2–3s transition (`FR-011-AC-1`)
- [ ] `T-M2-13` — Add the explicit export warning for browser storage (`FR-005-AC-12`)
- [ ] `T-M2-14` — Add `useStorage` wiring so the editor loads/saves without prop drilling
- [ ] `T-M2-15` — Ensure snapshots never advance `committedRev`/`committedAt`; test ^KQ after a snapshot (`FR-005-AC-9`, `FR-005-AC-10`)

### P1 (only after the P0 gate)

- [ ] `T-M2-09` — Implement snapshot listing and reversion from the opening menu (`FR-027-AC-1`, `FR-027-AC-2`, `FR-005-AC-14`)

## Tests

- Unit: commit/draft/snapshot transitions; retention keeps exactly 5; recovery compares timestamps; ^KQ discards the draft and restores the last explicit save; a snapshot does not advance the commit.
- E2E: create → type → save → reload → content intact; simulated crash → recovery prompt. (Snapshot browser UI is P1.)

## Definition of Done

- [ ] All subtasks complete
- [ ] A draft never overwrites a committed version
- [ ] Snapshot retention is unit-tested
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- Multi-tab is intentionally uncoordinated (last write wins). Do not add BroadcastChannel in MVP.
- Quota errors must never clear the in-memory document.
