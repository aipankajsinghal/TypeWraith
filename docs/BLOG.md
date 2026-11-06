# The Document Is the Prompt: Building TypeWraith for Kiroween 2026

Most AI writing tools put a chat box beside the text. TypeWraith puts the instruction inside the document.

You write:

```
The door opened on a hallway that should not have existed.

.ai tighten
The hallway was very long and it seemed to go on for a long time in a way that felt excessive.
```

Put the cursor on the directive, press `Alt+O A`, and the model's rewrite streams in as ghost text. A before/after diff shows exactly what changes. Accept it with `Alt+K G`; one undo restores the original. The document is never mutated until you accept.

That is the whole thesis: the page is the interface, and the prompt is part of the draft.

## Why dot commands?

Dot commands are a resurrection of the in-band formatting instructions from late-1970s word processors. `.pa` is a page break. `.he` and `.fo` are headers and footers. `.lm` and `.rm` are margins. TypeWraith keeps those commands and adds `.ai <instruction>` and `.ghost [n]` for the model.

The constraint is useful. A directive is plain text, so it survives save, export to source, copy/paste, and version control. There is no hidden prompt state and no separate chat history to reconstruct. The prompt is auditable because it is on the page.

## What it does

- Keyboard-first editing: diamond navigation, word motion, block operations, one-step undo.
- Two keyboard modes: historical Classic (`^K`, `^O`) and Compatible (`Alt+K`, `Alt+O`) with no `Ctrl+V` binding.
- `.ai tighten`, `proofread`, `summarize`, `translate`, `tone`.
- `.ghost` continuation that works at end of document.
- Ghost text and a word-level before/after diff, accepted as one undoable edit.
- Source/rendered preview, directive autocomplete, an `Alt+H` help overlay, and a directive outline.
- Focus mode and typewriter scrolling.
- Print/PDF preview that honors `.he`, `.fo`, `.lm`, `.rm`, and `.pa`.
- IndexedDB persistence with recovery drafts and five retained snapshots.
- Markdown, plain text, and exact source export.

It is deployed on Cloudflare Workers with Workers AI (Llama 3.3 70B), a KV-backed rate limit, and a same-origin gateway.

## How Kiro was used

Kiro did more than autocomplete. The project was spec-first:

- `.kiro/specs/typewraith-mvp/` holds requirements, design, and one task file per milestone. A generated `tasks.md` keeps `/spec run` tracking individual subtasks.
- Steering files define the product, stack, file tree, and testing rules.
- Four hooks enforce the work: lint on save, verify after task execution, a pure-module check, and session-start git context.
- Five skills cover invariants, demo rehearsal, dot-command authoring, keymap authoring, and prompt authoring.
- A read-only reviewer agent checks the invariants and runs the verification commands.
- Property-based tests cover the parser, key sequence machine, ghost state machine, accept/undo, and Unicode boundaries.

The pure-module rule was the most valuable constraint. `src/commands/`, `src/ai/`, and `src/mailmerge/` cannot import React or CodeMirror. The command engine returns intents; only `src/editor/command-adapter.ts` applies them. That kept the parser and keymap testable in Node and made the editor adapter small.

## Bugs the tests and the demo found

- The AI target resolver included the directive line itself when the directive sat directly above its paragraph. The ghost diff made it obvious.
- The Unicode property was sampling offsets inside grapheme clusters, where a column can legitimately go down. It now samples boundaries.
- The deployed Worker initially rejected same-origin POSTs because the CORS allowlist only knew `localhost`. Same-origin requests are now allowed explicitly.
- The 8B model was available but returned the instruction word instead of a rewrite. The deployed model is Llama 3.3 70B.
- The autocomplete's 75 ms interaction delay swallowed an immediate Enter. It is zero for this local, synchronous completion.

## What I would do next

- A real editorial pass on the review-type suggestions (proofread annotations rather than replacement text).
- A snapshot browser, so the five retained recovery points are visible.
- MailMerge for personalised letters, kept in Phase 2 so it never blocks the core demo.
- A service worker for a fully offline install.

## Try it

- Live: https://typewraith.techadmin-e9e.workers.dev
- Source: <!-- REPO_URL -->
- Demo video: <!-- VIDEO_URL -->
- Kiro write-up: https://github.com/<!-- REPO_PATH -->/blob/main/docs/KIRO_USAGE.md

Built for Kiroween 2026. `#KiroweenHackathon26`
