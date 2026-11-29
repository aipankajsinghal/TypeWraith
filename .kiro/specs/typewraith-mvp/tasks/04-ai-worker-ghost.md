# M4 — Worker, AI Client, Ghost Text

**Priority**: P0  
**Depends on**: M1, M3  
**Status**: in progress (only T-M4-18, provider spending caps and real-provider error mapping, remains)  
**Requirements**: FR-006-AC-3…AC-9, FR-007, FR-008-AC-7, NFR-005

## Goal

^OA streams an AI suggestion into ghost text; accept is one undoable transaction; Escape cancels; stale suggestions never overwrite edits.

## Deliverables

- `worker/src/{index,rate-limit,prompts}.ts`, `worker/src/providers/{provider,workers-ai,openai,anthropic}.ts`
- `worker/wrangler.toml`, `worker/package.json`, `worker/tsconfig.json`
- `src/ai/{client,ghost-text,types}.ts`
- `src/editor/decorations/ghost-text.ts`
- `src/commands/handlers/ai.ts`
- Unit tests for ghost lifecycle and SSE parsing; E2E with a mock stream

## Subtasks

- [x] `T-M4-01` — Scaffold the Worker: route, JSON validation, CORS allowlist, body size limit (`NFR-005-AC-5`)
- [x] `T-M4-02` — Add KV rate limiting (20/min/IP, TTL 120) and `429` + `Retry-After` (`NFR-005-AC-5`)
- [x] `T-M4-03` — Implement the Workers AI adapter and the provider interface (`design.md` §3.1)
- [x] `T-M4-04` — Implement SSE emission: `meta`, `delta`, `done`, `error`, `: ping` (`design.md` §3.2)
- [x] `T-M4-05` — Add prompt builders for tighten/tone/translate/proofread/summarize/ghost (`design.md` §3.3; personalise is Phase 2)
- [x] `T-M4-06` — Implement incremental SSE parsing in `src/ai/client.ts` with `AbortSignal` support
- [x] `T-M4-07` — Implement the pure ghost state machine and one-request constraint (`FR-007-AC-2`, `FR-007-AC-7`)
- [x] `T-M4-08` — Render ghost decorations and original-range highlighting (`FR-007-AC-1`)
- [x] `T-M4-09` — Wire ^OA: resolve target, start request, stream deltas (`FR-006-AC-4`, `FR-006-AC-9`)
- [x] `T-M4-10` — Accept replace/insert as one transaction (`FR-007-AC-3`, `FR-007-AC-4`)
- [x] `T-M4-11` — Reject and cancel on Escape with AbortController (`FR-007-AC-5`, `FR-007-AC-6`)
- [x] `T-M4-12` — Implement stale invalidation and position remapping (`FR-007-AC-8`, `FR-007-AC-11`)
- [x] `T-M4-13` — Network/timeout/429 error handling and status-line messages (`FR-007-AC-9`, `FR-007-AC-10`)
- [x] `T-M4-14` — Ensure no document text is logged by the Worker (`NFR-005-AC-4`, `NFR-005-AC-3`)
- [x] `T-M4-15` — Add a local mock stream server for E2E so tests do not call a real model
- [x] `T-M4-16` — Verify `@cf/meta/llama-3.1-8b-instruct-fp8` (or a supported replacement) in the actual Cloudflare account; set `AI_MODEL` (`design.md` §3.1). Replaced by `@cf/meta/llama-3.3-70b-instruct-fp8-fast`: the 8B model returned the instruction word instead of a rewrite. `/v1/health` reports the active model.
- [x] `T-M4-17` — Implement provider-native stream translation to `meta`/`delta`/`done`/`error` and add an integration test with recorded frames, including a split mid-frame (`design.md` §3.2)
- [ ] `T-M4-18` — Verify provider spending caps and map real-provider errors (quota, timeout, unavailable model) to the documented error codes (`NFR-005-AC-5`)
- [x] `T-M4-19` — Property test: mapping a ghost range through arbitrary edits always yields an in-bounds range, and edits overlapping the target always invalidate it (`NFR-007-AC-6`, `FR-007-AC-8`, `FR-007-AC-11`)
- [x] `T-M4-20` — Property test: AI acceptance followed by one undo restores the exact original document for arbitrary text and ranges (`NFR-007-AC-6`, `FR-012-AC-3`)
- [x] `T-M4-21` — Property test: the ghost state machine never reaches an invalid state for arbitrary event sequences and allows only one request in flight (`NFR-007-AC-6`, `FR-007-AC-7`)

## Tests

- Unit: lifecycle transitions, one-request rejection, stale invalidation, SSE chunk boundaries split mid-event, abort.
- E2E (mocked): ^OA → streaming decoration → ^KG accept → one undo restores original; Esc cancels; edit during stream invalidates.
- Manual: real Workers AI call once the binding is configured.

## Definition of Done

- [ ] All subtasks complete
- [ ] Accept produces exactly one undo step
- [ ] No provider credential or document text appears in client or logs
- [ ] Typecheck, lint, unit, build pass

## Notes / Risks

- Confirm the exact Workers AI model available on the account before wiring the default.
- Provider adapters (OpenAI/Anthropic) are optional; do not block M4 on them.
