# TypeWraith

> Some software refuses to die.

TypeWraith is a keyboard-only writing tool where dot commands drive an LLM. Lines that start with a period are in-band instructions inside the document. Run one, and the answer appears as dim ghost text that you accept or dismiss. One undo reverses an accepted suggestion.

**Live app:** https://typewraith.championsprep.fyi

Built for **Kiroween 2026**.

![TypeWraith editor with the directive outline and a ghost diff](docs/screenshots/hero.png)

[Demo GIF](docs/screenshots/demo.gif) · [Boot](docs/screenshots/boot.png) · [Print preview](docs/screenshots/print.png) · [Help](docs/screenshots/help.png) · [Source/rendered preview](docs/screenshots/preview.png)

## Features

- WordStar-style diamond navigation, word motion, block operations, and one-step undo.
- A boot screen with the generated diamond and core shortcuts, and an `Alt+H` help pointer on the opening menu.
- A hidden 80s easter egg; the opening menu gives a small nudge.
- A pure TypeScript command engine with Classic and Compatible keyboard modes.
- Dot commands: `.ai tighten`, `.ai tone formal`, `.ai translate`, `.ai proofread`, `.ai summarize`, `.ghost [n]`, plus `.pa`, `.he`, `.fo`, `.lm`, `.rm`, `.cp`.
- A visible **Run directive** bar with a persistent next-step hint, plus `Alt+O A`.
- Ghost text as decorations: never inserted until accepted, and acceptance is one undoable transaction.
- IndexedDB persistence with recovery drafts, five retained snapshots, and JSON backup export/import.
- Smart typography: `--`, `...`, and straight quotes become em dashes, ellipses, and curly quotes as you type. Dot-command lines are left untouched.
- Markdown, plain text, and exact source export.
- Print preview that honors `.he`, `.fo`, `.lm`, `.rm`, and `.pa`, then prints or saves to PDF through the browser.
- Green or amber phosphor theme, with a boot screen.
- Grapheme-aware columns and cursor movement, including Hindi and combining characters.

## Keyboard

Compatible mode is the default. Classic mode uses the historical bindings; full reference in `docs/KEYS.md`.

| Action | Compatible | Classic |
|--------|------------|---------|
| Move | Arrows or `^E/^X/^S/^D` | `^E/^X/^S/^D` |
| Word | `^A` / `^F` | `^A` / `^F` |
| Delete char/word/line | `Alt+G` / `Alt+T` / `Alt+Y` | `^G` / `^T` / `^Y` |
| Blocks | `Alt+K B/K/C/V/Y/H` | `^K B/K/C/V/Y/H` |
| Save / done / quit | `Alt+K S/D/Q` | `^K S/D/Q` |
| Undo / redo | `^U` / `^Q U` | `^U` / `^Q U` |
| Run AI directive | `Alt+O A` | `^OA` |
| Accept / reject ghost | `Alt+K G` / `Esc` | `^KG` / `Esc` |
| Overwrite | Insert | Insert |
| Help | `Alt+H` | `Alt+H` |
| Focus mode | `Alt+O Z` | `^OZ` |
| Typewriter scrolling | `Alt+O T` | `^OT` |

Ctrl+V is never bound, so system paste always works.

## Dot commands

```
The door slowly opened.

.ghost 120
```

Put the cursor on the directive line or in its target paragraph, then run it. `.ai` targets a paragraph; `.ghost` inserts after the directive, including at end of document. Unknown dot lines are preserved. Full reference: `docs/DOT_COMMANDS.md`.

## Architecture

```
React shell
  └─ lazy-loaded Editor → CodeMirror 6
       ├─ pure Command Engine (keymap, sequence machine, registry, handlers)
       ├─ editor adapters (command adapter, state fields, decorations)
       ├─ pure AI engine (ghost state + SSE client) → Cloudflare Worker
       └─ IndexedDB storage (Dexie)
```

The command engine, dot parser, and ghost state machine never import React or CodeMirror. A repository check enforces that boundary.

## Run from a clean checkout

Use Node.js 24, the version used in CI. The local mock produces a fixed
suggestion and runs without a Cloudflare account or an AI key.

```bash
npm ci
npm run build
npm run worker:dev -- --local --var AI_PROVIDER:mock --var AI_DAILY_REQUEST_LIMIT:0
```

Open `http://localhost:8787` in a desktop browser. Use `npm run dev` instead for
editor development with hot reload. Vite proxies AI requests to the local
Worker on port 8787 when it is running.

### Try a rewrite

Click **Skip**, choose **New document**, and paste these lines.

```text
.ai tighten
The midnight train arrived in the station at exactly twelve o’clock.
```

Put the cursor on `.ai tighten`, click **Run directive**, review the text, and
click **Send to AI**. When the suggestion is ready, press **Alt+K**, then **G** to
accept it. Press **Alt+K**, then **S** to save. Reload and reopen
**UNTITLED.TXT** to see the saved text. The hosted demo uses Workers AI.

### Run the checks

```bash
npm run typecheck
npm run lint
npm run test:unit -- --pool=threads --maxWorkers=2
npx playwright install chromium
npm run test:e2e
```

## Deploy

With dependencies installed and Wrangler signed in, build and publish the hackathon demo in one command.

```bash
npm run deploy
```

The hackathon demo includes hosted AI with 50 shared requests per UTC day. The optional GitHub **Deploy** workflow runs the same command when started manually with Cloudflare secrets configured. [Deployment and recovery notes](docs/README.md#deployment)

## How Kiro was used
- **Specs:** a requirements-first feature spec (180+ criteria, 117 subtasks) and a bugfix spec from a 20-finding audit.
- **Steering:** four files, one loaded only for test files.
- **Hooks:** six, in `.kiro/hooks/`: lint the saved file, module-boundary check, regenerate `docs/KEYS.md` from the keymap, block agent writes to `.env`, verify after each spec task, and git status at session start.
- **Skills and agent:** five skills and a read-only reviewer agent.
- **MCP and tests:** Playwright MCP config and six property-based test files.

Full write-up with evidence: [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).
## Known limitations

- A stale tab is asked to save its edits as a separate copy. TypeWraith does not merge edits across tabs.
- IndexedDB may be evicted; export is the durable backup.
- Public AI shares a daily request allowance across both hostnames and limits each source IP to 20 requests per minute.
- Classic fullscreen capture requires the Keyboard Lock API (Chromium only).
- Snapshot browser, ruler, find/replace, DOCX/EPUB import, and MailMerge are P1/Phase 2.

## Documentation

- [`docs/README.md`](docs/README.md) — extended overview
- [`docs/KEYS.md`](docs/KEYS.md) — generated keyboard reference
- [`docs/DOT_COMMANDS.md`](docs/DOT_COMMANDS.md) — command reference
- [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) — Kiro write-up
- [`docs/DEVLOG.md`](docs/DEVLOG.md) — development log
- [`docs/DEMO.md`](docs/DEMO.md) — 3-minute demo script
- [`docs/BLOG.md`](docs/BLOG.md) — blog draft
- [`docs/SOCIAL.md`](docs/SOCIAL.md) — social copy
- [`.kiro/specs/typewraith-mvp/`](.kiro/specs/typewraith-mvp/) — requirements, design, tasks

## License

[MIT](LICENSE)

## Historical note

TypeWraith is a clean-room tribute to the dot-command word processors of the late 1970s and 1980s, such as WordStar. It contains no code, binaries, or documentation from those products. The historical name appears only in documentation, never in the product UI.
