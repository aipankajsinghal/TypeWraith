# TypeWraith — Project Structure Steering

## Workspace Root Layout

The git repository root MUST be `TypeWraith/` — the directory that contains both `.kiro/` and the application source. The project is not yet committed, so initialize git there rather than inside the placeholder `untitled-project/` directory. If `untitled-project/` still exists, move its contents up to `TypeWraith/` and remove the nested repository before the first commit (see CON-002-AC-1).

The physical checkout folder is still named `Revenant/` on disk. Rename it to `TypeWraith/` when no editor session is inside it; the git root moves with the folder and no file paths inside the repo change.

```
TypeWraith/
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── tech.md
│   │   ├── structure.md          (this file)
│   │   └── testing.md            (fileMatch: tests and configs)
│   ├── agents/
│   │   └── reviewer.md           (read-only invariant reviewer)
│   ├── hooks/
│   │   ├── lint-on-save.json
│   │   ├── verify-after-task.json
│   │   ├── pure-modules-on-save.json
│   │   └── session-start-context.json
│   ├── skills/
│   │   ├── typewraith-invariants/SKILL.md
│   │   ├── demo-rehearsal/SKILL.md
│   │   ├── dot-command-author/SKILL.md
│   │   ├── keymap-author/SKILL.md
│   │   └── ai-prompt-author/SKILL.md
│   └── specs/
│       ├── bugfix-template/
│       │   ├── bugfix.md          (copy per real bug)
│       │   └── README.md
│       └── typewraith-mvp/
│           ├── requirements.md
│           ├── design.md
│           ├── tasks.md              (thin adapter for /spec run)
│           └── tasks/
│               ├── README.md          (index and working rules)
│               ├── 00-scaffold.md
│               ├── 01-editor-core.md
│               ├── 02-storage-screens.md
│               ├── 03-dot-parser-export.md
│               ├── 04-ai-worker-ghost.md
│               ├── 06-polish.md
│               ├── 07-hardening-demo.md
│               ├── p1-backlog.md
│               ├── phase2/
│               │   └── mailmerge.md   (Phase 2; starts after the core is stable)
│               └── _template.md
├── src/
│   ├── components/               # React components
│   │   ├── Editor.tsx
│   │   ├── StatusBar.tsx
│   │   ├── PrefixMenu.tsx
│   │   ├── ExportBar.tsx
│   │   ├── BootScreen.tsx
│   │   ├── OpeningMenu.tsx
│   │   └── MailMerge/                # Phase 2 (deferred)
│   │       ├── ImportCSV.tsx
│   │       ├── TemplateEditor.tsx
│   │       └── Preview.tsx
│   ├── editor/                   # Editor Core (CodeMirror 6)
│   │   ├── cm-setup.ts           # CodeMirror configuration
│   │   ├── command-adapter.ts    # Applies pure CommandIntents; only command CM importer
│   │   ├── state.ts              # Block and document-version state fields
│   │   ├── theme-retro.ts        # Retro terminal theme
│   │   ├── extensions.ts         # Custom CodeMirror extensions
│   │   └── decorations/
│   │       ├── ghost-text.ts     # Renders ghost decorations from AI state
│   │       ├── dot-lines.ts      # Dims recognized dot lines
│   │       └── block-highlight.ts
│   ├── commands/                 # Command Engine
│   │   ├── keymap.ts             # Keyboard bindings (single source of truth)
│   │   ├── state-machine.ts      # Multi-key command sequences
│   │   ├── dot-parser.ts         # Dot command parser
│   │   ├── registry.ts           # Command registry
│   │   ├── handlers/             # Command handler implementations
│   │   │   ├── cursor.ts
│   │   │   ├── block.ts
│   │   │   ├── file.ts
│   │   │   ├── find.ts
│   │   │   ├── reflow.ts
│   │   │   └── ai.ts
│   │   └── modes/
│   │       ├── classic.ts        # Classic keyboard mode
│   │       └── compatible.ts     # Compatible keyboard mode
│   ├── ai/                       # AI Engine (state and transport; no DOM)
│   │   ├── client.ts             # API client
│   │   ├── ghost-text.ts         # Suggestion lifecycle/state machine
│   │   ├── provider.ts           # Provider abstraction
│   │   └── types.ts              # AI-related types
│   ├── storage/                  # Persistence Layer
│   │   ├── db.ts                 # Dexie database setup
│   │   ├── documents.ts          # Document CRUD operations
│   │   ├── preferences.ts        # User preferences
│   │   ├── autosave.ts           # Autosave logic
│   │   └── recovery.ts           # Recovery after interruption
│   ├── mailmerge/                # Phase 2 (deferred, post-MVP)
│   │   ├── csv-parser.ts         # Papa Parse wrapper
│   │   ├── template.ts           # Template processing
│   │   ├── generator.ts          # Letter generation
│   │   └── personalise.ts        # AI personalisation
│   ├── export/                   # Export functionality
│   │   ├── markdown.ts
│   │   ├── plaintext.ts
│   │   ├── source.ts             # Source-preserving export
│   │   ├── download.ts           # Browser download helper
│   │   └── print.ts              # Print to PDF (P1)
│   ├── theme/                    # Theme management
│   │   ├── index.ts
│   │   ├── green-phosphor.ts
│   │   └── amber-phosphor.ts
│   ├── hooks/                    # React hooks
│   │   ├── useEditor.ts
│   │   ├── useKeyboard.ts
│   │   ├── useAI.ts
│   │   └── useStorage.ts
│   ├── utils/                    # Utility functions
│   │   ├── unicode.ts            # Unicode handling
│   │   └── text.ts               # Text utilities
│   ├── types/                    # TypeScript type definitions
│   │   ├── document.ts
│   │   ├── command.ts
│   │   └── ai.ts
│   ├── main.tsx                  # Entry point
│   ├── App.tsx                   # Root component
│   └── vite-env.d.ts
├── public/
│   ├── favicon.ico
│   └── (fonts if needed)
├── worker/                       # Cloudflare Worker (AI Gateway)
│   ├── src/
│   │   ├── index.ts              # Worker entry point
│   │   ├── rate-limit.ts         # Rate limiting logic
│   │   └── providers/            # Provider implementations
│   │       ├── openai.ts
│   │       └── anthropic.ts
│   ├── wrangler.toml             # Cloudflare configuration
│   ├── package.json
│   └── tsconfig.json
├── scripts/                      # Repo automation used by Kiro hooks
│   ├── check-pure-modules.mjs    # Guards src/commands, src/ai, src/mailmerge
│   └── build-kiro-tasks.mjs      # Generates tasks.md from subtask files
├── tests/
│   ├── unit/                     # Vitest unit tests
│   │   ├── commands/
│   │   │   ├── keymap.test.ts
│   │   │   ├── state-machine.test.ts
│   │   │   └── dot-parser.test.ts
│   │   ├── ai/
│   │   │   ├── ghost-text.test.ts
│   │   │   └── lifecycle.test.ts
│   │   ├── mailmerge/            # Phase 2
│   │   │   ├── csv-parser.test.ts
│   │   │   └── template.test.ts
│   │   ├── unicode/
│   │   │   ├── hindi.test.ts
│   │   │   └── combined-chars.test.ts
│   │   └── storage/
│   │       └── documents.test.ts
│   ├── e2e/                      # Playwright E2E tests
│   │   ├── keyboard.spec.ts
│   │   ├── editor.spec.ts
│   │   ├── ghost-text.spec.ts
│   │   ├── mailmerge.spec.ts     # Phase 2
│   │   ├── export.spec.ts
│   │   └── offline.spec.ts
│   └── fixtures/                 # Test fixtures
│       ├── documents/
│       ├── csv/
│       └── unicode/
├── docs/
│   ├── README.md                 # Extended project overview (linked from the root README)
│   ├── KEYS.md                   # Key binding reference
│   ├── DOT_COMMANDS.md           # Dot command reference
│   ├── MAILMERGE.md              # Phase 2 documentation
│   ├── DEVLOG.md                 # Development log
│   └── KIRO_USAGE.md             # Kiro usage documentation
├── .github/
│   └── workflows/
│       ├── ci.yml                # CI pipeline
│       └── deploy.yml            # Deploy to Cloudflare (required for submission)
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── playwright.config.ts
├── vitest.config.ts
├── .gitignore
├── .env.example                  # Environment variables template
├── README.md                     # GitHub landing page (see README requirements below)
└── LICENSE                       # MIT or Apache-2.0
```

**Root README**: the repository root MUST contain `README.md`. It is the GitHub landing page judges see first. It MUST include the one-line pitch, the live app link, a screenshot or GIF, keyboard controls (diamond, ^K/^Q/^O, ghost accept/reject), a quick dot-command guide, an architecture summary, local run and deploy instructions, how Kiro was used (specs, steering, hooks, skills, custom agent, PBT) with a link to `docs/KIRO_USAGE.md`, known limitations, the license, and the historical WordStar reference (documentation only, never in the UI).

**Deployment**: Cloudflare is the chosen platform (see `design.md` §3.9). Add the Cloudflare config (`wrangler.jsonc`/`wrangler.toml` and `deploy.yml`) only; do not add Vercel, Netlify, or GitHub Pages config. Deployment is a submission requirement (CON-004-AC-3), not optional. Serve the SPA with SPA fallback and base path `/`, and keep the AI gateway reachable from the deployed origin.

## Naming Conventions

### TypeScript Files

- **Components**: PascalCase (`.tsx`): `Editor.tsx`, `StatusBar.tsx`
- **Modules**: kebab-case (`.ts`): `dot-parser.ts`, `ghost-text.ts`
- **Utilities**: kebab-case: `unicode.ts`, `text.ts`
- **Test files**: `.test.ts` or `.spec.ts` suffix: `keymap.test.ts`, `keyboard.spec.ts`
- **Fixtures**: Descriptive names: `sample-document.txt`, `test-data.csv`

### TypeScript Code

- **Classes/Interfaces/Types**: PascalCase: `Editor`, `Document`, `GhostState`
- **Functions**: camelCase: `handleKey`, `parseDotCommand`
- **Constants**: SCREAMING_SNAKE_CASE: `DEFAULT_RIGHT_MARGIN`, `HELP_DELAY_MS`
- **React Components**: PascalCase: `<Editor />`, `<StatusBar />`
- **React Hooks**: camelCase with `use` prefix: `useEditor`, `useKeyboard`

### React Components

- One component per file
- Component name matches file name
- Use functional components with hooks
- Props interface defined above component: `interface EditorProps { ... }`

### Documentation

- **README files**: `README.md` (uppercase)
- **Docs**: UPPERCASE or lowercase: `KEYS.md`, `DOT_COMMANDS.md`, `DEVLOG.md`
- **Markdown sections**: Title Case for headers

## Test Organization

### Unit Tests (Vitest)

- Located in `tests/unit/` mirroring `src/` structure
- Example: `src/commands/keymap.ts` → `tests/unit/commands/keymap.test.ts`
- Test functions use `describe`/`it` blocks (not a `test_` prefix)
- Use descriptive test names: `it('moves the cursor up one line on ^E', ...)`

### E2E Tests (Playwright)

- Located in `tests/e2e/`
- Named by feature: `keyboard.spec.ts`, `ghost-text.spec.ts`
- Test user behaviour, not implementation
- Include Unicode tests explicitly

### Test Fixtures

- Located in `tests/fixtures/`
- Subdirectories by type: `documents/`, `csv/`, `unicode/`
- Use realistic test data

## Key Binding Rule

**All keyboard bindings must be defined in ONE place: `src/commands/keymap.ts`**

This file is the single source of truth for:
- Primary WordStar key bindings
- Alternative compatible mode bindings
- Command descriptions and documentation

Example structure:

```typescript
// src/commands/keymap.ts

export interface KeyBinding {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  command: string;
  description: string;
  mode: 'classic' | 'compatible' | 'both';
}

export const KEYMAP: KeyBinding[] = [
  // Diamond cursor (both modes)
  { key: 'e', ctrl: true, command: 'cursorUp', description: 'Move cursor up', mode: 'both' },
  { key: 'x', ctrl: true, command: 'cursorDown', description: 'Move cursor down', mode: 'both' },
  { key: 's', ctrl: true, command: 'cursorLeft', description: 'Move cursor left', mode: 'both' },
  { key: 'd', ctrl: true, command: 'cursorRight', description: 'Move cursor right', mode: 'both' },
  
  // Word motion
  { key: 'a', ctrl: true, command: 'cursorWordLeft', description: 'Move to previous word', mode: 'both' },
  { key: 'f', ctrl: true, command: 'cursorWordRight', description: 'Move to next word', mode: 'both' },
  
  // Page motion (conflicts exist)
  { key: 'r', ctrl: true, command: 'cursorPageUp', description: 'Page up', mode: 'classic' },
  { key: 'r', alt: true, command: 'cursorPageUp', description: 'Page up (compatible)', mode: 'compatible' },
  
  // ... more bindings
];
```

**Test requirement**: A test must verify:
1. No duplicate bindings within the same mode
2. All commands have at least one binding
3. Conflicts are documented and resolved

**Auto-generation**: A script generates `docs/KEYS.md` from this file.

## `.kiro/` Directory

- **Must be committed to Git**: Never add `.kiro/` to `.gitignore`
- **Repository root**: `.kiro/` must live inside the git root (`TypeWraith/`). It is currently one level above the placeholder `untitled-project/` repository; initialize git at `TypeWraith/` (or move `.kiro/` into the app repo) before the first commit
- **Purpose**: Contains steering docs, hooks, and specs for hackathon reviewers
- **Steering docs**: `steering/*.md` (always included in context)
- **Hooks**: `hooks/*.json` (agent automation)
- **Specs**: `specs/*/` (requirements, design, tasks)

## `.gitignore` Recommendations

```
# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
dist/
build/
.vite/

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Worker
worker/.wrangler/
worker/dist/

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Testing
coverage/
playwright-report/
test-results/

# Kiro (DO NOT IGNORE)
# .kiro/  ← COMMENTED OUT, must be committed
```

## Dependency Management

### package.json

- Use exact versions (remove `^` and `~`)
- Example: `"codemirror": "6.0.1"` not `"codemirror": "^6.0.1"`
- Verify that every pinned version actually exists and is compatible before the first install; do not invent version numbers. If a version in the example block is unavailable, use the current stable release and update this document.
- Run `npm update` only when intentionally upgrading
- Keep dependencies minimal and justified

### Key Dependencies

```json
{
  "dependencies": {
    "react": "19.1.0",
    "react-dom": "19.1.0",
    "codemirror": "6.0.1",
    "@codemirror/lang-markdown": "6.3.0",
    "@codemirror/theme-one-dark": "6.1.2",
    "dexie": "4.0.0",
    "dexie-react-hooks": "1.1.7",
    "papaparse": "5.5.0",
    "tailwindcss": "4.3.0"
  },
  "devDependencies": {
    "typescript": "7.0.0",
    "vite": "8.1.0",
    "vitest": "5.0.0",
    "@playwright/test": "1.64.0",
    "eslint": "9.0.0",
    "prettier": "3.4.0"
  }
}
```

**Note**: Tailwind CSS v4 is CSS-first, so `tailwind.config.js` may be omitted. `papaparse` is Phase 2 only; omit it from the MVP install. Verify every pinned version above against the registry at install time (see the package.json rule).

## Code Organization Principles

1. **Component-Logic Separation**: React components in `src/components/`, logic in domain modules

2. **Editor Independence**: CodeMirror setup is isolated; can be replaced if needed

3. **Command Engine Isolation**: Independent of React components; testable in isolation

4. **AI Engine Safety**: Never modifies document directly; only creates suggestions

5. **Testability**: Every module unit-testable; no global state

6. **Type Safety**: Strict TypeScript; no `any` without justification

7. **Documentation**: JSDoc for public functions; inline comments for complex logic

8. **Single Ownership of Ghost Text**: `src/ai/ghost-text.ts` owns suggestion state and lifecycle (no DOM or CodeMirror imports); `src/editor/decorations/ghost-text.ts` is the only module that renders ghost decorations. No other file creates ghost decorations.

9. **Command Purity**: `src/commands/` describes intents and never imports CodeMirror; `src/editor/command-adapter.ts` is the only command-execution adapter that applies those intents to an `EditorView`.

## Environment Variables

```bash
# .env.example

# AI Gateway URL (Cloudflare Worker)
VITE_AI_GATEWAY_URL=https://your-worker.workers.dev

# Optional: Development mode flags
VITE_DEV_MODE=true
```

**Note**: API keys are NEVER in the frontend. They are stored in Cloudflare Worker secrets.

## File Creation Checklist

When creating a new file, ensure:
- [ ] Correct location per this structure
- [ ] Correct naming convention applied
- [ ] TypeScript types defined (no implicit `any`)
- [ ] JSDoc comments for public functions
- [ ] Test file created in corresponding `tests/` location
- [ ] Imports use relative paths for local modules
- [ ] `.kiro/` changes committed (never gitignored)
