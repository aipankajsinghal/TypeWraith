# How TypeWraith Was Built With Kiro

This is the Kiroween 2026 write-up. It records what Kiro actually did: the spec workflow, the steering files, the hooks, the skills, the custom reviewer agent, the MCP configuration, and the property-based tests.

## 1. Spec-driven development

The project was planned before it was coded, using a spec at `.kiro/specs/typewraith-mvp/`:

- `requirements.md` — EARS-format user stories and 180+ acceptance criteria across P0/P1/P2, with stable IDs.
- `design.md` — architecture, module boundaries, AI/SSE contract, storage state machine, deployment decision.
- `tasks/` — one file per milestone, with subtasks traceable to requirement IDs.
- `tasks.md` — generated from the subtask files by `scripts/build-kiro-tasks.mjs`, so Kiro's `/spec run typewraith-mvp` sees one checkbox per subtask rather than only milestone headers.

The workflow was: revise requirements → design the module boundary → write subtasks → implement with tests → check the criteria off. Several review passes caught inconsistencies before code existed (duplicate AC IDs, a conflicting MailMerge gate, a deprecated model, and a command-context type that would have violated the pure-module rule).

Run `/spec run typewraith-mvp` to execute the remaining P0 tasks.

## 2. Steering

`.kiro/steering/` holds four files:

- `product.md` — the why, the tagline, P0/P1/P2, non-goals, and the demo story.
- `tech.md` — stack, three subsystems, keyboard strategy, AI safety, storage, deployment.
- `structure.md` — the canonical file tree, naming, and module ownership.
- `testing.md` — `inclusion: fileMatch` on `**/*.test.ts`, `tests/**`, and test configs, so test standards load only when tests are in scope.

The most useful steering rule was the module boundary: `src/commands/`, `src/ai/ghost-text.ts`, and `src/mailmerge/` never import React or CodeMirror. It forced the command engine to return `CommandIntent` values and kept the editor adapter as the only CodeMirror executor. That is why the parser, keymap, sequence machine, and ghost state are all testable in Node.

## 3. Agent hooks

Four hooks live in `.kiro/hooks/`:

| Hook | Trigger | Action |
|------|---------|--------|
| `lint-on-save.json` | `PostFileSave` on TS/TSX | `npm run lint:fix` |
| `verify-after-task.json` | `PostTaskExec` | `npm run verify` |
| `pure-modules-on-save.json` | `PostFileSave` under `src/commands`, `src/ai`, `src/mailmerge` | `node scripts/check-pure-modules.mjs` |
| `session-start-context.json` | `SessionStart` | injects `git status --short --branch` |

The pure-module hook is the most valuable: it fails immediately if a command handler imports CodeMirror, which is exactly the mistake the design warns about. Hooks were deliberately disabled until `package.json` existed, then enabled by `T-M0-11`.

## 4. Agent Skills

Five workspace skills in `.kiro/skills/`:

- `typewraith-invariants` — the review checklist for AI safety, module boundaries, keymap integrity, storage, and scope.
- `demo-rehearsal` — the pre-flight list and 3-minute script.
- `dot-command-author` — end-to-end steps for adding a dot command or AI directive.
- `keymap-author` — the Classic/Compatible binding rules and browser-conflict table.
- `ai-prompt-author` — prompt budget, safety, SSE stability, and personalisation constraints.

They activate from their descriptions and are also slash commands.

## 5. Custom reviewer agent

`.kiro/agents/reviewer.md` is a read-only agent with `read`, `shell`, and `web`, `fs_write` denied, and shell limited to git, typecheck, lint, tests, and the purity script. It checks the invariants, spec traceability, and demo readiness. It was used conceptually as the review rubric; the same checks are automated in the purity test and E2E suite.

## 6. MCP

`.kiro/settings/mcp.json` configures `@playwright/mcp@0.0.84`. The MCP initialize handshake was verified locally:

```
serverInfo: { name: "Playwright", version: "1.65.0-alpha-..." }
```

The E2E suite also drives Chromium directly with Playwright, so the demo flow is covered even if the MCP client is unavailable in a given Kiro surface.

## 7. Property-based testing

`fast-check` properties run with the unit suite:

- Dot parser: arbitrary text never throws; source export is identity.
- Key sequence machine: arbitrary key streams never throw; Escape always clears a pending prefix.
- Ghost controller: arbitrary event sequences stay in valid phases; a second request is rejected.
- AI acceptance: accept followed by one undo restores the exact document for arbitrary text and ranges.
- Unicode: grapheme count never exceeds code-point count; columns are monotonic.

The accept/undo property found a real edge case: an empty replacement over an empty range is a no-op, so the test had to distinguish "no change" from "undo failed." That is now documented in `docs/DEVLOG.md`.

## 8. Verification

```bash
npm run verify        # typecheck + lint + unit/property tests
npm run test:e2e      # Playwright, Chromium
npm run check:pure    # module-boundary guard
npm run build
```

As of this write-up: 125 unit/property tests and 34 Playwright tests pass.

## 9. What Kiro did not do

Kiro did not set Cloudflare spending caps or harden real provider error mapping (`T-M4-16`, `T-M4-18`). The app is deployed at https://typewraith.techadmin-e9e.workers.dev and a real Workers AI request was verified end to end. The AI gateway is also covered by a mocked SSE contract in E2E and a mock provider in the Worker.
