---
name: dot-command-author
description: Add or change a TypeWraith dot command or AI directive end to end, including parser, target resolution, handler, prompt, export, tests, and docs. Use when adding .ai directives, .ghost options, or classic dot commands.
---

# Dot Command Author

Follow this order so parser, UI, AI, export, and docs never drift.

## 1. Classify the command

- **classic**: `.pa`, `.he`, `.fo`, `.lm`, `.rm`, `.cp` — affects rendering/export only.
- **ai**: `.ai <instruction>` — produces a replace-type ghost suggestion.
- **ghost**: `.ghost [n]` — produces an insert-type continuation.
- If it is none of these, leave it as `unknown` and preserve it as text.

## 2. Parser first

- Extend the `ParsedDot` union in `src/commands/dot-parser.ts`.
- Update `parseLine` / `parseDocument`, including case sensitivity, trimming, and malformed parameters.
- Add unit cases: valid, missing parameter, extra spaces, CRLF, leading whitespace before `.` (not a command), unknown command.
- Do not import React, CodeMirror, or storage into the parser.

## 3. Target and rendering

- Confirm the target rules still hold: selection → directive-line next paragraph → cursor paragraph → error.
- Recognised lines are dimmed; unknown dot lines are not (`FR-006-AC-8`).
- `.ai`/`.ghost` never auto-execute on open or import (`FR-006-AC-9`).

## 4. Handler and AI path

- Add the command id to `src/commands/keymap.ts` if it needs a trigger key.
- Route the action through `src/commands/registry.ts`; do not put logic in a React component.
- For AI commands: add a builder in `worker/src/prompts.ts`, a proposal type (`replace` or `insert`), and use the existing ghost controller. Never modify the document before acceptance.
- Keep one request in flight; batch callers must queue.

## 5. Export

- Recognised commands are stripped from Markdown/plain-text exports.
- `.pa` becomes `---` in Markdown and `\f` in plain text.
- Source export preserves every dot line exactly.
- Unknown dot lines survive every rendered export.

## 6. Docs and tests

- Update `docs/DOT_COMMANDS.md` and, if behaviour changed, `requirements.md` and `design.md`.
- Unit tests are mandatory. Add an E2E test if the command is user-visible.
- Reference the requirement ID in the test title.

## Stop conditions

- A new command that silently executes on open.
- A command that writes into the document without an accept action.
- A parser change without an unknown-command regression test.
