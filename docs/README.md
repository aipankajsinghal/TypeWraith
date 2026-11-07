# TypeWraith — Project Overview

TypeWraith is a keyboard-only writing tool where dot commands drive an LLM. It is a clean-room tribute to the dot-command word processors of the late 1970s and 1980s, rebuilt for the browser.

## Screens

![Editor with ghost diff and directive outline](screenshots/hero.png)

- **Boot:** the tagline, a generated diamond-and-shortcuts legend, and a skip key.
- **Opening menu:** document list, new, import `.txt`/`.md`, JSON backup export/import, delete, keyboard mode, theme, and an `Alt+H` help pointer.
- **Editor:** status line, export bar, run bar, CodeMirror text area, prefix menu, ghost text, word-level suggestion diff, and source/rendered preview.
- **Help:** `Alt+H` opens the keyboard and dot-command reference, generated from the keymap.
- **Outline:** `Alt+O L` lists the AI directives, their targets, and jumps to them.
- **Export:** Markdown, plain text, exact source, and a print preview that honors the classic page commands.

## Architecture

```
React shell
  └─ Editor (lazy-loaded) ── CodeMirror 6
       ├─ Command Engine (pure): keymap → sequence machine → registry → handlers
       ├─ Editor adapters: command-adapter, state fields, decorations
       ├─ AI Engine (pure state + SSE client) → Cloudflare Worker → Workers AI
       └─ Storage: IndexedDB via Dexie
```

The command engine and dot parser never import React or CodeMirror. `src/editor/command-adapter.ts` is the only command executor that touches an `EditorView`.

## Keyboard

Compatible mode is the default; Classic mode is the historical mapping. See `docs/KEYS.md` (generated from `src/commands/keymap.ts`).

Core bindings:

- Diamond: `^E`/`^X`/`^S`/`^D`, plus arrow keys.
- Word motion: `^A`/`^F`.
- Deletion: `^G`, `^T`, `^Y`, Backspace.
- Blocks: `Alt+K B/K/C/V/Y/H` in Compatible; `^K` variants in Classic.
- Files: `Alt+K S` save, `Alt+K D` save and done, `Alt+K Q` quit.
- Undo/redo: `^U` / `^Q U`.
- AI: `Alt+O A` run, `Alt+K G` accept, `Esc` reject.
- Autocomplete: type `.` for commands, `.ai ` for instructions.
- Help: `Alt+H`.
- Overwrite: Insert key only (Ctrl+V stays paste).

## Dot commands

`docs/DOT_COMMANDS.md` has the full reference. Short version:

```
.ai tighten
.ai tone formal
.ai translate hindi
.ai proofread
.ai summarize
.ghost 120
.pa
.he Header
.fo Footer
.lm 5
.rm 70
.cp 2
```

Unknown dot lines are preserved. `.ghost` inserts after the directive, including at EOF.

## Storage

- IndexedDB via Dexie: documents, recovery drafts, snapshots, preferences.
- A committed version exists only after `^KS`/`^KD`.
- Recovery drafts are written after 5 seconds of inactivity.
- Durable snapshots are written every 2 minutes and five are retained.
- Browser storage is not permanent; export important work.
- JSON backup export/import covers documents, snapshots, drafts, and preferences. Import merges by document ID.

## AI safety

- Suggestions are decorations; the document is unchanged until acceptance.
- Acceptance is one transaction, so one undo reverses it.
- One request in flight; MailMerge batch generation queues (Phase 2).
- Any document change invalidates an active suggestion.
- API credentials never reach the client; the Worker holds the provider binding/secrets.

## Testing

```bash
npm run verify       # typecheck + lint + unit/property tests
npm run test:e2e     # Playwright
npm run check:pure   # module boundary check
```

Unit tests cover the keymap, sequence machine, parser, resolvers, exports, ghost state, storage transitions, rate limiting, prompts, and Unicode. Playwright covers the editor, blocks, undo, dot dimming, export, save/reload, import, recovery, AI mock flows, themes, offline editing, and performance smoke tests.

## Deployment

Live at **https://typewraith.championsprep.fyi**. The `typewraith.techadmin-e9e.workers.dev` URL remains as a fallback.

Cloudflare serves the SPA as Workers static assets and routes `/v1/*` to the Worker. `wrangler.jsonc` binds Workers AI (`AI`), KV rate limiting (`RATE_LIMIT`), and the `@cf/meta/llama-3.3-70b-instruct-fp8-fast` model. `npm run deploy` builds and deploys. The Worker is same-origin and also allows the local Vite origin for development.

## Known limitations

- Multi-tab editing is not coordinated; last write wins.
- IndexedDB may be evicted; export is the durable backup.
- The Worker is unauthenticated and rate limiting is best-effort.
- Classic fullscreen capture requires the Keyboard Lock API (Chromium only).
- Real Workers AI model verification and spending caps are pending.
- The editor chunk is lazy-loaded; the initial bundle stays small, but the editor chunk is sizable.
- Snapshot browser UI, ruler, find/replace, print, and MailMerge are P1/Phase 2.

## Kiro

See `docs/KIRO_USAGE.md` for the spec workflow, steering, hooks, skills, reviewer agent, MCP configuration, and property-based tests.
