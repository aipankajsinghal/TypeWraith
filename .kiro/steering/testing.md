---
inclusion: fileMatch
fileMatchPattern:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "tests/**"
  - "vitest.config.*"
  - "playwright.config.*"
---

# TypeWraith — Testing Standards

These rules apply whenever a test file or test configuration is in scope.

## Test layers

- **Unit (Vitest, node environment, no DOM)**: dot parser, keymap, sequence machine, ghost state machine, SSE parsing, storage transitions, MailMerge substitution (Phase 2), Unicode helpers. These modules must not import React or CodeMirror.
- **Component (Vitest + jsdom)**: only when CodeMirror integration cannot be exercised through E2E. Keep these rare.
- **E2E (Playwright, Chromium first)**: user-visible flows, keyboard behaviour, ghost accept/undo, export, recovery, offline, MailMerge (Phase 2).

## Rules

1. Test observable behaviour, not private helpers. A test name should read as a user or system guarantee.
2. Reference the requirement ID in the `describe`/`it` title when it maps to acceptance criteria, for example `it('moves up one line on ^E (FR-001-AC-1)')`.
3. Unit tests for pure modules must run without a DOM. If a test needs `document`, it belongs in the component or E2E layer.
4. Never use a real AI provider in tests. Use the mock SSE server or a recorded fixture; split a fixture chunk mid-event to prove incremental parsing.
5. Inject time and randomness (`now()`, IDs) rather than calling `Date.now()` or `crypto.randomUUID()` directly in pure modules.
6. Every AI acceptance test asserts exactly one undo restores the original text.
7. Unicode fixtures must include Hindi, a combining sequence, and an emoji ZWJ sequence; assert grapheme columns, not UTF-16 offsets.
8. E2E must not depend on network. Offline tests disable the network after first load.
9. Keep fixtures in `tests/fixtures/` grouped by type: `documents/`, `csv/`, `unicode/`.
10. A failing test is fixed before the milestone is marked done; do not skip or quarantine P0 coverage.

## Property-based tests (fast-check)

Use PBT for invariants over arbitrary input; keep example tests for specific behaviour.

- Required properties: parser/export round trip, key sequence machine, stale range mapping, accept-then-one-undo, grapheme columns (`NFR-007-AC-6`).
- Generators must include CRLF, lone dots, emoji ZWJ sequences, Hindi combining marks, and empty strings.
- Properties live next to unit tests as `*.property.test.ts` and run under `npm run test:unit`.
- Pin a seed when a property fails, shrink to the minimal case, add it as a regression example test, and record the finding in `docs/DEVLOG.md`.
- Keep runs bounded (default 100 cases; fewer for slow properties) so `npm run verify` stays fast.

## Commands

```bash
npm run test:unit -- --run
npm run test:e2e
npm run verify          # typecheck + lint + unit
```

## Definition of done

- New P0 behaviour has a unit or E2E test.
- The test fails without the change and passes with it.
- No real network, real AI call, or real clock dependency in unit tests.
- `npm run verify` is green before a spec task is checked off.
