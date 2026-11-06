# TypeWraith — Technical Steering

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Browser)                        │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                  Editor Core (CodeMirror 6)                │ │
│  │  • Text editing and cursor movement                        │ │
│  │  • Document selections and block operations                │ │
│  │  • Undo/redo (built-in history extension)                  │ │
│  │  • Word wrapping and viewport behaviour                    │ │
│  │  • Retro terminal-style presentation                       │ │
│  │  • Keyboard-first interaction                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                              │                                   │
│  ┌───────────────────────────┴──────────────────────────────┐  │
│  │              Command Engine (TypeScript)                  │  │
│  │  • WordStar keyboard commands                             │  │
│  │  • Multi-key command sequences (^K, ^Q, ^O prefixes)      │  │
│  │  • Dot-command parsing and validation                     │  │
│  │  • Command dispatch and execution                         │  │
│  │  • Extensible command registration                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                   │
│  ┌───────────────────────────┴──────────────────────────────┐  │
│  │                 AI Engine (TypeScript)                    │  │
│  │  • AI text transformations                                │  │
│  │  • Ghost-text generation and streaming                    │  │
│  │  • Suggestion lifecycle management                        │  │
│  │  • (Phase 2) AI-assisted MailMerge                         │  │
│  │  • Request cancellation and error handling                │  │
│  │  • Model-provider abstraction                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                   │
│  ┌───────────────────────────┴──────────────────────────────┐  │
│  │            Storage Layer (IndexedDB + Dexie)              │  │
│  │  • Documents and metadata                                 │  │
│  │  • Autosave and recovery snapshots                        │  │
│  │  • User preferences                                       │  │
│  │  • AI suggestion history                                  │  │
│  │  • (Phase 2) MailMerge templates                           │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS (streaming)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              AI Gateway (Cloudflare Worker)                      │
│  • Secure handling of model API credentials                      │
│  • Provider-neutral integration                                   │
│  • Request validation and CORS restrictions                       │
│  • Persistent rate limiting                                       │
│  • Usage and spending caps                                        │
│  • Timeouts and predictable errors                                │
│  • Document text sent only via explicit user action              │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Language | TypeScript |
| Frontend Framework | React + Vite |
| Editor Engine | CodeMirror 6 |
| Styling | Tailwind CSS |
| Keyboard Command Engine | Custom TypeScript state machine |
| Dot-Command Interpreter | TypeScript parser and command registry |
| Ghost-Text Presentation | CodeMirror 6 decorations |
| Local Persistence | IndexedDB + Dexie |
| CSV Parsing | Papa Parse (Phase 2) |
| AI Integration | Provider-neutral API adapter |
| AI Backend | Cloudflare Worker |
| Testing | Vitest + Playwright |
| Repository and CI/CD | GitHub + GitHub Actions |
| Static Hosting | Cloudflare (Workers static assets or Pages; decided at M0) |

## Key Architectural Principles

### 1. Three Logical Subsystems

**A. Editor Core**
- Built on CodeMirror 6
- Handles all text editing, cursor movement, selections, and block operations
- Uses CodeMirror's built-in undo/redo history
- Manages document loading and saving
- Provides retro terminal-style presentation
- **Must function without network connectivity or AI services**

**B. Command Engine**
- Independent of React components wherever practical
- Handles WordStar keyboard commands and multi-key sequences
- Parses and validates dot commands
- Dispatches commands to appropriate handlers
- Provides extensible command registration

**C. AI Engine**
- Handles all AI text transformations
- Manages ghost-text generation and streaming
- **MUST NEVER directly modify the canonical document without an explicit acceptance action**
- Handles request cancellation, timeouts, and errors
- Provides model-provider abstraction

### 2. Ghost Text as Decorations

Ghost text is NOT inserted into the document. It is displayed as a CodeMirror decoration overlay that:
- Shows AI suggestions without modifying the underlying document
- Can be accepted (creates one undoable transaction)
- Can be dismissed/rejected (document remains unchanged)
- Is tied to a specific document version and text range
- Becomes stale if the document changes during generation

**Lifecycle**: Requested → Streaming → Ready → Accepted / Rejected / Cancelled / Failed

### 3. Document Source vs. Rendered Output

- The **source document** contains dot commands, merge fields, and AI directives
- The **rendered/exported document** has these elements processed or stripped
- Enough source information is preserved to reproduce intended transformations
- Opening an imported document NEVER automatically executes embedded AI instructions

## Project Structure

The canonical, complete tree lives in `structure.md`. The tree below is a summary; where the two differ, `structure.md` wins.

```
TypeWraith/
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── tech.md
│   │   ├── structure.md
│   │   └── testing.md        # fileMatch on tests and test configs
│   ├── agents/
│   │   └── reviewer.md       # read-only invariant reviewer
│   ├── hooks/
│   │   └── *.json            # lint-on-save, verify-after-task, pure-modules, session-start
│   ├── skills/
│   │   ├── typewraith-invariants/SKILL.md
│   │   ├── demo-rehearsal/SKILL.md
│   │   ├── dot-command-author/SKILL.md
│   │   ├── keymap-author/SKILL.md
│   │   └── ai-prompt-author/SKILL.md
│   └── specs/
│       ├── bugfix-template/bugfix.md
│       └── typewraith-mvp/
│           ├── requirements.md
│           ├── design.md
│           ├── tasks.md          # thin adapter for /spec run
│           └── tasks/            # one file per milestone, indexed by README.md
│               ├── README.md
│               ├── 00-scaffold.md
│               ├── 01-editor-core.md
│               ├── 02-storage-screens.md
│               ├── 03-dot-parser-export.md
│               ├── 04-ai-worker-ghost.md
│               ├── 06-polish.md
│               ├── 07-hardening-demo.md
│               ├── p1-backlog.md
│               ├── phase2/
│               │   └── mailmerge.md
│               └── _template.md
├── src/
│   ├── components/           # React components
│   │   ├── Editor.tsx
│   │   ├── StatusBar.tsx
│   │   ├── BootScreen.tsx
│   │   └── OpeningMenu.tsx
│   ├── editor/               # Editor Core
│   │   ├── cm-setup.ts       # CodeMirror configuration
│   │   ├── command-adapter.ts # Applies pure command intents
│   │   ├── theme-retro.ts    # Retro terminal theme
│   │   ├── extensions.ts     # Custom extensions
│   │   └── decorations/      # Ghost text and block rendering
│   ├── commands/             # Command Engine (pure, no CodeMirror)
│   │   ├── keymap.ts         # Keyboard bindings
│   │   ├── state-machine.ts  # Multi-key sequences
│   │   ├── dot-parser.ts     # Dot command parser
│   │   ├── registry.ts       # Command registry
│   │   └── handlers/         # Command handlers
│   ├── ai/                   # AI Engine (state + transport)
│   │   ├── client.ts         # API client
│   │   ├── ghost-text.ts     # Ghost text state machine
│   │   └── provider.ts       # Provider abstraction
│   ├── storage/              # Persistence Layer
│   │   ├── db.ts             # Dexie database
│   │   ├── documents.ts      # Document CRUD
│   │   └── preferences.ts    # User preferences
│   ├── mailmerge/            # Phase 2 (deferred, post-MVP)
│   │   ├── csv-parser.ts     # Papa Parse wrapper
│   │   ├── template.ts       # Template processing
│   │   └── generator.ts      # Letter generation
│   ├── export/               # Export functionality
│   │   ├── markdown.ts
│   │   ├── plaintext.ts
│   │   └── print.ts
│   ├── theme/                # Theme management
│   │   ├── green-phosphor.ts
│   │   └── amber-phosphor.ts
│   ├── main.tsx              # Entry point
│   └── App.tsx               # Root component
├── public/
│   └── (static assets)
├── tests/
│   ├── unit/                 # Vitest unit tests
│   │   ├── commands/
│   │   ├── ai/
│   │   └── mailmerge/        # Phase 2
│   └── e2e/                  # Playwright E2E tests
│       ├── keyboard.spec.ts
│       ├── ghost-text.spec.ts
│       └── mailmerge.spec.ts # Phase 2
├── worker/                   # Cloudflare Worker
│   ├── src/
│   │   └── index.ts          # AI gateway
│   ├── wrangler.toml
│   └── package.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── playwright.config.ts
└── vitest.config.ts
```

## CodeMirror 6 Integration

### Why CodeMirror 6?

- Proven, robust text editing engine
- Built-in undo/redo history with transaction support
- Excellent extension architecture
- Efficient document state management
- Decoration system perfect for ghost text
- Accessibility built-in

### What We DON'T Build

- Custom text buffer implementation
- Custom rendering engine
- Custom undo/redo system
- Custom selection management

### What We DO Build

- WordStar keymap layer
- Multi-key command state machine
- Dot-command parser and execution
- Ghost text decoration system
- Retro terminal styling
- AI integration layer

## Keyboard Handling

### Two Keyboard Modes

**Compatible Mode (default):**
- Alt+key / Alt+prefix fallbacks for commands that browsers or the OS reserve
- Keeps system copy/paste and find intact; select-all inside the editor is repurposed for word-left
- Works in all supported browsers without special APIs

**Classic Mode (P1 enhancement):**
- Historical WordStar shortcuts wherever browser support permits
- Optional fullscreen keyboard capture using the Fullscreen API + Keyboard Lock API (`navigator.keyboard.lock()`)
- Chromium-only for full capture; falls back to Compatible bindings in Firefox and Safari
- Not required for any P0 demo

### Keyboard Conflict Resolution Table

The authoritative table is `requirements.md` FR-008-AC-4. Summary of the corrected decisions:

| WordStar Command | Browser Conflict | Classic Mode | Compatible Mode |
|------------------|------------------|--------------|-----------------|
| ^S / ^D / ^E | Save / Bookmark / Address bar | Works (preventDefault) | Works |
| ^A (word left) | Select all | Works (preventDefault) | Works (select-all is lost in editor) |
| ^F (word right) | Find | Works (preventDefault) | Works |
| ^X (cursor down) | None | Works | Works |
| ^R (page up) | Reload | Blocked (Fullscreen+Lock) | Alt+R |
| ^C (page down) | Copy | Blocked (Fullscreen+Lock) | Alt+C (system copy preserved) |
| ^G (delete char) | Find next | Blocked (Fullscreen+Lock) | Alt+G |
| ^T (delete word) | New tab | Blocked (Fullscreen+Lock) | Alt+T |
| ^Y (delete line) | Redo (Firefox) | Blocked (Fullscreen+Lock) | Alt+Y |
| ^U (undo) | View source | Blocked (Fullscreen+Lock) | Alt+U |
| ^K prefix (blocks/files) | Search bar | Blocked (Fullscreen+Lock) | Alt+K * |
| ^Q prefix | None | Works | Works |
| ^O prefix (AI) | Open file | Blocked (Fullscreen+Lock) | Alt+O * |
| ^B (reflow) | None | Works | Works |
| ^L (repeat find) | Address bar | Blocked (Fullscreen+Lock) | Alt+L |
| ^J H (help delay, P1) | Downloads | Blocked (Fullscreen+Lock) | Alt+J H |
| Insert (overwrite toggle) | None | Insert key | Insert key (no Ctrl/Alt binding; ^V stays paste) |
| ^KG (accept ghost) | None | Works | Alt+K G |
| Backspace | Back | Works (preventDefault) | Works |
| Escape | Exits fullscreen | Reject AI (also exits fullscreen) | Reject AI / cancel |

### Keyboard Lock API Usage

In Classic mode with fullscreen enabled, the system uses:
1. Fullscreen API: `document.documentElement.requestFullscreen()`
2. Keyboard Lock API: `navigator.keyboard.lock(['KeyS', 'KeyD', 'KeyE', 'KeyX', 'KeyR', 'KeyC', 'KeyT', 'KeyU', 'KeyK', 'KeyO'])`

The Keyboard Lock API allows capturing Ctrl+key combinations that browsers normally reserve. It requires fullscreen mode and is supported in Chromium-based browsers. Firefox and Safari have limited support; fallback to Compatible mode is required.

Reference: [MDN Keyboard Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/lock)

### Ghost Text Keyboard Controls

| Action | Classic Key | Compatible Key | Notes |
|--------|-------------|----------------|-------|
| Accept suggestion | ^KG | Alt+K G | Must not conflict with WordStar commands |
| Reject suggestion | Escape | Escape | Standard dismiss action |
| Cancel AI request | Escape | Escape | During streaming |

**Conflict Resolution**:
- ^KY is reserved for delete-block (historical WordStar), NOT for rejecting AI
- Escape is reserved for dismissing/canceling AI suggestions
- ^KG / Alt+K G is the accept key (does not conflict in tested profiles)
- ^K is browser-reserved in Compatible mode, hence the Alt+K G fallback
- ^U is reserved for undo, NOT for canceling AI operations
- ^KH toggles block marker visibility, NOT related to ghost text
- In Classic fullscreen, Escape may also exit fullscreen; no document or save state may be lost

## Dot Command System

### Syntax

```
.<command> [parameters]
```

### Classic Commands (Honoured on Export/Print)

- `.pa` — Page break
- `.he <text>` — Header
- `.fo <text>` — Footer
- `.lm <n>` — Left margin
- `.rm <n>` — Right margin
- `.cp <n>` — Conditional page break

### AI Commands

- `.ai <instruction>` — Apply AI transformation to the resolved target paragraph
  - `.ai tighten`
  - `.ai tone formal`
  - `.ai translate hi`
  - `.ai proofread` — returns a corrected paragraph (replace type in the MVP)
  - `.ai summarize`
  - `.ai personalise` — Phase 2, MailMerge only
  
- `.ghost [n]` — One-shot continuation in the author's voice
  - `.ghost` — Generate the default 120 words
  - `.ghost 200` — Generate approximately 200 words
  - `.ghost on` / `.ghost off` — Persistent mode, P2 only (not MVP)

### Execution Rules

1. Identify the directive kind from the parser before resolving a target.
2. Replace type (`.ai`): marked selection wins; else the next non-empty paragraph after the dot line; else the paragraph containing the cursor.
3. Insert type (`.ghost`): no paragraph lookup. Use the preceding text as context and anchor immediately after the directive line; at EOF the anchor is the document end.
4. Unknown dot commands: preserved as ordinary text (not discarded or executed).
5. Opening imported documents: NEVER auto-execute AI instructions.
6. AI suggestions: previewed before acceptance, never auto-applied.
7. Unresolvable replace target: show an error and make no AI request. A `.ghost` at EOF is always resolvable.

## AI Engine Design

### Request Flow

```
User triggers .ai command
        ↓
Command Engine identifies target text
        ↓
AI Engine creates request with:
  - Document version ID
  - Target text range
  - Instruction
        ↓
AI Gateway (Cloudflare Worker) receives:
  - Request validation
  - Rate limit check
  - Provider selection
        ↓
LLM Provider streams response
        ↓
AI Engine accumulates chunks as decoration
        ↓
User sees ghost text (not in document)
        ↓
User accepts → Transaction applied to document
User rejects → Decoration removed, document unchanged
User edits → Stale suggestion invalidated
Network fails → Error shown, document unchanged
```

### Safety Guarantees

- AI suggestions NEVER modify document until explicit acceptance
- Acceptance creates ONE undoable transaction
- Stale suggestions (document changed during generation) are rejected
- Network failures do not compromise document integrity
- Document text sent to AI only via explicit user action

## Storage Model (IndexedDB + Dexie)

### Schema

```typescript
// Documents table
interface Document {
  id: string;
  title: string;
  content: string;        // Source document with dot commands
  createdAt: Date;
  updatedAt: Date;
  autosaveSnapshot?: string;
  revisionHistory?: Revision[];
}

// Revisions (optional, for undo across sessions)
interface Revision {
  id: string;
  documentId: string;
  content: string;
  timestamp: Date;
}

// User preferences
interface Preferences {
  id: 'singleton';
  theme: 'green' | 'amber';
  keyboardMode: 'classic' | 'compatible';
  helpDelay: number;      // ms before showing prefix menu (fixed 600 in the MVP; adjustable in P1)
}

// MailMerge templates (Phase 2)
interface MailMergeTemplate {
  id: string;
  name: string;
  content: string;
  fields: string[];       // Extracted &field& placeholders
  createdAt: Date;
}

// AI suggestion history (optional)
interface AISuggestionHistory {
  id: string;
  documentId: string;
  timestamp: Date;
  instruction: string;
  originalText: string;
  suggestedText: string;
  accepted: boolean;
}
```

### Autosave and Recovery

- Recovery draft: written to IndexedDB after 5 seconds of editing inactivity; never overwrites the last committed version
- Durable snapshot: recovery point every 2 minutes; survives ^KQ but does NOT advance the explicitly saved version
- Explicit save (^KS/^KD) is the only action that advances the committed version and is what ^KQ restores
- Snapshot retention: keep at least the 5 most recent snapshots per document
- Loading a snapshot restores content as uncommitted; the user must save explicitly
- Recovery on startup: if a draft is newer than the last explicit save, prompt the user to recover or discard
- Request persistent storage via `navigator.storage.persist()` and handle quota errors explicitly
- Multi-tab editing is not coordinated for the MVP (last write wins; documented limitation)
- User-controlled export/backup, because browser storage is NOT guaranteed permanent

## Testing Strategy

### Unit Tests (Vitest)

- WordStar command interpretation
- Multi-key command sequences
- Dot-command parsing
- Command scope resolution
- Document selection and editing behaviours
- AI suggestion state transitions
- MailMerge substitutions (Phase 2)
- **Unicode and multilingual content (including Hindi text, combined characters, and grapheme-aware line/column reporting)**

### E2E Tests (Playwright)

- Keyboard navigation
- Browser shortcut conflicts and fallbacks (Compatible mode)
- Document editing, autosave, and recovery (snapshot browser UI is P1)
- Ghost-text acceptance/rejection/cancellation
- AI request failures
- CSV import and MailMerge preview (Phase 2)
- Document export
- Unicode editing and cursor/column reporting
- Optional: static-host build smoke test (deployment is not a P0 criterion)

### Test Principles

- Acceptance criteria testable and observable
- Test user behaviour, not implementation details
- Explicit Unicode tests for multilingual support

## Deployment Architecture

### Frontend and AI Gateway (Cloudflare) — required

- **Decision: Cloudflare for everything.** Preferred topology: one Worker serving the Vite SPA as Workers static assets (SPA fallback) and the `/v1/ai/stream` route, so the app is same-origin. Alternative: Cloudflare Pages for the SPA plus a separate gateway Worker.
- Confirm Workers static assets vs Pages against Cloudflare's current docs at M0 (`T-M0-14`) and record it in `design.md` §3.9
- **Deployment is a submission requirement**, not optional
- Base path is `/`; the app is served from the Cloudflare origin
- Keep a local production build (`npm run build && npm run preview`) as the recording fallback
- Service worker offline shell is P1 (FR-021), not required for P0

### AI Gateway (Cloudflare Worker)

- Deployed Worker required for submission; the frontend points at its public URL
- Provider-neutral API
- Credentials stored as Worker secrets
- Rate limiting with KV (eventually consistent; accepted for demo-grade)
- CORS allowlist and origin/referer validation
- Request size limits and 30s timeout
- Provider account-level spending caps
- No Durable Objects requirement for the MVP
- Explicitly not abuse-proof: no authentication means direct invocation cannot be fully prevented

### Security

- API credentials NEVER in the frontend bundle
- Document text sent only via explicit user action
- HTTPS only
- No user authentication required
- Demo-grade reliability and abuse resistance; deployment hardening is out of scope, but the app MUST be deployed for submission (CON-004-AC-3)

## Performance Requirements

- Typing latency < 16ms (60fps)
- Large documents (100k+ chars) remain responsive
- AI suggestions stream in real-time
- Initial load < 3s on broadband

## Browser Compatibility

- Google Chrome (latest) — primary demo target, full support including Classic fullscreen
- Microsoft Edge (latest) — primary demo target, same engine as Chrome
- Mozilla Firefox (latest) — Compatible mode only (no Keyboard Lock)
- Apple Safari (latest) — Compatible mode only (no Keyboard Lock)

## Accessibility

- Keyboard-only operation (except initial click-to-focus)
- High contrast phosphor themes
- Screen reader compatible (CodeMirror built-in)
- No mouse required

## Development Workflow

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests
npm run test:unit

# Run E2E tests
npm run test:e2e

# Build for production
npm run build

# Preview the production build (demo target)
npm run preview

# Deploy the frontend and Worker (required for submission)
npm run deploy

# Run Cloudflare Worker locally
npm run worker:dev
```

## Quality Standards

- TypeScript strict mode
- ESLint with recommended rules
- Prettier formatting
- No `any` types without justification
- All public functions documented with JSDoc
- Test coverage for critical paths

## Key Technical Decisions

1. **TypeScript-first**: Leverage type safety for complex state machines
2. **CodeMirror 6**: Don't reinvent text editing
3. **Decorations for ghost text**: Keep document pristine until acceptance
4. **IndexedDB via Dexie**: More capacity than localStorage, async API
5. **Cloudflare Worker**: Edge deployment, secrets management, rate limiting
6. **Cloudflare hosting**: SPA and AI gateway both on Cloudflare (Workers static assets preferred, same origin); required for submission
7. **Vitest + Playwright**: Fast unit tests, reliable E2E
8. **Tailwind CSS**: Rapid retro styling development

## Known Limitations (MVP)

- Multi-tab editing of the same document is not coordinated; last write wins
- IndexedDB may be evicted; persistent-storage request is best-effort and users are warned to export
- The AI worker has no authentication; rate limiting is best-effort and demo-grade
- Classic fullscreen capture requires the Keyboard Lock API (Chromium only)
- Escape rejects AI suggestions and may also exit fullscreen
- Overwrite mode uses the Insert key only; Ctrl+V remains system paste
- Print pagination and `.cp`/`.he`/`.fo` semantics are basic (P1)
- Annotation-style proofreading and persistent `.ghost on` are P1/P2
