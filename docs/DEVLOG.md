# Development Log

## 2026-11-05 — Planning and spec corrections

- Replaced a single tasks file with `.kiro/specs/typewraith-mvp/tasks/` (one file per milestone) plus a generated `tasks.md` adapter for `/spec run`.
- Fixed duplicate acceptance-criteria IDs and a broken FR numbering scheme.
- Moved MailMerge to Phase 2 and clarified its gate: it may start before submission once the core is verified, deployed, and stable, but it must never block submission.
- Unified autosave semantics: a committed version exists only after `^KS`/`^KD`; snapshots are recovery points and never advance the commit.
- Corrected the AI model plan: `@cf/meta/llama-3.1-8b-instruct` is deprecated; the candidate is `-fp8`, to be verified on the account.
- Split directive identity from target resolution so `.ghost` at EOF is valid.
- Made `src/commands/` pure and moved CodeMirror command execution into `src/editor/command-adapter.ts`.

## 2026-11-06 — M0 scaffold

- Vite 8, React 19, TypeScript 6 strict, Tailwind 4, ESLint, Prettier.
- Vitest + fast-check smoke tests; Playwright boot test.
- Cloudflare Worker skeleton serving the SPA as static assets with SPA fallback; verified locally with `wrangler dev`.
- Repo-local git identity was a placeholder; both M0 and M1 commits use it until the author is corrected.

## 2026-11-06 — M1 command engine and editor

- Pure `keymap.ts`, `KeySequenceMachine`, and `CommandRegistry`.
- CodeMirror adapter, cursor/delete/block/history handlers, status line, prefix menu, block highlighting.
- Bugs found and fixed:
  - `cursorLeft`/`cursorRight` collapsed the selection instead of moving one character (caught by a unit test).
  - Compatible mode uses `Alt+K`, not `^K`; E2E was corrected.
  - The prefix-menu timer could fire a tick early and never show the menu.
  - An inline `onQuit` prop later recreated the editor on preference changes; fixed with stable callbacks.

## 2026-11-06 — M3 dot commands

- Parser for classic, AI, ghost, unknown, and custom commands.
- Separate `resolveAiTarget` and `resolveGhostInsertion`.
- Dot-line dimming; markdown/plaintext/source export; keyboard-accessible export bar.
- Property tests cover arbitrary text, unknown-line preservation, and ghost anchors at EOF.

## 2026-11-06 — M4 AI path

- Cloudflare Worker: CORS, KV rate limit, body limits, providers, SSE protocol, heartbeat.
- Pure SSE parser and ghost state machine; ghost decorations; `^OA` flow; accept/reject/stale.
- Mocked E2E covers stream, accept + one undo, insert, reject, and stale.
- Property test found that an empty replacement over an empty range is a no-op; the test now distinguishes that from a failed undo.
- Open: real model verification and spending caps need a Cloudflare account.

## 2026-11-07 — Run control, review fixes, and the boot legend

- Added a persistent directive run bar: it shows the active directive, its target, a **Run directive** button, and the next step every time. It keeps working after the first run instead of disappearing.
- Block markers now map through document changes. The block field maps begin/end positions through `transaction.changes`, so inserts or deletes above a marked block no longer drift the highlight or block operations.
- Find and replace are tagged P1 and now report a notice instead of silently doing nothing.
- Worker validation separates a missing instruction, missing text, and text over 8,000 characters, so a long `.ghost` target no longer reads as a missing field.
- `.cp` is now conditional against a 55-line page budget instead of an unconditional break.
- Dot-line dimming only parses visible lines, and the outline rebuild is debounced while it is open.
- Renamed the `document` prop in `Editor` to avoid shadowing the global.
- The boot screen now derives the diamond, word motion, save, AI, accept, and help keys from `resolveBindings`; the opening menu points at `Alt+H`.
- Wired the custom dot-handler path through `Alt+O A`; the first custom command is intentionally undocumented.
- The opening menu hints at a hidden 80s easter egg, and the first launch shows a one-time unlock banner.
- Added a local-first trust note and JSON backup export/import. Import merges by document ID and keeps unrelated local documents.

## 2026-11-06 — M2 storage and M6 polish

- Dexie schema, documents, drafts, snapshots, preferences, recovery, persistent storage request.
- Boot screen, opening menu, import, delete, save/done/quit, autosave, 2-minute snapshots.
- Grapheme-aware columns and cursor/delete boundaries; real overwrite mode; persisted themes.
- Bug found: the editor was recreated whenever preferences changed because `onQuit` was an inline prop. Fixed with a stable callback and an active-document ref.
