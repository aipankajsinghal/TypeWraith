# Bugfix Requirements Document

## Introduction

This spec captures an independent, read-only audit of TypeWraith (a keyboard-only writing tool with dot commands, a CodeMirror editor, Dexie/IndexedDB storage, and a Cloudflare Worker that proxies LLM calls). No application code was modified during the audit.

STATUS: PASS 1 OF 5 COMPLETE (technical architecture and deep code review); passes 2 to 5 are still to be added. Findings below are verified by code reading and, where noted, by a scratch reproduction run outside the source tree. Only Confirmed and Probable findings (A-001 to A-020) appear in the numbered requirements. Potential and Improvement items are listed separately.

Audited baseline: git HEAD `a7b72bc` plus the uncommitted working-tree changes present at audit time (`git status` showed modified `src/App.tsx`, `src/ai/client.ts`, `src/ai/ghost-text.ts`, `src/commands/directives.ts`, `src/components/Editor.tsx` and others). Line numbers refer to that working tree.

## Bug Analysis

### Current Behavior (Defect)

1.1 (A-001) WHEN `.ghost` is run in a document whose text before the directive exceeds 8,000 characters THEN the system sends the whole preceding text and the gateway rejects it with HTTP 400 `text_too_long`, so no continuation is produced
1.2 (A-002) WHEN a `.ghost` suggestion is accepted and the directive is the last line without a trailing newline, or is followed by another line THEN the system inserts the generated text with no separator, fusing it into the directive line or into the first line of the following text
1.3 (A-003) WHEN the caret is inside the paragraph that sits directly below an `.ai` line (no blank line between) and the directive is run THEN the system resolves the target to include the `.ai` line itself, sends it to the model, and replaces it on accept
1.4 (A-004) WHEN the AI stream completes with zero text deltas THEN the system marks the suggestion Ready, and accepting it replaces the target range with an empty string
1.5 (A-005) WHEN the AI gateway or network stalls without closing the connection THEN the system stays in Requested or Streaming indefinitely with no timeout or error
1.6 (A-006) WHEN the gateway receives a request whose JSON body is the literal `null` THEN the Worker throws an unhandled TypeError (HTTP 500 without CORS headers) instead of returning a 400 JSON error
1.7 (A-007) WHEN the user saves with `^KS` while the 5-second draft timer is pending THEN the system writes a draft after the commit, and the next open offers "Recover unsaved changes" for content identical to the saved version
1.8 (A-008) WHEN the user declines the recovery prompt THEN the system keeps the stale draft in IndexedDB instead of discarding it
1.9 (A-009) WHEN a document stays dirty and idle for 10 or more minutes THEN the system creates identical snapshots every 2 minutes until the 5 retained snapshots are all copies of the same text and earlier distinct versions are deleted
1.10 (A-010) WHEN the same backup file is imported more than once THEN the system appends duplicate snapshot rows each time and exceeds the 5-snapshot retention
1.11 (A-011) WHEN the same document is open in two tabs or a stale copy saves after another tab saved THEN the system overwrites the newer committed content without any revision check
1.12 (A-012) WHEN stored or imported preferences contain invalid values (for example `keyboardMode: "dvorak"` or `theme: "neon"`) THEN the system accepts them unvalidated, the editor ends up with no `^K`/`Alt+K` save or quit bindings and an unknown theme
1.13 (A-013) WHEN a storage or backup operation fails outside the editor save/draft paths (create, import, delete, backup, preference write, initial load) THEN the system raises an unhandled promise rejection and shows the user nothing, and a denied persistent-storage request is never reported
1.14 (A-014) WHEN the caret moves with ArrowUp or ArrowDown inside a soft-wrapped paragraph THEN the system moves by logical line, skipping the wrapped visual rows
1.15 (A-015) WHEN the user presses an Alt-based Compatible-mode shortcut (the default mode, for example `Alt+K S` or `Alt+O A`) on macOS, where Option+letter produces a different `event.key` character, or on an AltGr layout THEN the system does not match the binding, so save, AI run and ghost accept are unreachable until the user switches to Classic mode
1.16 (A-016) WHEN overwrite mode is on and the user types at the end of a line THEN the system replaces the line break with the typed character and joins the next line into the current one
1.17 (A-017) WHEN a document has a `.pa` line directly under a text line and is exported as Markdown THEN the system writes `---` immediately below that text line, which Markdown renderers read as a level-2 heading underline instead of a horizontal rule
1.18 (A-018) WHEN the user types `'` directly after an opening double quote `“` THEN the system inserts the closing apostrophe `’` instead of an opening single quote `‘`
1.19 (A-019) WHEN the user presses Backspace in a very large document THEN the system re-segments all text before the caret on each key press, taking about 73 ms per press at about 540,000 characters
1.20 (A-020) WHEN the user presses Escape while no AI request or suggestion exists THEN the system shows "AI suggestion rejected" in the status line

### Expected Behavior (Correct)

2.1 (A-001) WHEN `.ghost` is run in a long document THEN the system SHALL send only the trailing context window allowed by the gateway (about the preceding 1,500 words, within the gateway character limit) and SHALL return a continuation
2.2 (A-002) WHEN a `.ghost` suggestion is accepted THEN the system SHALL insert the text on its own line after the directive, adding the needed newline separators, and SHALL leave the directive line and the following text intact
2.3 (A-003) WHEN the caret is anywhere in the target paragraph of an `.ai` directive THEN the system SHALL resolve the target to the paragraph text only, excluding dot-command lines
2.4 (A-004) WHEN the AI stream completes with no text THEN the system SHALL show an error or "no suggestion" state and SHALL NOT allow accepting an empty replacement
2.5 (A-005) WHEN an AI request receives no data within a bounded time THEN the system SHALL abort it, show a timeout error, return to an idle or error state, and leave the document unchanged
2.6 (A-006) WHEN the request body is not a JSON object THEN the Worker SHALL return a 400 `invalid_json` or `invalid_request` response with CORS headers
2.7 (A-007) WHEN a save commits a document THEN the system SHALL cancel any pending draft write and SHALL NOT write a draft whose content equals the committed content, so no spurious recovery prompt appears
2.8 (A-008) WHEN the user declines recovery THEN the system SHALL delete the draft and load the last explicit save
2.9 (A-009) WHEN the document content has not changed since the last snapshot THEN the system SHALL NOT create a new snapshot, so the 5 retained snapshots stay distinct recovery points
2.10 (A-010) WHEN a backup is imported THEN the system SHALL be idempotent for snapshots (no duplicates) and SHALL respect the per-document retention limit
2.11 (A-011) WHEN a save would overwrite a document whose committed revision changed since it was loaded THEN the system SHALL detect the conflict and SHALL NOT silently discard the newer content
2.12 (A-012) WHEN preferences are read from storage or imported THEN the system SHALL validate each field against its allowed values and fall back to defaults for invalid ones
2.13 (A-013) WHEN a storage or backup operation fails or persistent storage is denied THEN the system SHALL show a clear, non-silent message and SHALL NOT leave unhandled rejections
2.14 (A-014) WHEN ArrowUp or ArrowDown is pressed in a soft-wrapped paragraph THEN the system SHALL move by visual line, consistent with the wrapped display
2.15 (A-015) WHEN an Alt-based shortcut is pressed THEN the system SHALL match it by physical key (`event.code`) or an equivalent layout-independent rule, so Compatible mode works on macOS and AltGr layouts without breaking character input
2.16 (A-016) WHEN overwrite mode is on and the caret is at the end of a line THEN the system SHALL insert the typed character and SHALL NOT remove the line break
2.17 (A-017) WHEN a document is exported as Markdown THEN the system SHALL emit `.pa` as a horizontal rule separated from adjacent text by blank lines
2.18 (A-018) WHEN the user types `'` after an opening double quote THEN the system SHALL insert the opening single quote `‘`
2.19 (A-019) WHEN the user presses Backspace in a large document THEN the system SHALL find the previous grapheme from a bounded window before the caret, with a per-key cost that does not grow with document size
2.20 (A-020) WHEN the user presses Escape while no AI request or suggestion exists THEN the system SHALL do nothing visible (no AI message)

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a `.ghost` directive is followed by a blank line or sits in a short document THEN the system SHALL CONTINUE TO resolve the anchor within document bounds and stream a suggestion
3.2 WHEN the caret is on an `.ai` directive line, or a selection is marked THEN the system SHALL CONTINUE TO target the next non-empty paragraph or the selection
3.3 WHEN an AI request returns a non-empty suggestion THEN the system SHALL CONTINUE TO show it as ghost text and apply accept as one undoable transaction (`^U` undoes it)
3.4 WHEN the user edits the document while a suggestion is pending THEN the system SHALL CONTINUE TO invalidate the stale suggestion
3.5 WHEN the user types and pauses for 5 seconds THEN the system SHALL CONTINUE TO write a recovery draft that does not overwrite the committed version, and a genuine crash draft SHALL CONTINUE TO be offered for recovery
3.6 WHEN the user saves, saves and exits, or quits THEN the system SHALL CONTINUE TO increment `committedRev` and clear drafts as today, and quit SHALL CONTINUE TO confirm when the document is dirty
3.7 WHEN a valid backup is imported once THEN the system SHALL CONTINUE TO replace matching documents, keep other local documents, and report the imported count
3.8 WHEN stored preferences are valid THEN the system SHALL CONTINUE TO load them unchanged
3.9 WHEN the user moves left, right, by word, by line start or end, or by page THEN the system SHALL CONTINUE TO use the existing cursor handlers
3.10 WHEN a valid request reaches the gateway THEN the system SHALL CONTINUE TO enforce origin, rate limit, body size, instruction and text limits and stream SSE `meta`, `delta`, `done` events
3.11 WHEN overwrite mode is on and the caret is inside a line THEN the system SHALL CONTINUE TO replace the next grapheme cluster with the typed character
3.12 WHEN Markdown, plain-text or source export runs THEN the system SHALL CONTINUE TO strip recognised dot lines (keeping `.pa` as a rule or form feed) and leave unknown dot lines and `.ai`/`.ghost` source lines in source export untouched
3.13 WHEN the user types an opening or closing double quote, an apostrophe inside a word, `...` or `--` in ordinary prose THEN the system SHALL CONTINUE TO apply smart typography, and dot lines SHALL CONTINUE TO be exempt
3.14 WHEN the Classic-mode `^K`, `^O`, `^Q` shortcuts or Ctrl-based combos are pressed on any platform THEN the system SHALL CONTINUE TO match them as it does today
3.15 WHEN an AI request or suggestion is active and the user presses Escape THEN the system SHALL CONTINUE TO cancel the request or reject the suggestion, leave the document unchanged and return to idle

## Finding Details (Pass 1)

Field order: severity, category, component, location, description and evidence, root cause, repro, expected vs actual, impact, remediation, complexity, suggested regression test, confidence, classification. "Scratch repro" files live in `%TEMP%\tw-audit` (outside the repository).

### A-001 Ghost context exceeds gateway limit

- Severity: High. Category: frontend-worker API contract. Component: `.ghost` directive, AI client, Worker validation.
- Location: `src/commands/dot-parser.ts:168-174` (`resolveGhostInsertion`, `context: text.slice(0, line.from)`), `src/commands/handlers/ai.ts:48-60`, `src/components/Editor.tsx:292-294` (ghost sends context as `text`), `worker/src/index.ts:10,149-163`.
- Description and evidence: The client sends the entire document before the directive. The Worker rejects any `text` over `MAX_TEXT_CHARS = 8000`. Scratch repro `worker.test.ts` (R-W2): a 10,306 character document produced ghost context of 10,296 characters and the Worker returned `400 text_too_long`. The spec asks for "approximately 1,500 words" of context (FR-006-AC-7), which is roughly 8,500 to 9,000 characters in English, so even a spec-compliant window exceeds the Worker limit.
- Root cause: No client-side windowing, and the two sides disagree on limits (spec 1,500 words versus 8,000 chars). The client also sends the same context twice (`text` and `context`).
- Repro: Open a document with more than about 1,300 words, put `.ghost 100` at the end, press `^OA` (or `Alt+O A`). Result: AI error "The target text is N characters; the limit is 8,000."
- Expected vs actual: Expected a continuation from the trailing context window. Actual an error for any longer document, which is exactly where continuation is most useful.
- Impact: The headline `.ghost` feature fails on real manuscripts.
- Remediation: Trim the ghost context to the last N characters or words (cut at a paragraph or sentence boundary) on the client, and align the Worker limit with the spec; stop sending duplicate `context`.
- Complexity: Low. Suggested regression test: unit test that `aiRun` payload context length is at most the limit for a 20,000 character document, plus a Worker test that a ghost body at the limit returns 200.
- Confidence: High. Classification: Confirmed.

### A-002 Accepted `.ghost` text fuses into adjacent lines

- Severity: High. Category: logic / data integrity. Component: ghost insertion and accept.
- Location: `src/commands/dot-parser.ts:168-174`, `src/components/Editor.tsx:237-265` (`acceptGhost` inserts raw `text` at `request.from`).
- Description and evidence: Scratch repro `scratch.test.ts` (B): for `.ghost 20\nNext para` the anchor is the start of `Next para`, so the result is `.ghost 20\n<generated>Next para`. For `Intro.\n\n.ghost 20` (no trailing newline, the natural state after typing the directive last) the anchor is the document end, so the result is `.ghost 20<generated>`, which also turns the directive into an unknown dot line. Existing unit tests (`tests/unit/commands/dot-parser.test.ts:125-134`) assert the anchors, and the e2e test only covers `.ghost 20\n` with a trailing newline, so the defect is not exercised. Verified at the offset and insert level; not run in a real browser.
- Root cause: The anchor is computed as "after the directive line" but no newline separators are added around the inserted text.
- Repro: Type `Some prose.\n\n.ghost 20` (no Enter after it), run the directive, accept. Or put text on the line below `.ghost`.
- Expected vs actual: Expected the continuation on its own line(s). Actual text merged into the directive or next line.
- Impact: Silent document corruption; the user's following text is altered (`^U` can undo).
- Remediation: When inserting, prefix a newline if the anchor is not at a line start and suffix a newline if text follows on the same line; add unit and e2e cases for EOF without newline and for a following line.
- Complexity: Low. Suggested regression test: e2e accept for `.ghost 20` with no trailing newline and with a following paragraph; assert directive line unchanged.
- Confidence: High. Classification: Confirmed.

### A-003 `.ai` target includes the directive line when the caret is in the paragraph

- Severity: High. Category: logic. Component: AI target resolution.
- Location: `src/commands/dot-parser.ts:122-136` (`paragraphAt`, loop at line 130 stops only at blank lines) and `:149-164` (`resolveAiTarget`); caller `src/commands/handlers/ai.ts:30-36`. Contrast `src/commands/directives.ts:88-93`, which treats a dot line as a paragraph boundary.
- Description and evidence: Scratch repro (A): text `.ai tighten\nHello world\nsecond line` with the caret in `Hello` returns target `{"from":0,"to":35,"text":".ai tighten\nHello world\nsecond line"}`. `directiveAtCursor` correctly returns the `.ai` directive for the same caret, so the two functions disagree.
- Root cause: `paragraphAt` has no notion of dot-command lines when `resolveAiTarget` is called with the caret inside the paragraph (the `minLine` guard is only applied for the caret-on-directive path).
- Repro: Write `.ai tighten` on one line, the paragraph on the next line with no blank line between (the layout the spec describes: "paragraph directly below"), place the caret in the paragraph, press the Run bar or `^OA`.
- Expected vs actual: Expected target is the paragraph text. Actual the directive line is sent to the model and removed by the replacement on accept.
- Impact: The model is told to rewrite its own instruction, and accepted output deletes the directive; wrong output or silent loss of the directive.
- Remediation: Make `paragraphAt` stop at dot-command lines (reuse `parseLine`), or always route through `directiveAtCursor` to compute `minLine`.
- Complexity: Low. Suggested regression test: `resolveAiTarget` unit test with caret in the paragraph below an `.ai` line, expecting paragraph-only text.
- Confidence: High. Classification: Confirmed.

### A-004 Empty AI result can be accepted and deletes the target

- Severity: Medium. Category: silent failure. Component: Worker SSE, AI client, ghost controller.
- Location: `worker/src/index.ts:188-201` (always emits `done`), `src/components/Editor.tsx:333-338`, `src/ai/ghost-text.ts:63-67,82-87`, `Editor.tsx:249-261`.
- Description and evidence: Scratch repro (C): `begin` then `finish` with no `append`, then `accept()` returns `text: ""`. Accepting a replace suggestion deletes `[from, to)` and inserts nothing. The Worker emits `done` even if the provider produced no deltas, and `WorkersAiFrameParser` silently drops any frame it cannot parse, so a changed model response format also yields an empty "ready" suggestion.
- Root cause: No check for an empty result in the Worker or in `GhostController.finish`.
- Repro: Run the mock/real provider so it yields no deltas (for example a model returning only unparsed frames), then accept.
- Expected vs actual: Expected an error state. Actual "AI: ready" and an empty replacement.
- Impact: Data loss in the document (recoverable only through `^U`).
- Remediation: Treat an empty trimmed result as a failure in `GhostController.finish` or in the Worker, and disable accept.
- Complexity: Low. Suggested regression test: `GhostController` unit test that `finish()` with empty text moves to `error` and `accept()` returns null.
- Confidence: High for the controller path, Medium that a provider produces it in practice. Classification: Confirmed.

### A-005 No timeout on AI requests

- Severity: Medium. Category: retry/timeout handling. Component: AI client, Editor, Worker.
- Location: `src/ai/client.ts:17-65`, `src/components/Editor.tsx:296-346`, `worker/src/providers/workers-ai.ts:25-31`.
- Description and evidence: `streamAi` has no timeout or idle watchdog; the Worker reads the provider stream with no deadline. A stalled stream keeps the UI in Requested/Streaming and `ghost.begin` returns false for the next request until the user presses Esc. FR-007-AC-9 requires handling of "network error or timeout". Read-only evidence; no reproduction run.
- Root cause: Missing timeout.
- Repro: Throttle the stream to zero bytes after the headers (devtools or a proxy).
- Expected vs actual: Expected a timeout error after a bounded wait. Actual indefinite waiting.
- Impact: Stuck AI state; recoverable with Esc.
- Remediation: Add an idle timeout (for example 30 seconds without a chunk) using `AbortController`, and a provider deadline in the Worker.
- Complexity: Low to medium. Suggested regression test: `client.test.ts` with a fake fetch that never resolves and fake timers.
- Confidence: Medium. Classification: Probable.

### A-006 Worker crashes on a `null` JSON body

- Severity: Low. Category: null/empty input handling. Component: Worker request validation.
- Location: `worker/src/index.ts:125-130`.
- Description and evidence: Scratch repro (R-W1): `POST /v1/ai/stream` with body `null` throws `TypeError: Cannot read properties of null (reading 'instruction')`. `JSON.parse` succeeds, so the `try/catch` does not apply, and the property access is outside it.
- Root cause: The parsed value is cast to `AiBody` without an object check.
- Repro: `curl -X POST .../v1/ai/stream -d null`.
- Expected vs actual: Expected 400 JSON error with CORS headers. Actual unhandled exception (HTTP 500 without CORS headers, so a browser reports an opaque network error).
- Impact: Low; the shipped client never sends this.
- Remediation: Reject non-object bodies with a 400.
- Complexity: Low. Suggested regression test: add `null`, `[]`, `"x"` bodies to `tests/unit/worker/validation.test.ts`.
- Confidence: High. Classification: Confirmed.

### A-007 Save does not cancel the pending draft timer

- Severity: Medium. Category: race / lifecycle. Component: editor autosave and recovery.
- Location: `src/components/Editor.tsx:179-189` (`scheduleDraft`), `:349-362` (`saveDocument` never clears `draftTimer`), `src/storage/recovery.ts:14`, `src/storage/documents.ts:44-58`. Design `design.md:417` says autosave "skips when content equals the last committed version"; the code has no such check.
- Description and evidence: Scratch repro (S-3): after `commitDocument`, a `saveDraft` with identical content and a later timestamp makes `findRecovery` return a candidate (`true`). In the editor, any keystroke within 5 seconds before `^KS` leaves the timer pending; it fires after the commit. Closing the tab (instead of `^KQ`/`^KD`) then leaves the draft behind. Storage-level behaviour verified by scratch test; the editor timing is verified by code reading.
- Root cause: Timer not cancelled on commit, and `findRecovery` compares only timestamps, not content or `baseRev` (`baseRev` is written but never read).
- Repro: Type, press `^KS` within 5 seconds, wait 6 seconds, close the tab, reopen the document: "Recover unsaved changes from ..." appears with identical text.
- Expected vs actual: Expected no prompt. Actual a spurious prompt (which also trains users to ignore the real one).
- Impact: Medium; confusing, and a "Recover" click marks the doc dirty.
- Remediation: Clear `draftTimer` in `saveDocument` after a successful commit, skip drafts equal to committed content, and have `findRecovery` return null when `draft.content === document.content`.
- Complexity: Low. Suggested regression test: `findRecovery` returns null for an identical draft; editor e2e save-then-wait-then-reload.
- Confidence: High. Classification: Confirmed.

### A-008 Declining recovery keeps the stale draft

- Severity: Low. Category: spec deviation / lifecycle. Component: App open flow.
- Location: `src/App.tsx:54-70`; spec FR-005-AC-11 (`requirements.md:259-264`).
- Description and evidence: When `window.confirm` returns false, no `clearDraft` call happens. The draft stays and the prompt reappears on every open until a save, or a later autosave silently overwrites it. Read-only evidence.
- Root cause: Decline path omitted.
- Repro: Make a draft newer than the last save, open the document, press Cancel on the prompt, return to the menu, open again.
- Expected vs actual: Expected the draft discarded. Actual the prompt repeats.
- Impact: Low.
- Remediation: Call `clearDraft(document.id)` on decline.
- Complexity: Low. Suggested regression test: App-level test (or e2e) that the second open shows no prompt after declining.
- Confidence: High. Classification: Confirmed.

### A-009 Idle dirty document fills the snapshot history with copies

- Severity: Medium. Category: data loss / logic. Component: snapshot timer and retention.
- Location: `src/components/Editor.tsx:453-457` (interval snapshots whenever `dirtyRef.current` is true), `:355` (`dirtyRef` cleared only on save), `src/storage/snapshots.ts:5-23`.
- Description and evidence: Scratch repro (S-4): one distinct earlier snapshot followed by five snapshots of identical content leaves five identical rows and the earlier version deleted. The editor keeps `dirtyRef` true until a save, so an idle dirty document produces a new copy every 2 minutes; 10 idle minutes erase the entire history. Spec FR-005-AC-9 expects 5 usable recovery points.
- Root cause: The interval does not compare content with the latest snapshot and `dirtyRef` is not reset after a snapshot.
- Repro: Edit, then leave the tab idle for 10 minutes without saving.
- Expected vs actual: Expected snapshots only when content changed. Actual identical copies replace distinct ones.
- Impact: Defeats the recovery history; there is no snapshot browser yet, but data is lost permanently.
- Remediation: Skip the snapshot when content equals the latest snapshot (or track a "changed since last snapshot" flag).
- Complexity: Low. Suggested regression test: `createSnapshot` unit test with duplicate content, or a fake-timer Editor test.
- Confidence: High. Classification: Confirmed.

### A-010 Backup import is not idempotent for snapshots

- Severity: Medium. Category: idempotency / data integrity. Component: backup restore.
- Location: `src/storage/backup.ts:129-150` (snapshots restored with `db.snapshots.add` per row, new auto id).
- Description and evidence: Scratch repro (S-1): one snapshot, importing the same backup 8 times left 9 snapshots (retention is 5). Documents and drafts use `bulkPut` and are idempotent. Retention is only restored the next time `createSnapshot` runs for that document.
- Root cause: Auto-increment key and no de-duplication on `(docId, rev, createdAt)` or content.
- Repro: Create a snapshot, export a backup, import it repeatedly.
- Expected vs actual: Expected unchanged snapshot count. Actual growth by the backup's snapshot count each time.
- Impact: Storage growth and retention violation.
- Remediation: Skip snapshots that already exist for the same `docId` and `createdAt` (or `rev`), and trim to retention after import.
- Complexity: Low. Suggested regression test: import twice and assert snapshot count is stable and at most 5 per document.
- Confidence: High. Classification: Confirmed.

### A-011 Stale writer silently overwrites newer content (multi-tab)

- Severity: Medium. Category: race / data loss. Component: documents storage, editor save.
- Location: `src/storage/documents.ts:39-59` (`commitDocument` takes no expected revision), `src/components/Editor.tsx:353`, `src/storage/db.ts:21-26` (`DraftRecord.baseRev` never checked).
- Description and evidence: Scratch repro (S-2): tab A commits "tab A wrote this", tab B then commits its own text; the final content is tab B's and tab A's text is lost with no error (`committedRev` went to 2). Drafts are keyed by `docId` only, so two tabs also overwrite each other's drafts. The same applies to an imported backup replacing a newer local document (see "Potential"). Verified at the storage layer; the two-tab flow itself was not driven in a browser.
- Root cause: No optimistic concurrency check on `committedRev`, no cross-tab coordination.
- Repro: Open the same document in two tabs, edit and save in both.
- Expected vs actual: Expected a conflict warning. Actual last write wins silently.
- Impact: Lost writing in a multi-tab session.
- Remediation: Pass the loaded `committedRev` into `commitDocument` and fail on mismatch (with a message), and optionally use `BroadcastChannel` or the Web Locks API to warn about a second tab.
- Complexity: Medium. Suggested regression test: `commitDocument(id, content, expectedRev)` rejects on a stale revision.
- Confidence: High for the storage behaviour, Medium for real-world frequency. Classification: Confirmed.

### A-012 Stored and imported preferences are not validated

- Severity: Low. Category: input validation. Component: preferences, backup, keymap.
- Location: `src/storage/preferences.ts:14-17`, `src/storage/backup.ts:65-67,141`, `src/App.tsx:43`, `src/editor/cm-setup.ts:59`, `src/commands/keymap.ts:208-216,292-296`.
- Description and evidence: Scratch repro (S-5): importing `{key:'app', value:{theme:'neon', keyboardMode:'dvorak'}}` makes `getPreferences()` return those values. `resolveBindings('dvorak')` returns only `both` bindings, and `save`, `saveDone`, `quit` and `aiRun` are bound only for `classic` or `compatible`, so the editor would have no save key. Unknown theme sets `data-theme="neon"` with no CSS. `isPreference` only checks that `key` is a string.
- Root cause: Spread of untrusted object over defaults without field validation.
- Repro: Import a hand-edited backup with those values.
- Expected vs actual: Expected defaults for invalid fields. Actual invalid values applied.
- Impact: Low, requires a corrupted or hand-edited backup, but the failure (no save binding) is severe once triggered.
- Remediation: Validate each preference field in `getPreferences` and in `parseBackup`.
- Complexity: Low. Suggested regression test: `getPreferences` with invalid stored values returns defaults.
- Confidence: High. Classification: Confirmed.

### A-013 Unhandled rejections and unreported storage failures

- Severity: Medium. Category: silent failure / error propagation. Component: App, useStorage, OpeningMenu.
- Location: `src/App.tsx:54-153` (`void startNew()`, `void openDocument()`, `void importDocument()`, `void removeDocument()`, `void downloadBackup()`, `void savePreferences()` at `:129`, `:174`), `src/hooks/useStorage.ts:25-36` (no `catch`, so `ready` never becomes true if IndexedDB is unavailable), `src/components/OpeningMenu.tsx:62` (`file.text().then(...)` without `catch`), `src/hooks/useStorage.ts:34` (result of `requestPersistentStorage()` ignored).
- Description and evidence: Only the editor save and draft paths use `storageErrorMessage`. A quota error in `createDocument`, `deleteDocument` or `downloadBackup` rejects an un-awaited promise: the click does nothing visible. FR-005-AC-15 requires a warning if persistent storage is denied and a clear message on quota errors; there is no UI for the denied case at all (the only related text is the static trust note, `OpeningMenu.tsx:120-122`). Read-only evidence; no browser repro.
- Root cause: Fire-and-forget calls without error handling at the App layer.
- Repro: Fill storage (or block IndexedDB in a private window) and click "New document".
- Expected vs actual: Expected a visible message. Actual nothing happens.
- Impact: Medium; users believe actions worked or that the app is frozen.
- Remediation: Add a shared error reporter (status banner) and wrap App-level async actions; surface the persist result.
- Complexity: Medium. Suggested regression test: App test with a stubbed failing `createDocument` expecting a visible message.
- Confidence: High for the missing handling, Medium for how often it triggers. Classification: Confirmed.

### A-014 ArrowUp and ArrowDown ignore soft-wrapped lines

- Severity: Medium. Category: logic / UX defect. Component: cursor handlers.
- Location: `src/commands/keymap.ts:153-156` (`arrowup`/`arrowdown` bound to `cursorUp`/`cursorDown`), `src/commands/handlers/cursor.ts:19-22,41-44`, `src/utils/text.ts:41-47` (`moveVertical` works on logical lines), `src/editor/cm-setup.ts:165` (`EditorView.lineWrapping` is enabled).
- Description and evidence: Scratch repro (C-1): in a 299 character one-paragraph document followed by a blank line, `moveVertical(text, 150, 1)` returns 300, the next logical line, so pressing ArrowDown in the middle of a wrapped paragraph skips the remaining wrapped rows. The same applies to `^E`/`^X` and to selection extension. `PageUp/PageDown` use a fixed `pageSize: 30` lines (`Editor.tsx:368`).
- Root cause: Command handlers are pure and have no layout information; the arrow keys are intercepted before CodeMirror's wrap-aware motion.
- Repro: Type one paragraph longer than the window width, press ArrowDown from its first row.
- Expected vs actual: Expected the caret moves to the next visual row. Actual it jumps to the next logical line.
- Impact: For prose, where paragraphs are one logical line, vertical navigation is largely unusable.
- Remediation: For arrows (and optionally `^E`/`^X`), delegate to CodeMirror's `cursorLineUp/Down` (or `view.moveVertically`) through an effect instead of the pure handler.
- Complexity: Medium. Suggested regression test: Playwright test with a long paragraph asserting the caret line moves by one visual row.
- Confidence: High for the logic, Medium on exact severity because some may consider this the "logical lines" WordStar behaviour; the arrow keys are labelled "(arrow)" rather than WordStar keys. Classification: Confirmed.

### A-015 Alt-based shortcuts depend on `event.key`

- Severity: Medium. Category: portability / input handling. Component: key combo matching.
- Location: `src/commands/keymap.ts:103-118` (`normalizeKeyName`, `comboFor` use `event.key`), `src/commands/keymap.ts:208-216,279-282` (Compatible bindings are `alt+k ...`, `alt+o ...`), `src/editor/cm-setup.ts:105-110`. Default mode is Compatible (`src/storage/preferences.ts:7`).
- Description and evidence: On macOS, Option+K reports `event.key` as a symbol (for example `˚`) rather than `k`, and AltGr layouts report `ctrlKey` and `altKey` together while producing characters. The combo string then never equals `alt+k`. No code or doc mentions macOS, Option, AltGr or `event.code` (searched `src`, `docs`, `README.md` and the spec). Not run on macOS; based on documented browser behaviour and the code path, so confidence is not full. The Linux-only Chromium e2e suite cannot catch it.
- Root cause: Layout-dependent key identification for modifier shortcuts.
- Repro: On macOS Chrome or Safari, open a document in the default mode and press Option+K then S.
- Expected vs actual: Expected a save. Actual the glyph is typed or nothing happens.
- Impact: The default shortcut set is unusable on macOS; users can only reach save by switching to Classic mode, which requires finding the menu toggle first.
- Remediation: Match Alt combos on `event.code` (`KeyK`) when `altKey` is set and no `ctrlKey`, keeping `event.key` for Ctrl combos and named keys.
- Complexity: Medium. Suggested regression test: unit tests for `comboFor` with `{key:'˚', code:'KeyK', altKey:true}` and an AltGr event; manual macOS check.
- Confidence: Medium. Classification: Probable.

### A-016 Overwrite mode replaces the line break at end of line

- Severity: Low. Category: logic. Component: overwrite input handler.
- Location: `src/editor/overwrite.ts:7-20`, `src/utils/unicode.ts:31-47`.
- Description and evidence: `nextGraphemeEnd('abc\ndef', 3)` returns 4 and the slice is `"\n"` (scratch repro probe2). The handler therefore dispatches a change that replaces the newline with the typed character when the caret is at the end of a line. It also calls `view.state.doc.toString()` on each keystroke.
- Root cause: The "next character" is not limited to the current line.
- Repro: Press Insert, put the caret at the end of a paragraph that is followed by another line, type a letter.
- Expected vs actual: Expected the letter appended, line break kept. Actual the next line is joined. (FR-009-AC-5 says "overwrite the following character"; most editors treat the line break as not overwritable.)
- Impact: Low; overwrite is off by default and `^U` undoes it.
- Remediation: Return `false` (plain insert) when the next character is a line break or end of document, and use `doc.sliceString` to avoid the full-document string.
- Complexity: Low. Suggested regression test: overwrite handler test at end of line.
- Confidence: Medium (logic confirmed; intended behaviour is arguable). Classification: Probable.

### A-017 Markdown export turns the text above `.pa` into a heading

- Severity: Medium. Category: logic / output correctness. Component: Markdown export.
- Location: `src/export/markdown.ts:3-29` (`transform` pushes `---` in place of `.pa` without surrounding blank lines).
- Description and evidence: Scratch repro: `exportMarkdown('Chapter one text\n.pa\nChapter two')` returns `"Chapter one text\n---\nChapter two"`. In CommonMark a paragraph line followed directly by `---` is a level-2 (setext) heading, so "Chapter one text" becomes a heading rather than a paragraph followed by a rule. The in-app preview (`parsePreview`) reads the same string with its own parser, which shows a rule, so the preview and the exported file disagree. No Markdown renderer is installed, so the rendering claim rests on the CommonMark rule.
- Root cause: The rule is emitted without blank-line padding.
- Repro: Write text, put `.pa` on the next line, export Markdown, open the file in any CommonMark viewer.
- Expected vs actual: Expected a paragraph then a horizontal rule (FR-010-AC-1). Actual a heading.
- Impact: Exported chapters are mis-formatted wherever `.pa` directly follows text, which is the usual layout.
- Remediation: Emit `\n---\n` with blank lines (collapse duplicates), keeping `parsePreview` behaviour.
- Complexity: Low. Suggested regression test: `exportMarkdown` output has blank lines around `---`; assert with a CommonMark parser in a dev test.
- Confidence: High. Classification: Confirmed.

### A-018 Wrong quote glyph after an opening double quote

- Severity: Low. Category: logic. Component: smart typography.
- Location: `src/editor/typography.ts:6-9,29-32`.
- Description and evidence: Scratch repro: `typographicEdit('He said “', "'")` returns `{"remove":0,"insert":"’"}`. `isOpeningContext` does not treat `“` or `‘` as opening characters, so a nested quote after an opening quote becomes a closing apostrophe. Existing tests do not cover it.
- Root cause: The opening-context character class lacks `“‘`.
- Repro: Type `He said "` then `'`.
- Expected vs actual: Expected `‘`. Actual `’`.
- Impact: Cosmetic typographic error.
- Remediation: Add `“` and `‘` to the opening-context class.
- Complexity: Low. Suggested regression test: `tests/unit/editor/typography.test.ts` case for nested quotes.
- Confidence: High. Classification: Confirmed.

### A-019 Backspace and delete cost grows with document size

- Severity: Low. Category: performance / scalability. Component: grapheme utilities and delete handlers.
- Location: `src/utils/unicode.ts:49-55` (`previousGraphemeStart` segments `text.slice(0, at)` in full), `src/utils/unicode.ts:31-39` (`nextGraphemeEnd` copies the rest of the text), `src/commands/handlers/delete.ts:47-53`, `src/editor/command-adapter.ts:14-23` (`doc.toString()` for every command).
- Description and evidence: Measured in scratch probe2 on a 540,500 character text: `previousGraphemeStart` 72.8 ms per call, `nextGraphemeEnd` 2.3 ms, `moveVertical` 0.31 ms. Backspace is bound to a custom handler (`keymap.ts:185`), so key repeat at that size cannot keep up with 30 Hz repeat.
- Root cause: Whole-document string operations for single-character edits.
- Repro: Paste about 540k characters, hold Backspace.
- Expected vs actual: Expected constant time work. Actual linear. Extrapolating the measured linear cost, a 50k character document would cost about 7 ms per press (not measured), so this matters mainly for book-length text.
- Impact: Input lag in very long documents.
- Remediation: Segment only the current line (or a 64-character window) and use CodeMirror's `doc.sliceString`; or delegate Backspace to CodeMirror's `deleteCharBackward`.
- Complexity: Low to medium. Suggested regression test: benchmark-style test with a large string asserting a time bound, plus equality tests against the current results for Indic and emoji clusters.
- Confidence: High. Classification: Confirmed.

### A-020 Escape always reports "AI suggestion rejected"

- Severity: Low. Category: misleading UI. Component: Editor ghost handling.
- Location: `src/commands/keymap.ts:286` (`aiReject` bound to `escape` in every mode), `src/components/Editor.tsx:227-235` (`rejectGhost` has no "is anything active" check), `:376-377`.
- Description and evidence: `rejectGhost` unconditionally aborts, cancels, dispatches `setGhostEffect.of(null)`, sets AI state idle and sets the message "AI suggestion rejected". The key machine consumes every Escape that is not closing autocomplete or a pending prefix. Read-only evidence.
- Root cause: The handler does not check `ghost.isActive` or the AI state.
- Repro: Open a document, press Escape with no AI activity.
- Expected vs actual: Expected no message. Actual the status line claims a rejection that never happened.
- Impact: Low; misleading text and an unnecessary transaction on every Escape.
- Remediation: Return early (no message) when `ghost.snapshot.phase` is `idle`.
- Complexity: Low. Suggested regression test: e2e that Escape on a fresh document leaves the status message empty.
- Confidence: High. Classification: Confirmed.

## Potential and Improvement Items (not in the requirement numbering)

These are not in the Current/Expected/Unchanged numbering because they are speculative, depend on environment, are by design, or are improvements.

### Potential (plausible defects that were not fully verified)

- P-01 (Medium, input handling) No IME composition guard. `src/editor/cm-setup.ts:84-145` runs every keydown through `KeySequenceMachine` with no `event.isComposing` check, and Backspace, arrows and Escape are intercepted (`preventDefault`) by custom handlers. During IME composition (Hindi and other Indic input are an explicit fixture, `tests/fixtures/unicode/hindi.txt`) this could cancel or corrupt the composition. Not tested with an IME.
- P-02 (Low, resource handling) `worker/src/sse.ts:5-27` has no `cancel()` handler and `worker/src/providers/workers-ai.ts:21-33` never cancels the provider `reader`. When the browser aborts, the Worker may keep consuming the model stream (cost), and `controller.close()` in `finally` can throw on a cancelled stream. Depends on Workers runtime behaviour; not reproduced.
- P-03 (Low, UX) `src/export/download.ts:1-9` revokes the object URL right after `click()` and does not attach the anchor. Some browsers can abort the download. Backup download is the only off-browser safety copy, so a silent failure matters. Not reproduced outside Chromium.
- P-04 (Low, data) `src/App.tsx:72-89` creates and persists a document before any edit (`createDocument` in `startNew`). Quitting with `^KQ` only clears the draft, so empty `UNTITLED.TXT` documents remain in the list. Possibly intended; the spec does not say.
- P-05 (Low, data) Backup import replaces documents with matching IDs without comparing timestamps (`src/storage/backup.ts:129-141`; scratch S-1 showed an older backup replacing newer local content), and restored drafts overwrite local drafts. The confirm dialog does say matching documents are replaced, so this is disclosed behaviour; the risk is that the newer local copy is not mentioned.
- P-06 (Low, race) `src/storage/preferences.ts:19-23` does read-modify-write across two awaits outside a transaction. Two near-simultaneous partial updates (for example theme toggle plus an editor toggle) can lose one. Not triggered by a single command today.
- P-07 (Low, race) `src/components/Editor.tsx:349-362`: `saveDocument` reads the text before `await commitDocument` and sets `dirtyRef=false` afterwards, so keystrokes typed during the transaction are not marked dirty (no quit confirmation or page-hide flush until the next edit). Window is milliseconds.
- P-08 (Low, typography) `src/editor/typography.ts:15-19` turns every `--` into an em dash outside dot lines, including command-line flags and Markdown table separators (scratch: `'run -' + '-'` gives `{"remove":1,"insert":"—"}`). Probably intended for prose; no escape hatch is documented.
- P-09 (Low, lifecycle) `src/editor/typewriter.ts:10-15` dispatches in `requestAnimationFrame` after the view may have been destroyed (unmount within one frame). CodeMirror may throw or warn; not reproduced.
- P-10 (Low, timestamps) `src/storage/recovery.ts:14` decides recoverability by comparing wall-clock `draft.updatedAt` with `document.committedAt`. If the system clock moves backwards between save and crash, a genuine draft is ignored without notice. Using `baseRev` (already stored) or a monotonic counter would avoid this.
- P-11 (Low, UX) `src/hooks/useStorage.ts:11,48`: `ready` is returned but never used, so the menu shows "No documents yet" before the first read finishes, and keeps showing it if the read fails.

### Improvement (design, hardening and hygiene; no defect claimed)

- I-01 Rate limiting is demo-grade and documented as such (`worker/src/rate-limit.ts:12`). Scratch R-W4: 100 concurrent calls with a limit of 20 were all allowed because get and put are not atomic. KV is also eventually consistent. Combined with no authentication and acceptance of requests without an `Origin` header (`worker/src/index.ts:30-36`, scratch R-W5 returned 200), the gateway is a public, metered LLM proxy. Consider a Durable Object or the Workers rate limiting binding, plus a daily budget cap.
- I-02 `words` is unvalidated (`worker/src/index.ts:185`); scratch R-W3 shows `words: 1e12` reaches the prompt. Clamp to a sensible range on both sides. `directive` is also passed through unvalidated.
- I-03 Body size check uses `content-length` (absent header is read as 0) and then `raw.length` after the whole body is buffered (`worker/src/index.ts:106-125`). Read with a limit or reject missing length.
- I-04 Architecture: `src/components/Editor.tsx` is a 543-line component whose single effect owns autosave, snapshots, save, AI orchestration, preferences and overlays. The defects A-004, A-007, A-009 and P-07 all live there and have no unit coverage because the logic is inside closures. Extracting an `EditorSession` (pure timers and persistence) and an `AiSession` class would make them testable. The pure command layer (`src/commands`, enforced by `scripts/check-pure-modules.mjs`) is a good boundary and is not the problem.
- I-05 Single points of failure: one AI provider (Workers AI, model name in both `wrangler.jsonc` and `worker/src/index.ts:12`), no timeout, no fallback, no retry. The only copy of user data is the browser's IndexedDB; there is no export reminder beyond the static trust note. The mock provider ships in the production Worker and is selected by an env var (`worker/src/index.ts:42-44`).
- I-06 Dexie has one schema version (`src/storage/db.ts:41-46`) and `parseBackup` rejects any version other than 1 (`backup.ts:103`). Both are fine now, but there is no migration path; plan `version(2)` and backup-version upgrade logic before the first schema change. The index `[docId+createdAt]` on snapshots is unused and `listSnapshots` sorts in memory.
- I-07 Scalability: `listDocuments()` loads the full `content` of every document for the menu list (`src/storage/documents.ts:21-23`), `createBackup` holds everything in memory, and `serializeBackup` pretty-prints with 2-space indent. Store a lightweight index (title, updatedAt, length) or use `Table.toCollection().primaryKeys` plus `get`.
- I-08 Dependency health (`npm audit`, 10 findings: 1 low, 9 moderate). Runtime: `diff@8.0.2` advisory GHSA-73rr-hh4g-fpgx (DoS in `parsePatch`/`applyPatch`); the app only calls `diffWordsWithSpace`, so it is not reachable, but bumping to 8.0.4 clears it. Dev only: `minimatch` via `eslint` and `typescript-eslint`. All versions are exact pins except `jsdom` (`^31.0.0`), which is used by one test file.
- I-09 CI/CD: `.github/workflows/deploy.yml` deploys on every push to `main` after `npm run verify` only. It does not run `format:check`, `check:pure` or the Playwright e2e job that `ci.yml` runs in parallel, so a failing e2e run does not block production. Make deploy depend on the CI workflow.
- I-10 Dead or misleading code: `normalizeKeyName` returns `lower` on both branches (`src/commands/keymap.ts:103-106`); the `'export'` effect (`src/commands/registry.ts:60`, `Editor.tsx:391-392`) has no producer; `AiMeta` (`src/ai/types.ts:12-16`) is unused, and the client ignores the Worker `meta` event; `DraftRecord.baseRev` is written but never read; `useStorage.ready` is unused; `src/export/plaintext.ts` and `src/export/source.ts` are one-line re-exports; empty placeholder folders (`src/mailmerge`, `src/components/MailMerge`, `src/commands/modes`) contain only `.gitkeep`. The Quit prompt text differs from FR-005-AC-10 (no `<committedAt>` or `<snapshotAt>`).
- I-11 No `ErrorBoundary` and no global `unhandledrejection` handler (`grep` found none in `src`), so a render error shows a blank page and async failures (A-013) are invisible. A minimal boundary that offers "export backup" would protect the user's data.
- I-12 The ghost request sends the same context twice (`text` and `context`, `Editor.tsx:296-304`), doubling the body size for the longest request.
- I-13 Time zone: the backup file name uses the UTC date (`src/App.tsx:102`, `toISOString().slice(0, 10)`), so it can be one day off from the user's local date. Cosmetic.

## Audit Pass Log

Status: pass 1 of 5 (architecture and deep code review) is completed.

Result: 20 findings in the numbered requirements (A-001 to A-020), 11 Potential items (P-01 to P-11) and 13 Improvement items (I-01 to I-13).

Numbered findings by severity: High 3 (A-001, A-002, A-003); Medium 10 (A-004, A-005, A-007, A-009, A-010, A-011, A-013, A-014, A-015, A-017); Low 7 (A-006, A-008, A-012, A-016, A-018, A-019, A-020). Critical 0. By classification: Confirmed 17, Probable 3 (A-005, A-015, A-016).

Files reviewed (read in full): `src/App.tsx`, `src/main.tsx`, `src/hooks/useStorage.ts`, `src/storage/*` (db, documents, autosave, snapshots, recovery, persist, preferences, backup), `src/components/Editor.tsx`, `src/components/OpeningMenu.tsx`, `src/components/BootScreen.tsx`, `src/components/PrintPreview.tsx`, `src/ai/*` (client, sse, ghost-text, types, diff), `src/commands/dot-parser.ts`, `src/commands/directives.ts`, `src/commands/registry.ts`, `src/commands/state-machine.ts`, `src/commands/keymap.ts` (lines 1-150 plus targeted greps of the rest), `src/commands/handlers/*` (ai, block, break, cursor, delete, file, find, help, history, index, outline, preferences), `src/editor/*` (cm-setup, command-adapter, state, overwrite, typography, typography-filter, dot-completion, typewriter, focus, decorations/ghost-text), `src/export/*` (download, markdown, plaintext, source, preview, print), `src/utils/text.ts`, `src/utils/unicode.ts`, all of `worker/src/*`, `package.json`, `wrangler.jsonc`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `.github/workflows/*`, `.gitignore`, and spec sections FR-005, FR-006, FR-007, FR-010 of `.kiro/specs/typewraith-mvp/requirements.md` plus the storage state machine in `design.md` (lines 168-218, 416-420). Existing tests were consulted only where named in findings (`tests/unit/commands/dot-parser.test.ts`, `tests/unit/storage/*`, `tests/e2e/ai.spec.ts`).

Commands run (all read-only for the application; scratch files live in `%TEMP%\tw-audit`):
- `git status --short`, `git log --oneline` (baseline check; working tree has uncommitted edits to 18 tracked files).
- `npm run typecheck` (exit 0), `npm run lint` (exit 0), `npx vitest run` (33 files, 152 tests passed), `node scripts/check-pure-modules.mjs` (boundaries OK), `npm audit` and `npm audit --omit=dev` (exit 1; 10 findings, see I-08).
- Scratch vitest runs from `%TEMP%\tw-audit` with a throwaway config (`root` set to the repository, `fake-indexeddb`): `scratch.test.ts` (A-002, A-003, A-004), `worker.test.ts` (A-001, A-006, I-01, I-02, R-W5), `storage.test.ts` (A-007, A-009, A-010, A-011, A-012, A-017, A-014), `probe2.test.ts` (A-016, A-017, A-018, A-019). No file in the repository was created, changed or deleted by this pass other than this document. The earlier `.kiro/specs/comprehensive-application-audit-fixes/.config.kiro` was left as it was.

Not reviewed or not verified in pass 1:
- Not run: Playwright e2e suite (needs a browser build), `wrangler dev` or a deployed Worker, `npm run build`, `npm run format:check`. No macOS, Firefox, Safari, IME or touch-device checks (A-015, P-01, P-03 rest on code reading).
- Not read in detail: `src/components/{DirectiveOutline,DirectiveRunBar,ExportBar,GhostDiff,HelpOverlay,PreviewBlocks,PreviewModal,PrefixMenu,SnakeOverlay,StatusBar}.tsx`, `src/games/snake.ts`, `src/editor/decorations/{block-highlight,dot-lines,focus}.ts`, `src/editor/theme-retro.ts`, `src/commands/{boot-keys,dot-completions}.ts`, `src/index.css`, `src/vite-env.d.ts`, `scripts/*`, `tests/**` beyond the files named above, `docs/*`, `README.md`, and the spec sections not listed above. The rendered-output, accessibility, visual, documentation and test-quality angles are left to later passes.
- Browser-level behaviour of A-002, A-003 and A-007 was inferred from the pure functions and the Editor code, not from a running browser.

Open questions for the owner:
1. Is a draft that is declined at the recovery prompt meant to be deleted (spec FR-005-AC-11) or kept (current behaviour, A-008)?
2. Should an older backup be allowed to replace a newer local document with the same ID (P-05), or should the import skip or ask per document?
3. Is the Worker intended to be a public, unauthenticated endpoint (I-01), and what monthly Workers AI budget is acceptable?
4. Should ArrowUp and ArrowDown follow visual lines (A-014) while `^E`/`^X` stay logical?
5. Is `.ghost` context meant to be about 1,500 words (spec) or the 8,000 character gateway limit (A-001)? One of them must change.
