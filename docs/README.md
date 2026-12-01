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
npx playwright install chromium
npm run test:e2e     # Playwright
npm run check:pure   # module boundary check
```

Unit tests cover the keymap, sequence machine, parser, resolvers, exports, ghost state, storage transitions, rate limiting, prompts, and Unicode. Playwright covers the editor, blocks, undo, dot dimming, export, save/reload, import, recovery, AI mock flows, themes, offline editing, and performance smoke tests.

## Deployment
Live at **https://typewraith.championsprep.fyi**. The `typewraith.techadmin-e9e.workers.dev` URL remains as a fallback.

Run `npm ci` on a fresh checkout and `npx wrangler login` if Wrangler needs authentication. Then run `npm run deploy` for each demo update. It builds the client and publishes it with the gateway as one Cloudflare Worker.

Open the live site after deployment and run `.ai tighten` above a short paragraph. The demo allows 50 AI requests per UTC day across both hostnames and 20 per IP per minute. To pause hosted AI while keeping the editor available, run `npm run deploy -- --var AI_DAILY_REQUEST_LIMIT:0`.

The manual GitHub **Deploy** workflow uses the same command with the repository's `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets. The CI workflow runs checks on pushes to `main` and pull requests.

### Recovery build

Build the normal client with `npm run build` and the recovery client with
`npm run build:rollback`. Keep both asset directories alongside the same Worker
bundle and Wrangler configuration. The recovery client retains the current
IndexedDB schema and editing features and disables AI in the UI. Serve it with
`AI_DAILY_REQUEST_LIMIT=0`.

For staging, deploy the recovery assets with
`npx wrangler deploy --name typewraith-staging --assets .wrangler/rollback --var AI_DAILY_REQUEST_LIMIT:0`.
Record the version ID. Deploy the candidate assets as another version of the same
staging Worker, using the same Durable Object binding and migration. Roll back
to the recorded recovery version, then verify a draft written during rollback
opens in the candidate after rolling forward. The pre-migration Worker is outside
this rollback path.

The candidate also mirrors one current-revision recovery draft per document to
the legacy IndexedDB store and imports drafts written by an older client. The
recovery build uses the full per-session draft store.

Wrangler applies the SQLite Durable Object migration when it first deploys the
Worker. The Cloudflare dashboard manages the optional custom domain. A new
deployment can use its `workers.dev` URL.
## Known limitations

- Concurrent edits are preserved separately. A stale save offers to create a copy instead of replacing a newer committed revision.
- IndexedDB may be evicted; export is the durable backup.
- The gateway is public when AI is enabled. Its request cap limits this deployment's inference calls.
- Classic fullscreen capture requires the Keyboard Lock API (Chromium only).
- The request allowance applies to this Worker. Account-wide billing controls are managed separately.
- The editor chunk is lazy-loaded; the initial bundle stays small, but the editor chunk is sizable.
- Snapshot browser UI, ruler, find/replace, and MailMerge are P1/Phase 2.

## Kiro
`docs/KIRO_USAGE.md` is the write-up. In short: a requirements-first feature spec (117 subtasks) and a bugfix spec from an audit, four steering files, six hooks (lint, module boundary, keymap-to-docs, secret guard, verify-after-task, session context), five skills, a read-only reviewer agent, Playwright MCP, and six property-based test files.
