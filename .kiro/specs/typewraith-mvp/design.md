# TypeWraith MVP — Technical Design

**Version**: 1.1  
**Last Updated**: November 5, 2026  
**Status**: Draft for approval  
**Implements**: `requirements.md` v2.2  
**Scope**: Kiroween hackathon MVP. Functional P0 features and a polished retro UI, deployed to a public URL for judging. Deployment hardening is out of scope (CON-004).

---

## 1. Design Goals

1. Make the keyboard-command engine and dot-command parser independently testable pure TypeScript modules. These are the original-engineering centerpiece for the submission (NFR-007-AC-5).
2. Keep the document source as plain text and keep AI output out of the document until explicit acceptance (FR-007).
3. Make every AI acceptance a single CodeMirror transaction, so one undo reverses it (FR-012-AC-3).
4. Keep the demo working from a local production build even though the submission requires a deployed public URL (CON-004-AC-3).
5. Prefer boring, proven pieces: CodeMirror 6 for editing, Dexie for storage, Vite + React for the shell, and Papa Parse for CSV in Phase 2.

### Non-Goals

- Production-grade abuse resistance or storage durability.
- Multi-tab coordination.
- Full print pagination, DOCX, legacy WordStar import.
- Cross-browser Classic fullscreen parity.

---

## 2. Architecture Overview

```
┌───────────────────────────────────────────────────────────────┐
│ React shell                                                    │
│  App.tsx → BootScreen / OpeningMenu / EditorScreen             │
│  Hooks: useEditor, useKeyboard, useAI, useStorage              │
└───────────────┬───────────────────────────────────────────────┘
                │ plain callbacks / state
┌───────────────▼───────────────────────────────────────────────┐
│ Command Engine (pure TS)                                       │
│  keymap.ts → KeySequenceMachine → CommandRegistry → handlers   │
│  dot-parser.ts → DotCommand[]                                  │
└───────────────┬───────────────────────────────────────────────┘
                │ dispatch transactions
┌───────────────▼───────────────────────────────────────────────┐
│ Editor Core (CodeMirror 6)                                     │
│  EditorView + StateFields: ghost state, block state, doc meta  │
│  Decorations: ghost-text, block-highlight, dot-line dimming    │
└───────────────┬───────────────────────────────────────────────┘
                │
┌───────────────▼───────────────────────────────────────────────┐
│ AI Engine (pure TS state machine + fetch transport)            │
│  ghostController → SSE client → Worker                         │
└───────────────┬───────────────────────────────────────────────┘
                │ HTTPS / SSE
┌───────────────▼───────────────────────────────────────────────┐
│ Cloudflare Worker (AI gateway)                                 │
│  validation → rate limit (KV) → provider adapter → SSE         │
│  Default provider: Cloudflare Workers AI binding (no key)      │
│  Optional adapters: OpenAI / Anthropic via Worker secrets      │
└───────────────────────────────────────────────────────────────┘
                │
┌───────────────▼───────────────────────────────────────────────┐
│ Storage (IndexedDB via Dexie)                                  │
│  documents · snapshots · drafts · preferences · templates      │
└───────────────────────────────────────────────────────────────┘
```

### Dependency direction

`components → hooks → commands/ai/storage/editor` and never the reverse. `commands/`, `ai/ghost-text.ts`, and `mailmerge/` must not import React or CodeMirror. Only `editor/` adapts pure state to CodeMirror.

---

## 3. Resolved Decisions

These were explicitly deferred by `requirements.md`.

### 3.1 AI Provider and Model

- **MVP default: Cloudflare Workers AI** through the `env.AI` binding. Verified model: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. The initial `@cf/meta/llama-3.1-8b-instruct-fp8` candidate was available but too weak for reliable rewriting.
- **Model availability was verified in the actual Cloudflare account before deploy.** `@cf/meta/llama-3.1-8b-instruct` is deprecated and redirects to the unavailable-model catalogue. Do not hardcode a model: read `AI_MODEL` from `wrangler.jsonc` vars, fail closed with a clear error if the binding rejects it, and record the verified model in `design.md` when confirmed.
- Rationale: no external API key to store, streaming support, free-tier friendly, edge latency, one deployable unit. It satisfies NFR-005 without a secret.
- **Provider abstraction**: `worker/src/providers/provider.ts` defines `stream(request): AsyncIterable<Delta>`; `workers-ai.ts` is the default. `openai.ts` and `anthropic.ts` are optional adapters that read secrets `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`.
- The client never selects an arbitrary provider; the worker reads `AI_PROVIDER` (default `workers-ai`) from `wrangler.toml` vars.
- NFR-005-AC-1 is interpreted as: any provider credential, if used, lives only in the Worker. Workers AI uses a binding and needs no credential.

### 3.2 Streaming Protocol

Use **SSE over `fetch`** (not `EventSource`: the request is a POST with a JSON body and needs an abort signal).

`POST /v1/ai/stream` → `200 text/event-stream`

```
event: meta
data: {"requestId":"...","model":"@cf/meta/llama-3.3-70b-instruct-fp8-fast"}

event: delta
data: {"text":"Tightened "}

event: delta
data: {"text":"sentence."}

event: done
data: {"finishReason":"stop"}
```

- Errors after the stream opens: `event: error` with `{"code":"provider_error","message":"..."}` then close.
- Errors before the stream opens: normal JSON `{error:{code,message}}` with 4xx/5xx.
- Heartbeat comment `: ping` every 15s prevents proxy timeouts.
- Client parses incrementally with `TextDecoder` and a line buffer; a `data:` line is accumulated until a blank line.
- `AbortController.abort()` on Escape (FR-007-AC-6).
- The Worker MUST translate provider-native streaming frames (Workers AI, OpenAI, Anthropic) into the `meta` / `delta` / `done` / `error` protocol. This translation is a separate adapter and MUST have an integration test that feeds recorded provider frames and asserts the emitted SSE sequence, including a chunk split mid-frame.

### 3.3 Prompt Templates and Context Budget

`worker/src/prompts.ts` exports builders by directive. All prompts return **only replacement text**, no Markdown fences, no commentary.

System preamble (shared):

```
You are a precise writing assistant embedded in a plain-text word processor.
Return ONLY the requested replacement or continuation text.
Do not add explanations, headings, fences, or quotation marks around the output.
Preserve the author's language unless the instruction asks for translation.
```

Assets-available budget: **8,000 tokens** approximation (`chars / 4`). Truncate context from the oldest end first. Limits:

| Directive | Target input | Extra context |
|-----------|--------------|---------------|
| `.ai tighten` / `tone` / `translate` / `summarize` | target paragraph (≤ 4,000 chars) | none |
| `.ai proofread` | target paragraph (≤ 4,000 chars) | none |
| `.ai personalise` (Phase 2) | template letter (≤ 4,000 chars) | one CSV row, formatted `field: value` |
| `.ghost [n]` | none | preceding ≤ 1,500 words, tail-truncated |

Personalisation prompt MUST include: "Use only the facts in the RECIPIENT DATA block. Do not invent employers, titles, locations, relationships, or achievements." and MUST echo the row data block verbatim.

### 3.4 Ghost-Text Ownership

- `src/ai/ghost-text.ts` — pure state machine and payload. No DOM/CodeMirror imports.
- `src/editor/decorations/ghost-text.ts` — the only renderer: a `StateField<DecorationSet>` plus `Effect` types, `.cm-ghost-text` marks/widgets.
- `src/editor/cm-setup.ts` — wires `EditorView.decorations.from(ghostField)` and subscribes to state transitions.
- `src/editor/command-adapter.ts` — applies pure command intents; the default implementation of a command's effect lives here, not in `src/commands/`.

### 3.5 Stale-Invalidation Algorithm

A suggestion is bound to:

```ts
interface GhostBinding {
  requestId: string;
  type: 'replace' | 'insert';
  from: number;        // replace range start, or insert anchor
  to: number;          // replace range end, or insert anchor
  originalText: string;
  docChangeSeq: number; // incremented on every doc-changing transaction
}
```

Rules:

1. While **streaming**, any document change invalidates the request (`docChangeSeq` differs). This is conservative and matches FR-007-AC-8.
2. When **Ready**, the binding is kept. On each doc change, map `from`/`to` through `ChangeDesc`:
   - replace: if any changed range overlaps `[from, to)` or `from`/`to` themselves were touched, invalidate.
   - insert: if any change intersects the anchor, invalidate; otherwise remap the anchor.
3. Acceptance re-checks the binding against the current document; if stale, remove the decoration and show "Suggestion is stale; run the directive again."
4. `originalText` is retained so undo inspection and stale checks remain cheap.

### 3.6 Storage State Machine and Snapshot Retention

Dexie schema (`src/storage/db.ts`), DB name `typewraith`, version 1:

```ts
documents: 'id, updatedAt, committedAt'
snapshots: '++id, docId, createdAt, [docId+createdAt]'
drafts:    'docId, updatedAt'
preferences: 'key'
templates: 'id, name, createdAt'
aiHistory: '++id, docId, createdAt'
```

Records:

```ts
interface DocumentRecord {
  id: string;            // crypto.randomUUID()
  title: string;
  content: string;       // source (dot commands intact)
  createdAt: number;
  updatedAt: number;
  committedAt: number;   // 0 until first explicit save
  committedRev: number;  // monotonic
}

interface SnapshotRecord { id?: number; docId: string; rev: number; content: string; createdAt: number; }
interface DraftRecord { docId: string; content: string; updatedAt: number; baseRev: number; }
```

Lifecycle:

```
new/open ──edit──▶ dirty
dirty ──5s idle──▶ draft (recovery only)
dirty ──^KS/^KD──▶ committed (committedRev++, committedAt = now, draft cleared)
dirty ──2 min──▶ snapshot (recovery point; does NOT change committedRev/committedAt)
crash/startup ──draft newer than committedAt?──▶ recover (load as dirty) | discard
^KQ ──▶ discard draft → restore the last explicit save (committedRev)
snapshot revert (P1 UI) ──▶ load snapshot as dirty content; an explicit save is still required
```

**Semantics (resolves the snapshot/commit ambiguity):**

- A **committed version** exists only after an explicit `^KS` or `^KD`. It is what `^KQ` restores.
- A **snapshot** is a periodic recovery point. It survives `^KQ`, but it never advances `committedRev` and never changes what `^KQ` restores.
- `^KQ` prompt reads: "Discard uncommitted changes since <committedAt>? Latest recovery point: <snapshotAt>". The recovery-point time is informational only.
- Loading a snapshot replaces the editor content but does not commit it; the document is dirty until the user saves.
- Recovery after a crash loads the draft as dirty content, not as a commit.

- Snapshot retention: after insert, delete the oldest rows until 5 remain per document (FR-005-AC-9).
- `navigator.storage.persist()` is requested once on first boot; denial is non-fatal and shown in preferences.
- Quota errors (`QuotaExceededError`) surface a toast and keep the in-memory document untouched.
- Multi-tab is explicitly uncoordinated (last write wins). No `BroadcastChannel` in MVP.

### 3.7 Rate Limiting and Worker Configuration

- KV namespace `RATE_LIMIT`.
- Fixed window per IP: key `rl:{ip}:{floor(now/60000)}`, `expirationTtl: 120`.
- Limit: **20 requests per minute per IP**; response `429` with `Retry-After: 60`.
- Body limit 64 KB; target text limit 8,000 chars; request timeout 30s.
- CORS: allowlist from `ALLOWED_ORIGINS` (comma-separated). Dev defaults `http://localhost:5173,http://127.0.0.1:5173`. Reject other origins at the worker, not the browser. When the SPA is served by the same Worker (see §3.9) the browser makes same-origin requests, and the allowlist still guards direct cross-origin callers.
- Vars: `AI_PROVIDER`, `AI_MODEL`, `ALLOWED_ORIGINS`. Secrets (optional adapters): `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`.
- Accepted risk: no auth; direct invocation is possible. Demo-grade only (NFR-005-AC-6).

### 3.8 Status Line Computation

- Page number: `floor(logicalLineIndex / 55) + 1` for the MVP. This is a display convention, not real pagination.
- Line/column: count **grapheme clusters** with `Intl.Segmenter('en', {granularity:'grapheme'})`, with `Array.from` as fallback. Tabs advance to the next 8-column stop.
- Wrapped visual lines do not change the logical line number; the status shows logical positions.
- If `.lm`/`.rm` are present, reflow (P1) uses them; the ruler is P1.

### 3.9 Deployment Platform (Decision: Cloudflare)

- **Decision**: deploy everything on Cloudflare: one platform for the static SPA and the AI gateway, so there is no cross-origin setup and one place to manage bindings (`AI`, `RATE_LIMIT` KV).
- **Preferred topology**: a single Worker that (a) serves the built SPA as **Workers static assets** with `not_found_handling: "single-page-application"`, and (b) handles `POST /v1/ai/stream`. The browser then calls the API same-origin.
- **Alternative**: Cloudflare Pages for the SPA plus the separate gateway Worker, with CORS via `ALLOWED_ORIGINS`.
- **Resolved at M0 (`T-M0-14`)**: Workers static assets, single Worker, same origin. Verified locally with `wrangler dev` against the installed wrangler 4.158.0: `/v1/health` returns the Worker JSON, `/` serves the built SPA, an unknown route such as `/some/spa/route` falls back to `index.html` (200), and an unknown `/v1/*` route returns the Worker's 404 JSON. Config lives in `wrangler.jsonc`: `assets.directory = ./dist`, `not_found_handling = single-page-application`, `run_worker_first = ["/v1/*"]`. Cloudflare's docs site timed out during planning, so this rests on the shipped wrangler config schema plus the local test; confirm with the first real deploy (`T-M0-15`).
- Base path is `/` on a `*.workers.dev` or custom domain; no sub-path handling is needed.
- The deploy runs from CI or `npm run deploy` (`wrangler deploy`); the empty shell must deploy on day one.
- The deployed URL and the `README.md` link must be identical to the URL submitted to Devpost (`CON-002-AC-6`).

---

## 4. Module Design

### 4.1 Keymap (`src/commands/keymap.ts`)

Single source of truth (FR-008-AC-6):

```ts
export type Mode = 'classic' | 'compatible' | 'both';

export interface KeyBinding {
  id: string;              // command id
  key: string;             // KeyboardEvent.key, lowercased
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  mode: Mode;
  description: string;
  group: 'cursor' | 'delete' | 'block' | 'file' | 'find' | 'format' | 'ai';
  sequence?: string[];     // e.g. ['ctrl+k','b'] for multi-key
}
```

- `resolveBindings(mode)` filters by `mode` and emits concrete combos.
- A unit test asserts no duplicate `(key, ctrl, alt, shift)` within each mode (FR-008-AC-9).
- `docs/KEYS.md` is generated from this table.

### 4.2 Sequence Machine (`src/commands/state-machine.ts`)

Pure class, no DOM:

```ts
type MachineResult =
  | { kind: 'command'; id: string }
  | { kind: 'pending'; prefix: string; expiresAt: number }
  | { kind: 'menu'; prefix: string }
  | { kind: 'reset' }
  | { kind: 'cancelled' }
  | { kind: 'none' };

class KeySequenceMachine {
  constructor(bindings: ResolvedBinding[], clock?: () => number, delayMs?: number);
  feed(event: KeyEventLike): MachineResult;
  tick(): MachineResult; // returns 'menu' once when the delay has elapsed
  reset(): void;
  isPending(): boolean;
  pendingCombos(): string[];
}
```

- Prefix keys `^K`, `^Q`, `^O` (and Compatible `Alt` equivalents) enter a pending state; the 600ms timer drives the prefix menu (FR-009-AC-3).
- Escape clears pending state and hides the menu.
- Feed is driven by one CodeMirror `keydown` handler that calls `preventDefault()` only when it recognizes a sequence; unrecognized keys fall through to native editing.

### 4.3 Command Registry and Handlers (`src/commands/registry.ts`, `handlers/*`)

`src/commands/` stays pure TypeScript. It may describe an intended edit but must not import or touch `EditorView`.

```ts
interface CommandContext {
  doc: { text: string; version: number };
  selection: { from: number; to: number };
  block: BlockState | null;
  prefs: Preferences;
  pageSize: number;
}
type CommandIntent =
  | { kind: 'transaction'; changes: Array<{ from: number; to: number; insert: string }>; selection?: { from: number; to: number }; userEvent?: string; block?: BlockState | null }
  | { kind: 'selection'; selection: { from: number; to: number } }
  | { kind: 'block'; block: BlockState | null }
  | { kind: 'preferences'; prefs: Partial<Preferences> }
  | { kind: 'compound'; intents: readonly CommandIntent[] }
  | { kind: 'effect'; effect: 'save' | 'save-and-exit' | 'quit' | 'export' | 'ai-run' | 'ghost-accept' | 'ghost-reject' | 'undo' | 'redo'; payload?: unknown }
  | { kind: 'noop' };
interface Command { id: string; run(ctx: CommandContext): CommandIntent | Promise<CommandIntent>; }
```

`transaction.block` applies a block-state change in the same dispatch. `selection` is a cursor-only move. `preferences` is applied by the shell (persisted by storage); `compound` is resolved left to right. `undo`/`redo` are effects because they use CodeMirror's history rather than a plain transaction.

`src/editor/command-adapter.ts` is the only module that imports CodeMirror for command execution: it builds a `CommandContext` from the current `EditorState`, invokes the pure handler, and applies the returned `CommandIntent` as a transaction, selection, block effect, preference callback, or history effect. This keeps `scripts/check-pure-modules.mjs` and the design consistent.

Handlers are thin and stateless; the registry is injected. No handler owns global state.

**Phase 2 extensibility (Phase 1 requirement):** the dot-command interpreter MUST expose `registerDotHandler(name, handler)` and a parser variant for additional directives. Phase 2 adds `.ai personalise` and merge-field directives by registering handlers, without changing the editor, command adapter, or keymap. Do not implement the MailMerge infrastructure in Phase 1.

### 4.4 Dot Parser (`src/commands/dot-parser.ts`)

Pure, line-oriented, no DOM. It never mutates the document.

```ts
export type ParsedDot =
  | { kind: 'classic'; name: 'pa'|'he'|'fo'|'lm'|'rm'|'cp'; param: string; line: number }
  | { kind: 'ai'; instruction: string; args: string[]; raw: string; line: number }
  | { kind: 'ghost'; words: number; raw: string; line: number }
  | { kind: 'unknown'; raw: string; line: number };

export function parseLine(line: string, lineNumber: number): ParsedDot | null;
export function parseDocument(text: string): { dots: ParsedDot[]; lines: string[] };

// Replace-type (.ai) and insert-type (.ghost) resolve differently.
export function resolveAiTarget(text: string, cursor: { line: number; ch: number }, selection?: { from: number; to: number }): { from: number; to: number; text: string } | null;
export function resolveGhostInsertion(text: string, directiveLine: number): { anchor: number; context: string };
```

Grammar (informal):

```
dot-line   := "." command [SP params]
command    := "pa" | "he" | "fo" | "lm" | "rm" | "cp" | "ai" | "ghost" | unknown-word
ai         := "ai" SP instruction
ghost      := "ghost" [SP integer]
```

**Directive identity is separate from target resolution.** The parser reports where the directive is; the resolver decides what it operates on. The caller must never infer the target from the parser's `line` alone.

Target resolution (FR-006-AC-10):

- **replace (`.ai`)**: selection wins; else cursor on the directive line → next non-empty paragraph; else cursor inside a paragraph → that paragraph; else `null` (error).
- **insert (`.ghost`)**: there is no paragraph target. Use the preceding text (up to ~1,500 words, tail-truncated) as context and return an insertion anchor immediately after the directive line. At end of document this still works: anchor is `doc.length`. This is what makes the closing line `The door slowly opened.` → `.ghost 120` at EOF valid.

The parser is the primary unit-test target. Fixtures: empty lines, CRLF, leading spaces before `.` (not a dot command), unknown commands, `.ghost` without count, malformed margins, `.ghost` as the final line with no trailing newline.

### 4.5 Editor Core (`src/editor/`)

- `cm-setup.ts`: builds `EditorState` with `basicSetup` trimmed down, `history()` (undo depth target 100), custom keymap layer, theme compartment, ghost field, block field, dot-line decoration.
- `command-adapter.ts`: the only command-execution module that imports CodeMirror. It builds a `CommandContext` from `EditorState` and applies a pure handler's `CommandIntent`; no handler under `src/commands/` may import CodeMirror.
- Dot-line dimming: a `ViewPlugin` computes line decorations for recognized dot lines; unknown dot lines are not dimmed (FR-006-AC-8).
- Block state: `StateField<{begin: number; end: number; hidden: boolean} | null>`; selection is a standard CodeMirror selection so copy/move use transactions.
- Undo: `history()` with `newGroupDelay: 300`; AI acceptance dispatched as one transaction with `userEvent: 'ai.accept'`; CodeMirror groups it separately.

### 4.6 Ghost Controller (`src/ai/ghost-text.ts` + `src/ai/client.ts`)

Pure state machine:

```ts
type GhostState =
  | { phase: 'idle' }
  | { phase: 'requested'; req: GhostRequest }
  | { phase: 'streaming'; req: GhostRequest; text: string }
  | { phase: 'ready'; req: GhostRequest; text: string }
  | { phase: 'error'; message: string };

interface GhostRequest {
  requestId: string;
  type: 'replace' | 'insert';
  from: number; to: number;
  instruction: string;
  originalText: string;
  docChangeSeq: number;
}
```

Transitions: `idle → requested → streaming → ready → idle` on accept/reject; `requested|streaming → error`; any active state → `idle` on cancel.

`client.ts`:

```ts
async function streamAI(req: AIRequest, onDelta: (t: string) => void, signal: AbortSignal): Promise<AIResult>
```

- Parses SSE incrementally; rejects on HTTP error, `event: error`, or abort.
- One in-flight request (FR-007-AC-7); a second trigger returns the "already in progress" error.

### 4.7 Storage (`src/storage/`)

- `documents.ts`: `listDocuments`, `getDocument`, `createDocument`, `commitDocument` (writes document + optional snapshot boundary), `deleteDocument`.
- `autosave.ts`: debounce 5s; writes `drafts`; skips when content equals the last committed version.
- `recovery.ts`: compares `draft.updatedAt` with `document.committedAt`; returns a recover/discard prompt model.
- `preferences.ts`: theme, keyboard mode, active document. (Help delay is a fixed 600ms in the MVP.)
- `snapshots.ts`: `createSnapshot`, `listSnapshots`, `revertToSnapshot`, retention cleanup (5).

### 4.8 MailMerge (`src/mailmerge/`) — Phase 2, deferred

Not part of the MVP gate. Keep the module boundary only; implement once the core is verified, deployed, and stable (see the gate in `tasks/phase2/mailmerge.md`). It may land before the submission deadline but must never block it.

- `csv-parser.ts`: Papa Parse wrapper with `header: true`, `skipEmptyLines: true`; returns `{fields, rows}`.
- `template.ts`: extract `&field&`, validate against fields, deterministic substitution.
- `generator.ts`: per-row preview models; queue rows sequentially for AI personalisation, never overlapping requests.
- `personalise.ts`: builds the worker request; only row data plus template text is sent.

### 4.9 Export (`src/export/`)

- `markdown.ts`: parse dots; drop recognized directive/formatting lines; `.pa` → `---`; keep unknown dot lines verbatim.
- `plaintext.ts`: drop recognized lines; `.pa` → `\f`.
- `source.ts`: identity export for backup and re-import; every dot line survives.
- `print.ts` (P1): build a print document with page CSS; `.he`/`.fo`/`.lm`/`.rm`/`.cp` applied on a best-effort basis.

### 4.10 UI (`src/components/`, `src/theme/`)

- `BootScreen`: 2–3s animation, any key skips.
- `OpeningMenu`: document list, new/open/import, delete, keyboard mode, theme. (Snapshot browser is P1.)
- `EditorScreen`: status line, CodeMirror host, prefix-menu overlay, AI status. (Ruler is P1.)
- `StatusBar`: file name, page, line, column, insert/overwrite, AI state, keyboard mode.
- `PrefixMenu`: renders options for the active ^K/^Q/^O prefix after 600ms.
- Theme: CSS custom properties on `:root` (`--bg`, `--fg`, `--dim`, `--accent`); CodeMirror theme via a compartment so switching does not recreate the editor.

---

## 5. AI Request Lifecycle

```
User presses ^OA (or Alt+O A)
  → Command handler resolves target via dot-parser
  → GhostController.begin(request)            [phase: requested]
  → client.streamAI POST /v1/ai/stream
  → Worker: validate origin, size, rate limit
  → Provider streams deltas
  → client parses SSE → onDelta → controller.append   [phase: streaming]
  → editor field updates DecorationSet
  → stream done → controller.ready           [phase: ready]
  → user ^KG → single CM transaction → phase idle
  → user Esc → abort + clear → phase idle
```

Failure behavior:

| Failure | State | UI |
|---------|-------|----|
| Network error | `error` | status line message, document unchanged |
| HTTP 429 | `error` | "Too many requests; try again in a minute" |
| Timeout (30s) | `error` | "AI request timed out" |
| Origin rejected | `error` | "AI gateway rejected this origin" |
| Stale suggestion | `idle` | "Suggestion is stale; run the directive again" |

---

## 6. Security and Privacy

- The browser never holds provider credentials. Workers AI uses a binding; optional adapters read Worker secrets only.
- Document text leaves the browser only on ^OA. MailMerge personalisation (Phase 2) is the only other path.
- The worker logs `requestId`, status, duration, and byte counts; it never logs document text or credentials.
- CORS allowlist is enforced server-side; preflight `OPTIONS` returns the allowed headers without touching the provider.
- Request bodies are size-limited before parsing.
- The worker returns generic provider errors; no upstream bodies are echoed.
- Accepted MVP risk: unauthenticated endpoint, best-effort KV rate limiting.

---

## 7. Testing Design

### Unit (Vitest, no DOM)

| Area | File | Key cases |
|------|------|-----------|
| Keymap | `tests/unit/commands/keymap.test.ts` | no duplicate combos per mode, every command has a binding, Classic/Compatible filtering |
| Sequence machine | `tests/unit/commands/state-machine.test.ts` | ^K,^Q,^O prefixes, timeout, Escape reset, unknown key reset |
| Dot parser | `tests/unit/commands/dot-parser.test.ts` | all commands, unknown preserved, CRLF, malformed margins, `.ghost` default/count, target resolution |
| Ghost lifecycle | `tests/unit/ai/ghost-text.test.ts` | transitions, single request, stale invalidation, accept payload |
| Storage | `tests/unit/storage/documents.test.ts` | draft/commit/snapshot retention, recovery comparison |
| MailMerge (Phase 2) | `tests/unit/mailmerge/*.test.ts` | parsing, field extraction, substitution, missing fields |
| Unicode | `tests/unit/unicode/*.test.ts` | grapheme columns for Hindi and combining chars, tab stops |

### Property-based (fast-check, no DOM)

| Property | Module | Invariant |
|----------|--------|-----------|
| Round trip | `dot-parser` + `export/source` | parse then source-export returns the input unchanged; unknown dot lines survive every rendered export |
| Machine safety | `state-machine` | arbitrary key streams never throw; Escape always clears a pending prefix |
| Range mapping | `ai/ghost-text` | mapped ranges stay in bounds; edits overlapping the target always invalidate |
| Accept/undo | `editor/command-adapter` (headless EditorState) | accept then one undo restores the exact original document |
| Ghost insertion | `resolveGhostInsertion` | anchor is always in bounds, including EOF without a trailing newline |
| Columns | `utils/unicode` | grapheme columns never exceed grapheme length and are monotonic |

### E2E (Playwright, Chromium first)

- Boot → new document → type with diamond keys.
- Block mark/copy/move/delete + undo.
- Save, reload, recovery prompt. (Snapshot browser UI is P1.)
- AI: mocked SSE worker (or a local fixture server) → streaming ghost → accept → one undo restores original → Escape cancels.
- Stale: edit during streaming → suggestion invalidated.
- MailMerge (Phase 2): CSV import → preview → personalise (mocked) → accept.
- Export: `.md` has no dot lines, unknown dot lines preserved.
- Offline: load then disable network; editing still works; AI shows unavailable.

### Fixtures

`tests/fixtures/documents/*.txt`, `tests/fixtures/csv/*.csv`, `tests/fixtures/unicode/*.txt` (Hindi, emoji ZWJ, combining marks, mixed scripts).

---

## 8. Implementation Milestones

Aligned to P0, in dependency order. Each milestone has its own file under `tasks/`, with subtasks, deliverables, tests, and a definition of done. Start at `tasks/README.md`.

1. **M0 — Scaffold**: Vite + React + TS strict, Tailwind, Vitest, Playwright, ESLint/Prettier, CI (typecheck/lint/test/build).
2. **M1 — Editor + keymap**: CodeMirror setup, keymap table, sequence machine, cursor/delete/block handlers, undo/redo, status line skeleton.
3. **M2 — Storage + screens**: Dexie schema, opening menu, save/open/import, autosave/recovery/snapshots, boot screen.
4. **M3 — Dot parser + decorations**: parser, dimming, target resolution, export stripping.
5. **M4 — AI path**: Worker skeleton + SSE, prompts, ghost state/decorations, ^OA, accept/reject, stale invalidation.
6. **M5 — MailMerge (Phase 2, not part of the MVP gate)**: CSV, fields, preview, `.ai personalise`, sequential batch.
7. **M6 — Polish**: themes, prefix menus, overwrite toggle (Insert key only), Unicode columns. Ruler, help-delay setting, in-app help, and snapshot browser are P1.
8. **M7 — Hardening for demo**: E2E coverage, offline check, README/KEYS docs, deploy frontend + Worker, verify the public URL, demo rehearsal.

Each milestone ends with typecheck + lint + tests green; P0 criteria traced to tests.

---

## 9. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Ghost decorations and undo interactions produce double-undo | Medium | Single transaction on accept; E2E asserts one undo restores original |
| Stale detection misses a range shift | Medium | Conservative invalidation while streaming; map positions on Ready; unit tests for shifts |
| Browser-reserved keys ruin the keyboard feel | High | Compatible mode default; Classic is P1; document limits in KEYS.md |
| Worker streaming buffered by proxies | Low | SSE + `: ping` heartbeats; `no-transform` cache header |
| Dexie quota errors lose work | Low | persist() request, explicit quota toast, export guidance |
| 500k-char performance target (P1) | Medium | CodeMirror handles the buffer; keep decorations line-local; MVP target is 100k characters |
| Scope creep from P1 | High | Enforce P0 gate; P1 only after all P0 tests pass |
| AI provider rate limits during demo | Medium | Cache one demo response? No — instead pre-warm and keep a fallback message; demo with a short directive |

---

## 10. Open Questions

1. Which exact Workers AI model is available on the hackathon account (verify before M4).
2. Whether `.ai proofread` replace-type output is acceptable to judges or whether a minimal annotation list is needed for the demo (currently P1).
3. Whether the demo will use a deployed worker or a local `wrangler dev` instance behind a tunnel.
