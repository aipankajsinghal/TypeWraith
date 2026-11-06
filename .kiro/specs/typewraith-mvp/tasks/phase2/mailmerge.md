# Phase 2 — MailMerge

**Priority**: P2 (Phase 2; may start before submission once the core is stable, never blocks it)  
**Depends on**: M2, M4 complete, and the Phase 2 gate below  
**Status**: deferred  
**Requirements**: FR-013, FR-014

## Goal

After the core application is verified and deployed, add CSV-driven merge letters: deterministic `&field&` substitution, preview, and optional `.ai personalise` ghost text. None of this is required for the hackathon demo or submission.

## Why it moved

MailMerge is a demo inside a demo. It does not strengthen the core thesis (the document is the prompt) and would compete with the ghost-text, keymap, and storage work that the submission is judged on. It is the first Phase 2 feature, not part of the MVP gate.

## Deliverables

- `src/mailmerge/{csv-parser,template,generator,personalise}.ts`
- `src/components/MailMerge/{ImportCSV,Preview}.tsx`
- Unit tests for CSV, fields, substitution; E2E for preview + personalise (mocked)

## Subtasks

- [ ] `T-P2-01` — Parse CSV with Papa Parse (`header: true`, `skipEmptyLines`) and expose fields/rows (`FR-013-AC-1`, `FR-014-AC-1`)
- [ ] `T-P2-02` — Detect and validate `&field&` placeholders against CSV headers (`FR-013-AC-1`, `FR-014-AC-2`)
- [ ] `T-P2-03` — Render a single-letter preview with deterministic substitution (`FR-013-AC-2`, `FR-014-AC-4`)
- [ ] `T-P2-04` — Save templates in IndexedDB and extract used fields (`FR-014-AC-3`)
- [ ] `T-P2-05` — Implement `.ai personalise` as a ghost-text request using one row (`FR-013-AC-3`, `FR-014-AC-5`)
- [ ] `T-P2-06` — Process rows sequentially with progress and cancellation (`FR-014-AC-5`, `FR-014-AC-9`)
- [ ] `T-P2-07` — Navigate between generated letters and show substituted fields (`FR-014-AC-7`)
- [ ] `T-P2-08` — Enforce no-invention personalisation constraints and send only row data (`FR-014-AC-6`, `FR-014-AC-10`)
- [ ] `T-P2-09` — Export individual or batch letters with merge markers stripped (`FR-014-AC-8`)
- [ ] `T-P2-10` — Provide a "delete all MailMerge data" action (`FR-014-AC-10`)

## Gate

Phase 2 may begin once all of the following are true:

- every P0 subtask in `00`–`04`, `06`, and `07` that concerns core functionality is `[x]` and verified,
- the public application and Worker are deployed and reachable (`T-M7-16`), and
- the core demonstration is stable and has been rehearsed at least once.

MailMerge may be implemented before the Kiroween submission deadline. Incomplete Phase 2 work must never block testing, deployment, the demo video, or submission. If MailMerge is complete and verified before recording, include it as a short optional segment; if not, leave it out entirely and do not mention it in the demo.

## Notes

- Batch generation must respect the single-request constraint (`FR-007-AC-7`).
- AI personalisation remains preview-and-accept only.
- `papaparse` can stay out of `package.json` until this phase starts.
- Phase 1 must already expose `registerDotHandler` so adding `.ai personalise` does not require editor or keymap changes.
