# How TypeWraith Was Built With Kiro

This is the Kiroween 2026 write-up. Everything below points at a file in this repository, so each claim can be checked.

| Kiro feature | What it did here | Evidence |
|---|---|---|
| Spec: requirements-first feature spec | Planned the product before code: EARS requirements, design, 117 traceable subtasks | `.kiro/specs/typewraith-mvp/` |
| Spec: bugfix spec | Turned an independent audit into 20 numbered defects with current, expected and unchanged behavior | `.kiro/specs/comprehensive-application-audit-fixes/` |
| Steering | Product, stack, file tree and test rules, one of them loaded only for test files | `.kiro/steering/` |
| Hooks (6) | Lint, boundary check, docs regeneration, secret guard, verify-after-task, session context | `.kiro/hooks/` |
| Skills (5) | Repeatable procedures for the project's riskiest edits | `.kiro/skills/` |
| Custom agent | Read-only reviewer with scoped shell access | `.kiro/agents/reviewer.md` |
| MCP | Playwright server | `.kiro/settings/mcp.json` |
| Property-based testing | `fast-check` properties on the pure modules | 6 files under `tests/unit/` |

The `.config.kiro` file inside the bugfix spec is written by the Kiro IDE spec workflow. Hook files were reviewed against the current [hook schema](https://kiro.dev/docs/ide/whats-new-v1/hooks/) and the agent file against the [custom agent reference](https://kiro.dev/docs/custom-agents/configuration-reference/).

## 1. Spec-driven development

### Feature spec: `typewraith-mvp`

- `requirements.md`: EARS-format user stories with 180+ acceptance criteria and stable IDs (`NFR-007-AC-6`, `CON-002-AC-4`). The IDs are what make later steps traceable.
- `design.md`: architecture, module boundaries, the AI/SSE contract, the storage state machine and the deployment decision.
- `tasks/`: one file per milestone (M0 to M7, plus a Phase 2 MailMerge file and a P1 backlog). Each subtask cites the requirement it satisfies.
- `tasks.md`: generated from those files by `scripts/build-kiro-tasks.mjs` (`npm run tasks:build`). The generated list gives Kiro one checkbox per subtask. The checklist records the original build milestones. The release verification below covers the current submission build.

The workflow was: revise requirements, design the module boundary, write subtasks, implement with tests, check the criteria off.

Reviewing the spec before writing code caught problems that would have been expensive later:

- duplicate acceptance-criteria IDs and a broken FR numbering scheme;
- a deprecated model (`@cf/meta/llama-3.1-8b-instruct`) in the AI plan;
- a command-context type that would have forced `src/commands/` to import CodeMirror;
- two different meanings of "saved": the spec now says a committed version exists only after `^KS`/`^KD`, and snapshots are recovery points that never advance it.

Compared with prompting directly, the spec gave every later change an ID to point at. Each subtask cites its requirement, the reviewer agent is configured to check traceability, and the generated task list shows what is still open.

### Bugfix spec: `comprehensive-application-audit-fixes`

After the P0 features worked, I ran a read-only audit of the whole app and recorded the result as a Kiro bugfix spec instead of a loose list. `bugfix.md` has Current Behavior (defect), Expected Behavior (correct) and Unchanged Behavior (regression prevention) sections, and findings A-001 to A-020 are numbered across all three. Examples:

- A-001: `.ghost` in a document over 8,000 characters sent the whole text and the gateway rejected it. Expected: send only the trailing context window.
- A-003: the `.ai` target included the directive line itself, so accepting a suggestion replaced the directive.
- A-004: an empty AI result could be accepted and deleted the target text.
- A-005: a stalled stream left the ghost state machine in Streaming forever.
- A-015: Alt-based Compatible-mode shortcuts failed on macOS and AltGr layouts because they read `event.key`.

The "unchanged behavior" section records what a fix must not alter, such as unknown dot lines being preserved. The spec states its own progress: pass 1 of 5 is complete, and it separates confirmed defects from "potential" and "improvement" items that were not fully verified.

## 2. Steering

`.kiro/steering/` holds four files:

- `product.md`: the purpose, the tagline, P0/P1/P2 scope, non-goals and the demo story.
- `tech.md`: stack, the three subsystems, keyboard strategy, AI safety, storage and deployment.
- `structure.md`: the canonical file tree, naming and module ownership.
- `testing.md`: `inclusion: fileMatch` on `**/*.test.ts`, `tests/**` and test configs, so test standards load only when tests are in scope and do not cost context elsewhere.

The most useful rule was the module boundary. `src/commands/`, `src/ai/ghost-text.ts` and `src/mailmerge/` never import React or CodeMirror. That made the command engine return `CommandIntent` values and left the editor adapter as the only code that executes them. The parser, key sequence machine and ghost state machine all run in Node, so the property tests below are cheap to write.

## 3. Agent hooks

Six hooks live in `.kiro/hooks/`, all in the v1 schema (`"version": "v1"`, PascalCase triggers).

| Hook file | Trigger | Matcher | Action |
|---|---|---|---|
| `lint-on-save.json` | `PostFileSave` | `.ts`/`.tsx` | ESLint `--fix` and Prettier on the saved file only (`{{filePath}}`) |
| `pure-modules-on-save.json` | `PostFileSave` | `src/commands`, `src/ai`, `src/mailmerge` | `node scripts/check-pure-modules.mjs` |
| `keys-doc-on-keymap-save.json` | `PostFileSave` | `src/commands/keymap.ts` | `npm run docs:keys` regenerates `docs/KEYS.md` |
| `guard-secrets.json` | `PreToolUse` | `write` tools | `node scripts/guard-secrets.mjs` exits 2 to block writes to `.env` and `.dev.vars` |
| `verify-after-task.json` | `PostTaskExec` | none | `npm run verify` |
| `session-start-context.json` | `SessionStart` | none | `git status --short --branch` |

What each one does for the project:

- **Pure-module hook.** It fails right after the agent saves a command handler that imports CodeMirror, which is the exact mistake the design warns about. The agent sees the failure while the edit is still in context.
- **Keys-doc hook.** `keymap.ts` is the only binding source. The boot legend and help overlay read it at runtime, and `docs/KEYS.md` is generated from it. The hook keeps the written reference from drifting.
- **Secret guard.** The provider credentials live only in the Worker. The guard script reads the tool-call JSON from stdin, collects every path argument and returns exit code 2 for `.env`, `.env.*` and `.dev.vars`, while allowing `.env.example`. It fails open on unparseable input.
- **Lint hook.** It used to run the repo-wide `lint:fix` script on every save, which lints and formats the whole repository after each save. It now touches only the saved file.
- **Verify hook.** A spec task counts as done only when typecheck, lint and the unit and property tests all pass.

I reviewed all six hooks by checking each trigger name against the v1 trigger table, testing each matcher regex against POSIX and Windows paths, running each command by hand, and feeding the guard script six sample tool calls (`.env`, `.env.local` with a Windows path, `.dev.vars`, `.env.example`, a source file and invalid JSON). The results were block, block, block, allow, allow and allow.

## 4. Agent skills

Five workspace skills in `.kiro/skills/`, each with a `description` that lets Kiro activate it when relevant:

- `typewraith-invariants`: the review checklist for AI safety, module boundaries, keymap integrity, storage and scope.
- `demo-rehearsal`: the pre-flight list and the 3-minute script.
- `dot-command-author`: end-to-end steps for adding a dot command or AI directive.
- `keymap-author`: Classic and Compatible binding rules and the browser-conflict table.
- `ai-prompt-author`: prompt budget, safety, SSE stability and personalization limits.

## 5. Custom reviewer agent

`.kiro/agents/reviewer.md` uses the Markdown agent format (front matter for configuration, body for the system prompt):

- `tools: ["read", "shell", "web"]`, with `permissions.rules` that deny `fs_write` and allow only `git status/diff/log`, typecheck, lint, tests and the purity script;
- `resources` that load the steering files, the feature spec's requirements and design, and every skill, so it reviews against the same context the builder used;
- a body that lists eight checks (AI safety, module boundaries, keymap integrity, dot semantics, storage safety, traceability, scope and demo readiness).

The same checks are also enforced mechanically, by the pure-module hook, the property tests and the E2E suite, so the agent is a second line of review and not the only one. I have not recorded a run of this agent in the repository, so I do not claim results from it.

## 6. MCP

`.kiro/settings/mcp.json` configures `@playwright/mcp@0.0.84`. The initialize handshake was verified locally and returned `serverInfo.name: "Playwright"`. The E2E suite drives Chromium directly with `@playwright/test`, so the demo flow is covered whether or not an MCP client is attached. Task `T-M7-23` (drive the demo through the MCP server and record what it caught) is still open, so this document does not claim findings from it.

## 7. Property-based testing

Six test files use `fast-check`:

- Dot parser: arbitrary text never throws, and source export is the identity.
- Key sequence machine: arbitrary key streams never throw, and Escape always clears a pending prefix.
- Ghost controller: arbitrary event sequences stay in valid phases, and a second request is rejected while one is in flight.
- AI acceptance: accept followed by one undo restores the exact document for arbitrary text and ranges.
- Unicode: grapheme count never exceeds code-point count, and columns are monotonic.
- A smoke property that proves the `fast-check` harness runs in the suite.

Two real findings came out of these:

- The accept-then-undo property exposed that an empty replacement over an empty range is a no-op, so the test had to separate "no change" from "undo failed".
- The Unicode property first sampled offsets inside grapheme clusters, where a column can legitimately go down. It now samples cluster boundaries. Hindi and combining characters are part of the product, so this mattered.

Under 35 parallel workers the property tests also exceeded Vitest's 5 second default, which made `npm run verify` (and so the verify hook) fail intermittently. `vitest.config.ts` now sets `testTimeout: 20_000`.

## 8. Kiro surfaces

The specs were created in the Kiro IDE spec workflow (it writes the `.config.kiro` file in the bugfix spec). The hook, agent and MCP files use the shared v1 formats that the documentation says load in both the IDE and the CLI. I did not compare the surfaces side by side, so I make no claim about differences between them.

## 9. Verification

```bash
npm run typecheck
npm run lint
npm run test:unit -- --pool=threads --maxWorkers=2
npx playwright install chromium
npm run test:e2e      # Playwright, Chromium
npm run check:pure    # module-boundary guard
npm run build
```

The submission build passed 206 unit and property tests across 35 files and 52 Chromium tests. A separate fresh-profile check on the live demo ran a real rewrite, accepted and saved it, and reopened the exact accepted text after reload.

## 10. Release verification and publishing

- The deployed gateway uses a request allowance enforced by a SQLite-backed Durable Object. Staging and live checks exercised stream completion and the editor flow. The allowance caps requests from this Worker. Cloudflare account billing is managed separately.
- The 8B model named in the first design returned the instruction word instead of a rewrite. The deployed model is `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, and `/v1/health` reports it.
- Recording the demo, publishing the blog post and posting on social media are manual steps.
