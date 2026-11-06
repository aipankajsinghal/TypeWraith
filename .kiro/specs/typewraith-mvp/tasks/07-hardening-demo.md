# M7 — Hardening and Demo

**Priority**: P0  
**Depends on**: M0–M4, M6  
**Status**: in progress (code, tests, docs, deployment, screenshots, and GIF done; rehearsal, video, repo, and posts pending)  
**Requirements**: NFR-001, NFR-004, NFR-007, CON-002, CON-004

## Goal

The P0 demo is reliable: tests cover the critical paths, performance is acceptable, docs are submission-ready, the frontend and Worker are deployed to a public URL, and the 3-minute rehearsal works offline for non-AI features.

## Deliverables

- Complete P0 Playwright suite under `tests/e2e/`
- Cloudflare deploy config (Workers static assets or Pages, per the M0 decision) plus the deployed Worker
- A verified public app URL and submission asset list
- Root `README.md` as the GitHub landing page
- Performance fixtures and a measurement note
- `docs/{README,KEYS,DOT_COMMANDS,DEVLOG,KIRO_USAGE}.md` (`MAILMERGE.md` is Phase 2)
- Demo script and known-limitations note

## Subtasks

- [x] `T-M7-01` — E2E: boot → new document → diamond typing → block move → undo (`FR-001`…`FR-004`, `FR-012`)
- [x] `T-M7-02` — E2E: save/reload/recovery (`FR-005`)
- [x] `T-M7-03` — E2E: dot export and unknown-line preservation (`FR-010`)
- [x] `T-M7-04` — E2E: AI ghost accept + one-undo + Escape cancel + stale invalidation (mocked) (`FR-007`)
- [x] `T-M7-06` — Performance: 100k-character typing stays within the frame budget (`NFR-001-AC-1`)
- [x] `T-M7-07` — Offline: load, disable network, verify editing and AI-unavailable state (`NFR-004-AC-1`, `NFR-004-AC-3`)
- [x] `T-M7-08` — Verify the production build loads under 3s locally (`NFR-001-AC-3`)
- [x] `T-M7-09` — Write `docs/KIRO_USAGE.md`: specs, steering, hooks, skills, custom agent, PBT, and MCP usage (`CON-002-AC-2`)
- [x] `T-M7-10` — Write `docs/README.md`, `docs/DOT_COMMANDS.md`, and `docs/DEVLOG.md`
- [x] `T-M7-21` — Finalize the root `README.md`: pitch, live app link, screenshot/GIF, keyboard controls, dot-command guide, architecture summary, run/deploy steps, how Kiro was used with a link to `docs/KIRO_USAGE.md`, known limitations, license, historical WordStar note (`CON-002-AC-6`)
- [ ] `T-M7-22` — Verify the README live-app link, repo URL, and license match the submitted Devpost URLs (`CON-002-AC-6`)
- [x] `T-M7-11` — Confirm `.kiro/` is committed and `untitled-project/` is removed or ignored (`CON-002-AC-1`)
- [ ] `T-M7-12` — Rehearse the 3-minute demo twice, including an offline segment (`CON-004-AC-1`)
- [x] `T-M7-13` — Record known limitations in the README (`CON-004-AC-2`)
- [x] `T-M7-14` — Add the Cloudflare deploy config (Workers static assets or Pages per M0 decision) with SPA fallback and base path (`CON-004-AC-3`)
- [x] `T-M7-15` — Deploy the Worker and set `ALLOWED_ORIGINS` to the public frontend origin (`CON-004-AC-3`, `NFR-005-AC-5`)
- [x] `T-M7-16` — Deploy the frontend and verify the public URL in a private window, including one real AI request (`CON-004-AC-3`)
- [ ] `T-M7-17` — Confirm the deployment stays available and free to test through the judging period (`CON-004-AC-3`)
- [ ] `T-M7-18` — Add an OSI license and confirm the repo is public with `.kiro/` at the root (`CON-002-AC-4`)
- [ ] `T-M7-19` — Record the public URL, repo URL, and video URL in the submission notes (`CON-002-AC-5`)
- [x] `T-M7-20` — Document PBT evidence in `docs/KIRO_USAGE.md`: which properties exist, what they caught, and how they compared with example tests (`NFR-007-AC-6`, `CON-002-AC-5`)
- [ ] `T-M7-23` — Use the Playwright MCP against the running app to drive the demo flow and record what it caught or enabled in `docs/KIRO_USAGE.md` (`CON-002-AC-7`)
- [ ] `T-M7-24` — Publish a public blog post about TypeWraith and Kiro, noting it was written for Kiroween 2026, and record its URL (`CON-002-AC-7`; bonus, non-blocking)
- [ ] `T-M7-25` — Publish a public social post beginning with `#KiroweenHackathon26`, and record its URL (`CON-002-AC-7`; bonus, non-blocking)

## Tests

- E2E: every P0 demo step is automated at least once.
- Manual: one full rehearsal on the demo machine with network disabled after load.

## Definition of Done

- [ ] All P0 E2E specs pass in CI
- [ ] Performance fixtures meet the MVP targets or the deviation is documented
- [ ] Submission docs exist and `docs/KIRO_USAGE.md` is complete
- [ ] Root `README.md` is finalized and its links match the submission
- [ ] Public app URL is deployed, reachable, and tested in a private window
- [ ] Demo rehearsed end to end
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- A mocked AI stream is acceptable for E2E; the live demo uses the real Worker.
- If the demo machine lacks a working Worker, use a pre-recorded AI segment only as a fallback and say so.
- The public URL is a submission requirement. Keep the frontend and Worker free and reachable through the judging period; a local build is only the recording fallback.
- Hosting is decided: Cloudflare (Workers static assets preferred, Pages as the alternative). The M0 deploy task confirms which; the empty shell must deploy before feature work.
- MailMerge E2E moved to Phase 2 (`tasks/phase2/mailmerge.md`); `T-M7-05` is retired and must not be recreated in the MVP.
