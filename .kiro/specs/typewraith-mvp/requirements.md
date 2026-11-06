# TypeWraith MVP — Requirements Specification

**Version**: 2.2  
**Last Updated**: November 5, 2026  
**Status**: Revised for approval  
**Architecture**: TypeScript-first, browser-native (CodeMirror 6 + React + Vite)  
**Delivery Context**: Kiroween hackathon MVP. The goal is a functional MVP with a polished retro UI and working features, deployed to a public URL for judging. Production hardening (abuse-proof rate limiting, multi-tenant storage guarantees, offline installability) is explicitly out of scope and listed under `Known Limitations` / P1. Deployment itself is required for submission (CON-004-AC-3).

---

## Overview

This document specifies the requirements for the TypeWraith MVP (Minimum Viable Product). Each requirement is expressed as a user story with acceptance criteria in EARS format (Easy Approach to Requirements Syntax). Requirements are organized by priority level (P0 Essential, P1 Important, P2 Post-hackathon) and include functional, non-functional, and constraint requirements.

### Priority Rules for This MVP

- **P0** = must work in the 3-minute demo and be testable. If it cannot be demonstrated, it is not P0.
- **P1** = valuable polish or a deferred safety/perf improvement. Build only after all P0 criteria pass.
- **P2** = post-hackathon; do not design for it now.

### Requirement ID Convention

- Functional requirement: `FR-NNN`
- Acceptance criterion: `FR-NNN-AC-N` (unique across the whole document)
- Non-functional requirement: `NFR-NNN`
- Constraint: `CON-NNN`

Acceptance criteria IDs MUST NOT be reused, and a criterion's number MUST match its parent requirement. Tests reference these IDs directly.

IDs are **stable identifiers, not priority order**. MailMerge keeps FR-013/FR-014 even though it now lives in P2. Priority is defined only by the section a requirement appears in.

---

## P0 — Essential Requirements

### FR-001: Editing Diamond (Cursor Navigation)

**User Story**: As a writer, I want to navigate my document using WordStar's diamond cursor keys so that I can move through text efficiently without leaving the home row.

#### Acceptance Criteria

**FR-001-AC-1: Diamond Up**  
WHEN the user presses Ctrl+E  
THE SYSTEM SHALL move the cursor up one line  
AND maintain the cursor's horizontal position if possible.

**FR-001-AC-2: Diamond Down**  
WHEN the user presses Ctrl+X  
THE SYSTEM SHALL move the cursor down one line  
AND maintain the cursor's horizontal position if possible.

**FR-001-AC-3: Diamond Left**  
WHEN the user presses Ctrl+S  
THE SYSTEM SHALL move the cursor left one character  
AND wrap to the end of the previous line if at the start of a line.

**FR-001-AC-4: Diamond Right**  
WHEN the user presses Ctrl+D  
THE SYSTEM SHALL move the cursor right one character  
AND wrap to the start of the next line if at the end of a line.

**FR-001-AC-5: Word Left**  
WHEN the user presses Ctrl+A  
THE SYSTEM SHALL move the cursor to the start of the previous word  
OR to the start of the previous line if no word exists before the cursor.

**FR-001-AC-6: Word Right**  
WHEN the user presses Ctrl+F  
THE SYSTEM SHALL move the cursor to the start of the next word  
OR to the end of the line if no word exists after the cursor.

**FR-001-AC-7: Page Up**  
WHEN the user presses Ctrl+R (Classic mode) or Alt+R (Compatible mode)  
THE SYSTEM SHALL move the cursor up by the number of visible lines on screen minus one context line  
AND scroll the view to keep the cursor visible.

**FR-001-AC-8: Page Down**  
WHEN the user presses Ctrl+C (Classic mode) or Alt+C (Compatible mode)  
THE SYSTEM SHALL move the cursor down by the number of visible lines on screen minus one context line  
AND scroll the view to keep the cursor visible.

**FR-001-AC-9: Arrow Key Alternates**  
WHEN the user presses an arrow key (Up, Down, Left, Right)  
THE SYSTEM SHALL behave identically to the corresponding diamond key (Ctrl+E, Ctrl+X, Ctrl+S, Ctrl+D)  
AND the arrow keys SHALL NOT require the Ctrl modifier.

---

### FR-002: Extended Cursor Motion (^Q Prefix)

**User Story**: As a writer, I want to jump to line extremes and document boundaries using the ^Q prefix so that I can navigate quickly through long documents.

#### Acceptance Criteria

**FR-002-AC-1: Start of Line**  
WHEN the user presses Ctrl+Q followed by Ctrl+S  
THE SYSTEM SHALL move the cursor to the start of the current line.

**FR-002-AC-2: End of Line**  
WHEN the user presses Ctrl+Q followed by Ctrl+D  
THE SYSTEM SHALL move the cursor to the end of the current line.

**FR-002-AC-3: Start of Document**  
WHEN the user presses Ctrl+Q followed by Ctrl+R (Classic) or Alt+Q R (Compatible)  
THE SYSTEM SHALL move the cursor to the first character of the document  
AND scroll the view to the top.

**FR-002-AC-4: End of Document**  
WHEN the user presses Ctrl+Q followed by Ctrl+C  
THE SYSTEM SHALL move the cursor to the last character of the document  
AND scroll the view to show the end.

**FR-002-AC-5: ^Q Prefix Menu Display**  
WHEN the user presses Ctrl+Q and pauses for approximately 600ms without pressing a second key  
THE SYSTEM SHALL display the ^Q command menu showing available options  
AND the menu SHALL disappear when the user completes the key sequence or presses Escape.

---

### FR-003: Deletion Operations

**User Story**: As a writer, I want to delete characters, words, and lines efficiently so that I can revise my text quickly.

#### Acceptance Criteria

**FR-003-AC-1: Delete Character**  
WHEN the user presses Ctrl+G (Classic) or Alt+G (Compatible)  
THE SYSTEM SHALL delete the character at the cursor position  
AND move the cursor to the next character (or stay in place if at end of line).

**FR-003-AC-2: Delete Word Right**  
WHEN the user presses Ctrl+T (Classic mode) or Alt+T (Compatible mode)  
THE SYSTEM SHALL delete from the cursor position to the start of the next word  
OR delete to the end of the line if no word follows.

**FR-003-AC-3: Delete Line**  
WHEN the user presses Ctrl+Y (Classic) or Alt+Y (Compatible)  
THE SYSTEM SHALL delete the entire current line  
AND move the cursor to the start of the next line (or previous line if at end of document).

**FR-003-AC-4: Backspace**  
WHEN the user presses Backspace  
THE SYSTEM SHALL delete the character immediately before the cursor  
AND move the cursor left one position.

---

### FR-004: Block Operations

**User Story**: As a writer, I want to mark, copy, move, and delete blocks of text so that I can reorganize my document efficiently.

#### Acceptance Criteria

**FR-004-AC-1: Mark Block Begin**  
WHEN the user presses Ctrl+K followed by B (Classic) or Alt+K B (Compatible)  
THE SYSTEM SHALL set a block begin marker at the current cursor position  
AND display the marker as an inverse or highlighted indicator.

**FR-004-AC-2: Mark Block End**  
WHEN the user presses Ctrl+K followed by K (Classic) or Alt+K K (Compatible)  
THE SYSTEM SHALL set a block end marker at the current cursor position  
AND highlight all text between begin and end markers.

**FR-004-AC-3: Copy Block**  
WHEN the user presses Ctrl+K followed by C (Classic) or Alt+K C (Compatible) with a marked block  
THE SYSTEM SHALL copy the block contents to the current cursor position  
AND retain the original block text and markers.

**FR-004-AC-4: Move Block**  
WHEN the user presses Ctrl+K followed by V (Classic) or Alt+K V (Compatible) with a marked block  
THE SYSTEM SHALL move the block contents to the current cursor position  
AND delete the block from its original location  
AND remove the block markers.

**FR-004-AC-5: Delete Block**  
WHEN the user presses Ctrl+K followed by Y (Classic) or Alt+K Y (Compatible) with a marked block  
THE SYSTEM SHALL delete the block contents  
AND remove the block markers.

**FR-004-AC-6: Hide/Unhide Block Markers**  
WHEN the user presses Ctrl+K followed by H (Classic) or Alt+K H (Compatible)  
THE SYSTEM SHALL toggle the visibility of block markers  
AND when hiding, markers SHALL be invisible but the block SHALL remain marked  
AND when unhiding, markers SHALL become visible again.

**FR-004-AC-7: Block Highlighting**  
WHEN a block is marked  
THE SYSTEM SHALL display the block text with inverse or highlighted attributes  
to distinguish it from normal text.

---

### FR-005: File Operations with IndexedDB Persistence

**User Story**: As a writer, I want to save, load, and manage documents so that my work is persisted across sessions with reliable autosave and recovery.

#### Acceptance Criteria

**FR-005-AC-1: Save and Continue**  
WHEN the user presses Ctrl+K followed by S (Classic) or Alt+K S (Compatible)  
THE SYSTEM SHALL save the current document to IndexedDB  
AND display a confirmation message  
AND remain in editing mode.

**FR-005-AC-2: Save and Done**  
WHEN the user presses Ctrl+K followed by D (Classic) or Alt+K D (Compatible)  
THE SYSTEM SHALL save the current document to IndexedDB  
AND return to the opening menu.

**FR-005-AC-3: Quit Without Saving**  
WHEN the user presses Ctrl+K followed by Q (Classic) or Alt+K Q (Compatible)  
AND the document has unsaved changes  
THE SYSTEM SHALL prompt the user to confirm  
AND if confirmed, discard changes and return to the opening menu.

**FR-005-AC-4: Opening Menu Display**  
WHEN the application starts  
OR WHEN the user returns to the opening menu after editing  
THE SYSTEM SHALL display a list of documents stored in IndexedDB  
AND provide options for new document, open document, and import file.

**FR-005-AC-5: Create New Document**  
WHEN the user selects "New Document" from the opening menu  
THE SYSTEM SHALL create an empty document  
AND enter editing mode with the new document.

**FR-005-AC-6: Open Existing Document**  
WHEN the user selects a document from the list in the opening menu  
THE SYSTEM SHALL load that document from IndexedDB  
AND enter editing mode with the loaded document.

**FR-005-AC-7: Import File**  
WHEN the user selects "Import File" from the opening menu  
THE SYSTEM SHALL prompt the user to select a `.txt` or `.md` file  
AND load the file contents into a new document  
AND enter editing mode.

**FR-005-AC-8: Debounced Recovery Saves**  
WHEN the user is editing a document  
THE SYSTEM SHALL save a recovery draft to IndexedDB after 5 seconds of inactivity  
AND the recovery draft is separate from the committed document version  
AND recovery drafts SHALL NOT overwrite the last committed version.

**FR-005-AC-9: Periodic Durable Snapshots**  
WHEN the user is editing a document  
THE SYSTEM SHALL create a durable recovery snapshot every 2 minutes  
AND the snapshot SHALL survive ^KQ  
AND the snapshot SHALL NOT advance or replace the last explicitly saved version  
AND the system SHALL retain at least the 5 most recent snapshots per document.

**FR-005-AC-10: Quit Without Saving Semantics**  
WHEN the user presses ^KQ (quit without saving)  
AND the document has uncommitted changes since the last explicit save (^KS or ^KD)  
THE SYSTEM SHALL prompt: "Discard uncommitted changes since <committedAt>? Latest recovery point: <snapshotAt>"  
AND if confirmed, the document SHALL revert to the last explicit save  
AND the recovery draft SHALL be discarded  
AND the opening menu SHALL be displayed.

**FR-005-AC-11: Recovery After Interruption**  
WHEN the user reopens the application after an unexpected closure  
THE SYSTEM SHALL detect any recovery draft newer than the last explicit save  
AND prompt: "Recover unsaved changes from <timestamp>?"  
AND if accepted, load the recovery draft as uncommitted content  
AND if rejected, discard the recovery draft and load the last explicit save.

**FR-005-AC-12: Explicit Document Export**  
WHEN the user wants to preserve the document outside browser storage  
THE SYSTEM SHALL provide explicit export to .txt or .md files  
AND warn that browser storage is NOT guaranteed permanent  
AND recommend periodic export for important documents.

**FR-005-AC-13: Document Deletion**  
WHEN the user deletes a document from the opening menu  
THE SYSTEM SHALL remove the document and its associated data from IndexedDB  
AND confirm the deletion.

**FR-005-AC-14: Snapshot Reversion (P1 — see FR-027)**  
Deferred to P1. The MVP still creates and retains recovery snapshots (FR-005-AC-9) but does not ship a snapshot-browser UI. When implemented, WHEN the user selects "Snapshots" for a document in the opening menu THE SYSTEM SHALL list the retained snapshots with timestamps AND allow the user to load a selected snapshot as uncommitted content AND require confirmation before replacing the current content AND require an explicit ^KS or ^KD to commit the restored snapshot.

**FR-005-AC-15: Persistent Storage Request**  
WHEN the application starts for the first time  
THE SYSTEM SHALL request persistent storage via `navigator.storage.persist()` where supported  
AND display a warning if persistent storage is denied  
AND detect storage quota errors on write and surface a clear message rather than silently losing data.

---

### FR-006: Dot Commands (Classic and AI)

**User Story**: As a writer, I want to use dot commands within my document so that I can control formatting and invoke AI transformations using an in-band instruction syntax.

#### Acceptance Criteria

**FR-006-AC-1: Dot Command Recognition**  
WHEN a line begins with a period (`.`) followed by letters and optional parameters  
THE SYSTEM SHALL recognize it as a dot command  
AND display it dimmed in the margin to distinguish it from content.

**FR-006-AC-2: Classic Dot Commands**  
THE SYSTEM SHALL support the following classic dot commands:
- `.pa` — Page break
- `.he <text>` — Header
- `.fo <text>` — Footer
- `.lm <n>` — Left margin
- `.rm <n>` — Right margin
- `.cp <n>` — Conditional page break

**FR-006-AC-3: AI Directive Syntax**  
WHEN the user types a line beginning with `.ai` followed by an instruction  
THE SYSTEM SHALL recognize it as an AI directive  
AND display it dimmed in the margin  
AND associate it with the paragraph directly below it (default target).

**FR-006-AC-4: AI Directive Execution**  
WHEN the user presses Ctrl+O followed by A (Classic) or Alt+O A (Compatible) with the cursor on or immediately below an `.ai` directive line  
THE SYSTEM SHALL send the directive and target paragraph text to the AI Gateway  
AND stream the AI response as ghost text decoration (NOT inserted into the document).

**FR-006-AC-5: AI Proposal Types**  
THE SYSTEM SHALL support two proposal types in the MVP:

| Type | Behaviour | Directives |
|------|-----------|------------|
| **replace** | Replace an identified source range with generated text | `.ai tighten`, `.ai tone formal`, `.ai translate <lang>`, `.ai summarize`, `.ai proofread` |
| **insert** | Add content at a specific location without removing existing text | `.ghost [n]` (one-shot continuation) |

The `review` proposal type (annotation-style proofreading with selective application) is P1 — see FR-017. The MailMerge-specific `.ai personalise` directive is deferred to Phase 2 with FR-013/FR-014.

**FR-006-AC-6: AI Directives Supported**  
THE SYSTEM SHALL support the following AI directives:
- `.ai tighten` — Reduce wordiness (replace)
- `.ai tone formal` — Adjust tone (replace)
- `.ai translate <lang>` — Translate text (replace)
- `.ai proofread` — Return a corrected version of the paragraph (replace; the user reviews the ghost text before accepting)
- `.ai summarize` — Create summary (replace)

**FR-006-AC-7: Ghost Continuation Directive**  
WHEN the user types a line beginning with `.ghost` followed by an optional word count `<n>`  
THE SYSTEM SHALL recognize it as a one-shot continuation directive (insert type)  
AND use the preceding approximately 1,500 words as context  
AND generate approximately `<n>` words (default 120) in the author's voice  
AND insert the generated text after the `.ghost` line when accepted.

Persistent ghost mode (`.ghost on` / `.ghost off`) is deferred to P2 (FR-025).

**FR-006-AC-8: Unknown Dot Commands**  
WHEN a line begins with a period followed by an unrecognized command  
THE SYSTEM SHALL preserve the line as ordinary document text  
AND NOT discard or execute it  
AND display it with standard formatting (not dimmed).

**FR-006-AC-9: Explicit Execution Trigger**  
WHEN a document contains `.ai` or `.ghost` directives  
THE SYSTEM SHALL NOT automatically execute any AI instructions on open or import  
AND the user MUST explicitly trigger execution via ^OA (Ctrl+O, A; Alt+O A in Compatible mode)  
AND the cursor MUST be on the directive line or in its target paragraph.

**FR-006-AC-10: Target Resolution**  
WHEN the user triggers an AI directive  
THE SYSTEM SHALL first identify the directive kind from the parser (separately from its target), then resolve:
1. **replace (`.ai`)**: if a block/selection is marked, use the selection; else if the cursor is on the directive line, use the next non-empty paragraph; else if the cursor is inside a paragraph, use that paragraph; else display an error and make no request.
2. **insert (`.ghost`)**: do not look for a following paragraph. Use the preceding text as context and set the insertion anchor immediately after the directive line.
3. A `.ghost` directive at the end of the document SHALL resolve successfully with an anchor at the document end; it SHALL NOT return "no target".
4. Target resolution MUST be a separate step from directive identification so an insert-type directive is never routed through paragraph lookup.

**FR-006-AC-11: Directives Do Not Render in Output**  
WHEN exporting or previewing rendered output  
THE SYSTEM SHALL treat `.ai` and `.ghost` lines as instructions, not content, and omit them from rendered exports while preserving them in source exports (see FR-010).

---

### FR-007: Ghost Text (AI Suggestions)

**User Story**: As a writer, I want to see AI-generated text suggestions without having them automatically inserted into my document so that I maintain full control over my content.

#### Acceptance Criteria

**FR-007-AC-1: Ghost Text as Decoration**  
WHEN an AI suggestion is generated  
THE SYSTEM SHALL display it using CodeMirror decorations  
AND the suggestion SHALL NOT be inserted into the underlying document  
AND the suggestion SHALL appear dimmed and highlighted to distinguish it from document content.

**FR-007-AC-2: Ghost Text Lifecycle**  
THE SYSTEM SHALL manage ghost text through the following lifecycle:
1. **Requested** — AI request initiated, waiting for response
2. **Streaming** — Response chunks arriving, decoration updating in real-time
3. **Ready** — Complete suggestion displayed, awaiting user decision
4. **Accepted** — Suggestion inserted into document as single undoable transaction
5. **Rejected** — Decoration removed, document unchanged
6. **Cancelled** — Request aborted during streaming, partial text discarded
7. **Failed** — Network or AI error, error message displayed, document unchanged

**FR-007-AC-3: Accept Ghost Text (Replace Type)**  
WHEN ghost text of replace type is in Ready state  
AND the user presses the accept key (^KG in Classic; Alt+K G in Compatible)  
THE SYSTEM SHALL delete the original target range  
AND insert the suggestion in its place  
AND the entire operation SHALL be a single undoable transaction  
AND the suggestion decoration SHALL be removed  
AND the cursor SHALL be positioned at the end of the inserted text  
AND the source range, original text and document version SHALL be retained for undo.

**FR-007-AC-4: Accept Ghost Text (Insert Type)**  
WHEN ghost text of insert type (`.ghost`) is in Ready state  
AND the user presses the accept key  
THE SYSTEM SHALL insert the suggestion after the directive line  
AND NOT delete any existing text  
AND the insertion SHALL be a single undoable transaction  
AND the cursor SHALL be positioned at the end of the inserted text.

**FR-007-AC-5: Reject Ghost Text**  
WHEN ghost text is in Ready or Streaming state  
AND the user presses Escape  
THE SYSTEM SHALL remove the suggestion decoration  
AND the document SHALL remain unchanged  
AND the AI request SHALL be cancelled if still in progress.

**FR-007-AC-6: Cancel AI Request**  
WHEN an AI request is in Requested or Streaming state  
AND the user presses Escape  
THE SYSTEM SHALL cancel the AI request  
AND discard any partial ghost text  
AND return to idle state.

**FR-007-AC-7: Single AI Request Constraint**  
WHEN an AI request is already in progress  
AND the user attempts to start another AI request  
THE SYSTEM SHALL reject the new request  
AND display an error message indicating an AI request is already in progress.

**FR-007-AC-8: Stale Suggestion Invalidation**  
WHEN ghost text is being generated  
AND the user edits the document within the target range  
THE SYSTEM SHALL invalidate the suggestion  
AND the stale suggestion SHALL NOT overwrite the changed text.

**FR-007-AC-9: Network Failure Handling**  
WHEN an AI request fails due to network error or timeout  
THE SYSTEM SHALL display an error message  
AND the document SHALL remain unchanged  
AND the user SHALL be able to continue editing normally.

**FR-007-AC-10: Status Line Indication**  
WHEN ghost text is present or an AI request is in progress  
THE SYSTEM SHALL display the AI state in the status line  
AND show available actions (e.g., "AI: Streaming... Esc to cancel").

**FR-007-AC-11: Version Binding**  
WHEN a ghost text suggestion is generated  
THE SYSTEM SHALL bind it to the current document version and target text range  
AND detect if the document has changed since generation  
AND invalidate stale suggestions before acceptance.

**FR-007-AC-12: Accept/Reject Key Documentation**  
THE SYSTEM SHALL document the accept key (^KG / Alt+K G) and reject/cancel key (Escape) in the on-screen help and `docs/KEYS.md`.

---

### FR-008: Keyboard Modes and Conflict Resolution

**User Story**: As a writer, I want to use WordStar-style keyboard shortcuts even when browsers intercept some Ctrl key combinations so that I can work efficiently in a modern browser environment.

#### Acceptance Criteria

**FR-008-AC-1: Compatible Mode Is the Default**  
WHEN the application starts with no saved preference  
THE SYSTEM SHALL use Compatible keyboard mode  
AND Classic mode SHALL be selectable as an enhancement.

**FR-008-AC-2: Compatible Mode**  
WHEN the user selects Compatible keyboard mode  
THE SYSTEM SHALL use alternative shortcuts for commands that browsers/OS intercept (see FR-008-AC-4)  
AND leave browser-reserved shortcuts (copy, paste, find, select-all where unavoidable) intact.

**FR-008-AC-3: Mode Persistence**  
WHEN the user changes keyboard mode  
THE SYSTEM SHALL persist the preference to IndexedDB  
AND apply the selected mode on next session.

**FR-008-AC-4: Complete Keyboard Conflict Resolution Table**

THE SYSTEM SHALL resolve keyboard conflicts as follows. "Reserved" means the browser or OS owns the combination and we do not fight it in Compatible mode.

| WordStar Command | Browser/OS Conflict | Classic Mode | Compatible Mode | Notes |
|------------------|---------------------|--------------|-----------------|-------|
| ^S (cursor left) | Save page | Works with preventDefault | Works | Requires `event.preventDefault()` |
| ^D (cursor right) | Bookmark | Works with preventDefault | Works | Requires `event.preventDefault()` |
| ^E (cursor up) | Address bar focus | Works with preventDefault | Works | Requires `event.preventDefault()` |
| ^X (cursor down) | None | Works | Works | No conflict |
| ^A (word left) | Select all | Works with preventDefault | Works | Select-all is lost inside the editor; accepted trade-off |
| ^F (word right) | Find | Works with preventDefault | Works | Requires `event.preventDefault()` |
| ^R (page up) | Reload | Blocked (Fullscreen + Lock only) | Alt+R | Cannot override in normal mode |
| ^C (page down) | Copy | Blocked (Fullscreen + Lock only) | Alt+C | System copy stays available in Compatible mode |
| ^G (delete char) | Find next | Blocked (Fullscreen + Lock only) | Alt+G | Ctrl+G is Find Next in Chromium and Firefox |
| ^T (delete word) | New tab | Blocked (Fullscreen + Lock only) | Alt+T | Cannot override in normal mode |
| ^Y (delete line) | Redo (Firefox/Windows) | Blocked (Fullscreen + Lock only) | Alt+Y | Chromium also accepts ^Y, but Compatible uses Alt+Y for consistency |
| ^U (undo) | View source | Blocked (Fullscreen + Lock only) | Alt+U | Historical WordStar undo |
| ^KB…^KQ (block/files) | Search bar | Blocked (Fullscreen + Lock only) | Alt+K * | ^K opens browser search otherwise |
| ^QA (replace) | Select all | Works with preventDefault | Works | ^Q is not reserved |
| ^QF (find) | None | Works | Works | ^Q is not reserved |
| ^QS / ^QD | None / Bookmark | Works / Works with preventDefault | Works | ^Q is not reserved |
| ^QR (doc start) | Reload | Blocked (Fullscreen + Lock only) | Alt+Q R | ^R alone reloads |
| ^QC (doc end) | Copy | Works | Works | Blocked only if the browser reserves ^QC; fall back to Alt+Q C |
| ^QU (redo) | View source | Blocked (Fullscreen + Lock only) | Alt+Q U | ^U triggers view source |
| ^OA (run AI) | Open file | Blocked (Fullscreen + Lock only) | Alt+O A | ^O opens file picker |
| ^B (reflow) | None | Works | Works | No conflict |
| ^L (repeat find) | Focus address bar | Blocked (Fullscreen + Lock only) | Alt+L | Ctrl+L is reserved in Chromium/Firefox |
| ^J H (help delay, P1) | Downloads (Chromium) | Blocked (Fullscreen + Lock only) | Alt+J H | P1 only; ^J is also WordStar newline |
| Insert (overwrite toggle) | None | Insert key | Insert key | No Ctrl/Alt binding; ^V is NOT used so system paste stays intact |
| ^KG (accept ghost) | None | Works | Alt+K G | ^K prefix is reserved in Compatible mode |
| Backspace | Back | Works with preventDefault | Works | Requires `event.preventDefault()` |
| Escape | None / exits fullscreen | Reject AI (also exits fullscreen) | Reject AI / cancel | See FR-008-AC-8 |

**FR-008-AC-5: Keyboard Lock API Usage (P1 Implementation)**  
WHEN Classic mode is implemented (FR-020) and the user enables fullscreen  
THE SYSTEM SHALL use the Keyboard Lock API (`navigator.keyboard.lock()`) where supported  
AND capture the Ctrl+key combinations listed as "Blocked" in FR-008-AC-4  
AND release keyboard lock when exiting fullscreen  
AND fall back to Compatible bindings where the API is unavailable (Firefox, Safari).

**FR-008-AC-6: Independently Testable Interpreter**  
THE keyboard command interpreter MUST be independently testable outside React and CodeMirror  
AND all keymap tables MUST be defined in a single source file (`src/commands/keymap.ts`)  
AND keymap tests MUST verify no duplicate bindings within each mode.

**FR-008-AC-7: Accept and Reject Keys**  
THE SYSTEM SHALL designate:
- Accept ghost text: ^KG (Classic), Alt+K G (Compatible)
- Reject ghost text / cancel request: Escape

These keys SHALL be documented and MAY be user-configurable later; no other WordStar command may claim them.

**FR-008-AC-8: Escape in Fullscreen (P1 Implementation)**  
WHEN Classic fullscreen mode is implemented (FR-020) and the user presses Escape  
THE SYSTEM SHALL reject/cancel the AI suggestion and document the trade-off that Escape may also exit fullscreen  
AND the system SHALL NOT lose document content or an in-progress save when fullscreen exits.

**FR-008-AC-9: No Duplicate Bindings**  
THE SYSTEM SHALL NOT assign the same key combination to two commands within the same mode  
AND a unit test SHALL fail if a duplicate is introduced.

---

### FR-009: Classic Screen Layout

**User Story**: As a writer, I want a classic WordStar-style screen layout so that I can see document status and command options at a glance.

#### Acceptance Criteria

**FR-009-AC-1: Status Line Display**  
WHEN the user is editing a document  
THE SYSTEM SHALL display a status line at the top of the screen  
showing file name, page number, line number, column number, insert/overwrite mode, and AI state.

**FR-009-AC-2: Ruler Line Display (P1 — see FR-022)**  
Deferred to P1. The MVP status line does not require a ruler. When implemented, THE SYSTEM SHALL display a basic ruler line below the status line showing the current left and right margins and standard tab stops.

**FR-009-AC-3: Prefix Menu Display**  
WHEN the user presses Ctrl+K, Ctrl+Q, or Ctrl+O and pauses for approximately 600ms  
THE SYSTEM SHALL display the corresponding prefix menu  
showing available command options  
AND the menu SHALL disappear when the user completes the key sequence or presses Escape.

**FR-009-AC-4: Help Delay Adjustment (P1 — see FR-019)**  
Deferred to P1. The MVP uses a fixed 600ms prefix-menu delay. When implemented, WHEN the user presses Ctrl+J followed by H (Classic) or Alt+J H (Compatible) THE SYSTEM SHALL allow the user to adjust the prefix menu delay time AND persist the preference.

**FR-009-AC-5: Insert/Overwrite Toggle**  
WHEN the user presses the Insert key  
THE SYSTEM SHALL toggle between insert and overwrite mode  
AND display the current mode in the status line  
AND typing SHALL overwrite the following character while in overwrite mode  
AND no Ctrl or Alt binding SHALL be assigned to this toggle, so system paste (Ctrl+V) is never intercepted.

**FR-009-AC-6: Unicode-Aware Position Reporting**  
WHEN the document contains combining characters, wide characters, or non-Latin scripts  
THE SYSTEM SHALL report line and column positions in a consistent unit (Unicode grapheme clusters)  
AND a unit test SHALL verify positions for Hindi and combining-character fixtures.

---

### FR-010: Export

**User Story**: As a writer, I want to export my document as Markdown, plain text, or source so that I can share and back up my work in standard formats.

#### Acceptance Criteria

**FR-010-AC-1: Export Markdown**  
WHEN the user selects "Export as Markdown"  
THE SYSTEM SHALL generate a `.md` file with the document content  
AND strip dot command lines (except `.pa`, which becomes a horizontal rule)  
AND preserve paragraph structure.

**FR-010-AC-2: Export Plain Text**  
WHEN the user selects "Export as Plain Text"  
THE SYSTEM SHALL generate a `.txt` file with the document content  
AND strip all recognised dot command lines  
AND convert `.pa` to a form-feed page break marker.

**FR-010-AC-3: Dot Command Stripping**  
WHEN exporting to Markdown or plain text  
THE SYSTEM SHALL remove only recognised dot command lines (`.pa`, `.he`, `.fo`, `.lm`, `.rm`, `.cp`, `.ai`, `.ghost`)  
AND preserve unknown dot-prefixed lines as ordinary text.

**FR-010-AC-4: Source-Preserving Export**  
WHEN the user selects "Export Source"  
THE SYSTEM SHALL generate a file containing the complete document including all dot commands  
AND preserve all unknown dot-prefixed lines exactly as written  
AND this export format is suitable for backup and re-import.

---

### FR-011: Theme and Boot Screen

**User Story**: As a writer, I want a nostalgic boot screen and phosphor-style themes so that I feel immersed in a classic terminal aesthetic.

#### Acceptance Criteria

**FR-011-AC-1: Boot Screen Display**  
WHEN the application starts  
THE SYSTEM SHALL display a boot screen with the text "TypeWraith — Some software refuses to die."  
AND a spooky but tasteful animation  
AND transition to the opening menu after 2–3 seconds or on user key press.

**FR-011-AC-2: Green Phosphor Theme**  
WHEN the user selects the green phosphor theme  
THE SYSTEM SHALL display the editor with bright green text on a black background  
AND dimmed elements (dot commands, ghost text) SHALL appear in a dimmer green.

**FR-011-AC-3: Amber Phosphor Theme**  
WHEN the user selects the amber phosphor theme  
THE SYSTEM SHALL display the editor with amber/orange text on a black background  
AND dimmed elements SHALL appear in a dimmer amber.

**FR-011-AC-4: Theme Toggle**  
WHEN the user toggles the theme  
THE SYSTEM SHALL switch between green and amber phosphor themes  
AND persist the preference for future sessions.

---

### FR-012: Undo and Redo (Essential for AI Safety)

**User Story**: As a writer, I want to undo and redo my recent changes so that I can experiment freely and recover from mistakes, including reversing AI suggestions.

#### Acceptance Criteria

**FR-012-AC-1: Undo**  
WHEN the user presses Ctrl+U (Classic) or Alt+U (Compatible)  
THE SYSTEM SHALL undo the most recent editing operation  
AND restore the document to its previous state  
AND move the cursor to the position before the operation.

**FR-012-AC-2: Redo**  
WHEN the user presses Ctrl+Q followed by U (Classic) or Alt+Q U (Compatible)  
THE SYSTEM SHALL redo the most recently undone operation  
AND restore the document to the state after that operation  
AND move the cursor to the position after the operation.

**FR-012-AC-3: Undo AI Acceptance**  
WHEN the user accepts an AI suggestion (replace type)  
AND then presses the undo key  
THE SYSTEM SHALL undo the entire replacement as a single operation  
AND restore both the original text and cursor position.

**FR-012-AC-4: Undo Depth**  
THE SYSTEM SHALL retain at least the 100 most recent editing operations  
AND the user SHALL still be able to undo the most recent 100 operations.

**FR-012-AC-5: Design Requirement**  
THE undo/redo system MUST use CodeMirror's built-in history extension  
AND AI acceptance MUST produce a single atomic transaction  
AND the transaction MUST be undoable with one undo press.

---

## P1 — Important Requirements

### FR-015: Find and Replace

**User Story**: As a writer, I want to search for text and optionally replace it so that I can make global changes efficiently.

#### Acceptance Criteria

**FR-015-AC-1: Find**  
WHEN the user presses Ctrl+Q followed by F  
THE SYSTEM SHALL prompt for a search string  
AND search forward from the current cursor position  
AND move the cursor to the first match found  
OR display "Not found" if no match exists.

**FR-015-AC-2: Find and Replace**  
WHEN the user presses Ctrl+Q followed by A  
THE SYSTEM SHALL prompt for a search string and a replacement string  
AND prompt for options (whole word, ignore case, regex)  
AND search forward from the current cursor position  
AND display each match with an option to replace or skip.

**FR-015-AC-3: Repeat Last Find**  
WHEN the user presses Ctrl+L (Classic) or Alt+L (Compatible) after a find or replace operation  
THE SYSTEM SHALL repeat the last search  
AND move the cursor to the next match  
OR display "Not found" if no further match exists.

**FR-015-AC-4: Whole Word Option**  
WHEN the user enables "whole word"  
THE SYSTEM SHALL only match the search string when it appears as a complete word  
bounded by whitespace or punctuation.

**FR-015-AC-5: Ignore Case Option**  
WHEN the user enables "ignore case"  
THE SYSTEM SHALL match the search string regardless of letter case.

**FR-015-AC-6: Regex Option**  
WHEN the user enables "regex"  
THE SYSTEM SHALL interpret the search string as a regular expression  
AND apply whole-word and ignore-case options as modifiers where compatible  
AND display a clear error for an invalid pattern.

---

### FR-016: Paragraph Reflow and Word Wrap

**User Story**: As a writer, I want paragraphs to wrap at the right margin and to reflow when edited so that my text maintains consistent line lengths.

#### Acceptance Criteria

**FR-016-AC-1: Soft Word Wrap Default**  
WHEN the user types text beyond the right margin  
THE SYSTEM SHALL automatically wrap the text to the next line  
AND display the wrapped line visually as a continuation.

**FR-016-AC-2: Reflow Paragraph**  
WHEN the user presses Ctrl+B  
THE SYSTEM SHALL reflow the current paragraph to fit within the left and right margins.

**FR-016-AC-3: Right Margin Configuration**  
WHEN the document contains a `.rm <n>` dot command  
THE SYSTEM SHALL set the right margin to column `<n>`  
AND subsequent word wrap and reflow operations SHALL respect this margin.

**FR-016-AC-4: Left Margin Configuration**  
WHEN the document contains a `.lm <n>` dot command  
THE SYSTEM SHALL set the left margin to column `<n>`  
AND subsequent word wrap and reflow operations SHALL respect this margin.

---

### FR-017: Review-Type Proofreading (Deferred)

**User Story**: As a writer, I want proofreading feedback displayed as annotations so that I can apply corrections selectively.

#### Acceptance Criteria

**FR-017-AC-1: Annotation Display**  
WHEN a `.ai proofread` suggestion is produced in review mode  
THE SYSTEM SHALL display corrections as annotations or inline comments without modifying the document.

**FR-017-AC-2: Selective Application**  
WHEN the user selects an annotation  
THE SYSTEM SHALL allow applying that correction independently  
AND each applied correction SHALL be its own undoable transaction.

**FR-017-AC-3: Dismiss Annotation**  
WHEN the user dismisses an annotation  
THE SYSTEM SHALL remove it without changing the document.

**FR-017-AC-4: MVP Fallback**  
WHEN review mode is not available  
THE SYSTEM SHALL use the replace-type proofread flow from FR-006-AC-6.

---

### FR-018: Print to PDF

**User Story**: As a writer, I want to print my document so that I can produce a PDF.

#### Acceptance Criteria

**FR-018-AC-1: Print Rendering**  
WHEN the user selects "Print"  
THE SYSTEM SHALL render the document to a print-friendly HTML page including headers, footers, margins, and page breaks.

**FR-018-AC-2: Print Dialog**  
WHEN the print-rendered page is ready  
THE SYSTEM SHALL invoke the browser print dialog to allow saving as PDF.

**FR-018-AC-3: Dot Commands in Print**  
WHEN printing  
THE SYSTEM SHALL honour `.pa`, `.he`, `.fo`, `.lm`, `.rm`, and `.cp`  
AND omit `.ai`, `.ghost`, and unknown dot lines from the printed output.

---

### FR-019: Polish (Help, Themes, Formatting)

**User Story**: As a writer, I want better help, extra themes, and improved paragraph formatting.

#### Acceptance Criteria

**FR-019-AC-1: Enhanced Command Help**  
THE SYSTEM SHALL provide an in-app help screen listing all key bindings per mode, generated from `src/commands/keymap.ts`  
AND the prefix-menu delay SHALL be adjustable and persisted (FR-009-AC-4).  
Deferred to P1; the MVP ships `docs/KEYS.md` generated from the keymap and the on-screen prefix menus.

**FR-019-AC-2: Additional Themes**  
THE SYSTEM SHALL support at least one theme beyond green and amber phosphor  
AND persist the selection.

**FR-019-AC-3: Improved Paragraph Formatting**  
THE SYSTEM SHALL improve paragraph spacing and layout handling beyond the MVP baseline.

---

### FR-020: Classic Mode Enhancement (Keyboard Lock)

**User Story**: As a nostalgic user, I want full WordStar key capture in fullscreen.

#### Acceptance Criteria

**FR-020-AC-1: Fullscreen Classic Mode**  
WHEN the user enables Classic mode and fullscreen  
THE SYSTEM SHALL request fullscreen and Keyboard Lock where supported.

**FR-020-AC-2: Graceful Fallback**  
WHEN Keyboard Lock is unavailable or denied  
THE SYSTEM SHALL fall back to Compatible bindings and inform the user.

**FR-020-AC-3: Lock Release**  
WHEN the user exits fullscreen or switches modes  
THE SYSTEM SHALL release the keyboard lock.

---

### FR-021: Offline Application Shell

**User Story**: As a writer, I want the app to load without a network connection after the first visit.

#### Acceptance Criteria

**FR-021-AC-1: Service Worker Cache**  
THE SYSTEM SHALL register a service worker that caches the application shell (HTML, JS, CSS, fonts).

**FR-021-AC-2: Offline Load**  
WHEN the user reloads the app offline after a successful first load  
THE SYSTEM SHALL serve the cached shell.

**FR-021-AC-3: Update Handling**  
WHEN a new version is deployed  
THE SYSTEM SHALL update the cache and notify the user before reloading.

---

### FR-022: Ruler and Tab Stops

**User Story**: As a writer, I want configurable tab stops so that the ruler is meaningful.

#### Acceptance Criteria

**FR-022-AC-1: Default Tab Stops**  
THE SYSTEM SHALL display default tab stops every 8 columns on the ruler.

**FR-022-AC-2: Tab Stop Configuration**  
THE SYSTEM SHALL allow adjusting tab stops and persist the setting.

**FR-022-AC-3: Tab Key Behaviour**  
WHEN the user presses Tab  
THE SYSTEM SHALL move to the next configured tab stop with correct column accounting for Unicode.

---

### FR-027: Snapshot Browser

**User Story**: As a writer, I want to browse and restore recovery snapshots so that I can recover an earlier state of a document.

#### Acceptance Criteria

**FR-027-AC-1: List Snapshots**  
WHEN the user selects "Snapshots" for a document in the opening menu  
THE SYSTEM SHALL list the retained snapshots with timestamps.

**FR-027-AC-2: Load Snapshot as Uncommitted**  
WHEN the user selects a snapshot  
THE SYSTEM SHALL require confirmation before replacing the current content  
AND load the snapshot as uncommitted content  
AND require an explicit ^KS or ^KD to commit it (see FR-005-AC-14).

The MVP still creates and retains snapshots (FR-005-AC-9); only this browser UI is deferred.

---

## P2 — Post-Hackathon Requirements

### FR-013: Minimal MailMerge Demo (Phase 2 — deferred)

**Status**: Deferred from the MVP. MailMerge is not part of the hackathon demo; it is the first post-MVP feature.

**User Story**: As a writer, I want to demonstrate basic MailMerge functionality so that I can see the AI personalisation feature.

#### Acceptance Criteria

**FR-013-AC-1: Basic CSV Import**  
WHEN the user imports a CSV file with up to 3 records  
THE SYSTEM SHALL parse the CSV and display the field names  
AND detect `&fieldname&` placeholders in the document.

**FR-013-AC-2: Single Letter Preview**  
WHEN the user previews a MailMerge letter  
THE SYSTEM SHALL replace `&fieldname&` with the corresponding values  
AND display the result in a preview pane.

**FR-013-AC-3: AI Personalise**  
WHEN the document contains `.ai personalise`  
AND the user generates a letter  
THE SYSTEM SHALL send the row data to the AI Gateway  
AND display the personalised text as ghost text for review  
AND the user MUST preview and accept before export.

### FR-014: Full MailMerge Implementation (Phase 2 — deferred)

**Status**: Deferred from the MVP. Depends on FR-013.

**User Story**: As a writer, I want to create personalized letters using CSV data and AI so that I can efficiently generate individualized correspondence.

#### Acceptance Criteria

**FR-014-AC-1: CSV Import**  
WHEN the user selects "Import CSV" from the MailMerge menu  
THE SYSTEM SHALL prompt for a `.csv` file  
AND parse the CSV using Papa Parse  
AND display a preview of the data  
AND detect field names from the header row.

**FR-014-AC-2: Merge Field Syntax**  
WHEN the user types `&fieldname&` in a document  
THE SYSTEM SHALL recognize it as a merge field placeholder  
AND highlight it visually  
AND validate that the field name exists in the imported CSV.

**FR-014-AC-3: Template Creation**  
WHEN the user creates a document containing merge fields  
THE SYSTEM SHALL allow saving it as a MailMerge template  
AND extract the list of fields used  
AND store the template in IndexedDB.

**FR-014-AC-4: Deterministic Field Substitution**  
WHEN the user previews or generates letters without AI personalisation  
THE SYSTEM SHALL replace `&fieldname&` placeholders with the corresponding CSV values  
AND this substitution SHALL work offline without AI services.

**FR-014-AC-5: AI Personalisation Directive**  
WHEN a document contains `.ai personalise`  
AND the user generates letters from a CSV  
THE SYSTEM SHALL process rows sequentially, sending each row's data to the AI Gateway with instructions to personalise the letter for that recipient  
AND stream the personalised text as ghost text for preview  
AND queue requests so that the single-request constraint (FR-007-AC-7) is never violated.

**FR-014-AC-6: AI Personalisation Constraints**  
WHEN the AI generates personalised content  
THE AI SHALL NOT invent recipient characteristics, employment details, or other personal facts absent from the CSV input  
AND the AI SHALL only transform existing template text using provided field values.

**FR-014-AC-7: Letter Preview**  
WHEN the user generates letters  
THE SYSTEM SHALL display a preview of each generated letter  
AND allow the user to navigate between letters  
AND show which fields were substituted.

**FR-014-AC-8: Letter Export**  
WHEN the user selects letters for export  
THE SYSTEM SHALL export them as individual files or a combined batch  
in Markdown or plain text format  
AND strip merge field markers from the output.

**FR-014-AC-9: Progress and Cancellation**  
WHEN a batch generation is in progress  
THE SYSTEM SHALL display progress (n of m)  
AND allow the user to cancel the batch  
AND leave already-generated letters intact and reviewable.

**FR-014-AC-10: Privacy and Data Handling**  
WHEN the user uses AI personalisation  
THE SYSTEM SHALL send only the relevant row data to the AI Gateway  
AND NOT store CSV data permanently  
AND allow the user to delete all MailMerge data.

### FR-023: Legacy WordStar Import

**FR-023-AC-1: WordStar File Import**  
WHEN the user imports a WordStar 3.x or 4.x file  
THE SYSTEM SHALL strip high-bit characters, map soft and hard returns appropriately, and convert to modern text format.

### FR-024: DOCX Round-Tripping

**FR-024-AC-1: DOCX Import**  
WHEN the user imports a DOCX file  
THE SYSTEM SHALL convert it to plain text and preserve basic formatting as dot commands where applicable.

**FR-024-AC-2: DOCX Export**  
WHEN the user exports to DOCX  
THE SYSTEM SHALL generate a DOCX file preserving basic document structure.

### FR-025: Persistent Ghost Mode

**FR-025-AC-1: Persistent Suggestions**  
WHEN the user types `.ghost on`  
THE SYSTEM SHALL enable persistent suggestion mode and show a status indicator.  
WHEN the user types `.ghost off`  
THE SYSTEM SHALL disable it.  
Deferred from MVP because continuous generation complicates the single-request and stale-suggestion guarantees.

### FR-026: Collaboration, Cloud Sync, Native App

Post-hackathon only; no acceptance criteria in this milestone.

---

## Non-Functional Requirements

### NFR-001: Performance

**NFR-001-AC-1: Responsive Editing**  
THE SYSTEM SHALL update the screen within 16ms (60fps) for documents up to 100,000 characters.

**NFR-001-AC-2: Efficient Large Documents (P1)**  
Deferred to P1. The MVP target is NFR-001-AC-1 (100,000 characters). When measured, THE SYSTEM SHALL handle documents up to 500,000 characters with no more than 200ms latency for common operations (insert, delete, find).

**NFR-001-AC-3: Initial Load Time**  
THE application SHALL load and initialize within 3 seconds on a broadband connection.

---

### NFR-002: Browser Compatibility

**NFR-002-AC-1: Primary Browsers**  
THE SYSTEM SHALL function correctly on the latest Google Chrome and Microsoft Edge (demo targets).

**NFR-002-AC-2: Secondary Browsers**  
THE SYSTEM SHALL function in Compatibility mode on the latest Firefox and Safari, where Classic fullscreen capture is unavailable.

---

### NFR-003: Accessibility

**NFR-003-AC-1: Keyboard-Only Operation**  
THE SYSTEM SHALL support full operation via keyboard only, with no mouse required except for initial click-to-focus.

**NFR-003-AC-2: High Contrast Themes**  
THE SYSTEM SHALL provide high contrast themes (green-on-black and amber-on-black) with sufficient luminance contrast for readability.

**NFR-003-AC-3: Screen Reader Compatibility**  
THE SYSTEM SHALL be compatible with screen readers and preserve CodeMirror's built-in accessibility features.

---

### NFR-004: Offline Functionality

**NFR-004-AC-1: Editor Works Offline**  
THE editor core SHALL function without network connectivity and all non-AI features SHALL work normally offline.

**NFR-004-AC-2: Offline Shell (P1)**  
A service worker application-shell cache is required for offline reload; for the hackathon MVP it is P1 (FR-021) and the demo may disable the network after load.

**NFR-004-AC-3: AI Requires Network**  
AI features SHALL require network connectivity to the AI Gateway, and network failures SHALL NOT compromise document integrity.

**NFR-004-AC-4: Local vs Remote Distinction**  
THE SYSTEM SHALL clearly distinguish local deterministic operations (always available) from remote AI operations (require network).

**NFR-004-AC-5: No Server-Hosted Mock as Offline**  
A server-hosted mock response does NOT qualify as offline functionality.

---

### NFR-005: AI Security (Demo-Grade)

**NFR-005-AC-1: Server-Side Credentials**  
ANY AI provider credential SHALL be stored only in the Cloudflare Worker (as a secret or binding) and SHALL NEVER be sent to the client. The default Workers AI provider uses a binding and requires no key.

**NFR-005-AC-2: No Key in Client Code**  
THE client-side code SHALL NOT contain the API key or retrieve it from any client-accessible source.

**NFR-005-AC-3: Document Text Sent Only on User Action**  
ANY document text sent to an external AI provider SHALL be sent only through an explicit user action (pressing ^OA).

**NFR-005-AC-4: Key Not Logged**  
THE API key SHALL NOT appear in logs, error messages, or debugging output.

**NFR-005-AC-5: Basic Abuse Controls**  
THE AI Gateway SHALL implement:
- Origin/referer validation and a strict CORS allowlist
- Per-IP rate limiting (KV-backed) with a configurable threshold
- Request size limits and a request timeout (30s default)
- Provider spending caps configured at the provider account level

**NFR-005-AC-6: Accepted Demo Risk**  
The public worker endpoint has no authentication and cannot be fully protected from direct invocation. This is accepted for the hackathon MVP; production hardening is out of scope.

**NFR-005-AC-7: AI Personalisation Validation (Phase 2)**  
WHEN MailMerge personalisation is implemented (FR-014)  
THE SYSTEM SHALL restrict the prompt to provided field values  
AND require user preview and acceptance before export  
AND acknowledge that AI behaviour cannot be fully guaranteed.

---

### NFR-006: Code Quality

**NFR-006-AC-1: TypeScript Strict Mode**  
THE codebase SHALL use TypeScript strict mode and pass type checking with no errors.

**NFR-006-AC-2: ESLint Clean**  
THE codebase SHALL pass ESLint with recommended rules.

**NFR-006-AC-3: Formatted Code**  
THE codebase SHALL be formatted with Prettier.

**NFR-006-AC-4: No Any Without Justification**  
THE codebase SHALL NOT use `any` types without explicit justification in comments.

**NFR-006-AC-5: CI Gate**  
THE CI pipeline SHALL run typecheck, lint, unit tests, and build on every push, and fail the build on error.

---

### NFR-007: Testing

**NFR-007-AC-1: Unit Tests Pass**  
THE codebase SHALL pass all Vitest unit tests.

**NFR-007-AC-2: E2E Tests Pass**  
THE codebase SHALL pass all Playwright E2E tests that are marked P0.

**NFR-007-AC-3: Unicode Tests Included**  
THE test suite SHALL include explicit tests for Hindi text rendering/editing, combined Unicode characters, and multilingual content, including cursor/column reporting.

**NFR-007-AC-4: Observable Behaviour Testing**  
Acceptance criteria SHALL be testable and describe observable user behaviour rather than internal implementation assumptions.

**NFR-007-AC-5: Independent Testing of Core Modules**  
THE dot-command parser and keyboard-command interpreter SHALL be independently testable outside React and CodeMirror  
AND these modules SHALL be the primary demonstration of original engineering for the Kiroween submission  
AND unit tests SHALL verify correct behaviour without DOM dependencies.

**NFR-007-AC-6: Property-Based Tests for Core Invariants**  
THE test suite SHALL include property-based tests (fast-check) for at least:
- the dot parser and source export (unknown dot lines survive a parse/export round trip unchanged, for arbitrary text including CRLF and Unicode)
- the key sequence machine (no key stream leaves a pending prefix after Escape; the machine never throws)
- stale-suggestion range mapping (a mapped range is always in bounds and never overlaps an edit that invalidates it)
- AI acceptance and undo (accept followed by one undo restores the exact original document)
- grapheme column counting (columns never exceed the grapheme length and are monotonic along a line)

AND every property failure found SHALL be recorded in `docs/DEVLOG.md` and, where relevant, `docs/KIRO_USAGE.md`.

---

## Constraint Requirements

### CON-001: Legal Compliance

**CON-001-AC-1: Clean-Room Implementation**  
THE TypeWraith codebase SHALL NOT contain any code, binaries, or documentation copied from MicroPro or WordStar.

**CON-001-AC-2: No WordStar Branding in UI**  
THE product UI SHALL NOT use the "WordStar" name or branding; the name may appear only in README and documentation as a historical reference.

**CON-001-AC-3: Original Code Only**  
ALL code SHALL be original or derived from open-source libraries with compatible licenses.

---

### CON-002: Hackathon Submission

**CON-002-AC-1: Repository Root and `.kiro` Committed**  
THE repository root SHALL be `TypeWraith/` (the directory containing both `.kiro/` and the application source), or `.kiro/` SHALL otherwise live inside the git repository root.  
THE `.kiro/` directory SHALL be committed and SHALL NOT be listed in `.gitignore`.  
The current placeholder `untitled-project/` directory SHALL NOT remain as a separate nested repository.

**CON-002-AC-2: KIRO_USAGE.md Documentation**  
THE repository SHALL contain `docs/KIRO_USAGE.md` documenting how specs, steering, and vibe-coding sessions were used.

**CON-002-AC-3: Submission Deadline**  
THE MVP SHALL be complete and submitted by December 2, 2026, before the December 4, 2026, 2:00 PM PT deadline.

**CON-002-AC-4: Public Repository and License**  
THE submission SHALL link a public GitHub repository containing all source, assets, and run instructions  
AND the repository SHALL include an OSI-approved license file visible in the About section  
AND `.kiro/` SHALL be present at the repository root and not ignored.

**CON-002-AC-5: Submission Assets**  
THE submission SHALL include a text description, a public demo video under 3 minutes, a working app URL, and a write-up explaining how Kiro was used (specs, steering, hooks, custom agents, and any MCP/PBT/powers).

**CON-002-AC-6: Root README**  
THE repository root SHALL contain a `README.md` that serves as the GitHub landing page  
AND it SHALL include the one-line pitch, a link to the live application, a screenshot or GIF, keyboard controls, a dot-command quick guide, an architecture summary, local run and deploy instructions, a summary of how Kiro was used with a link to `docs/KIRO_USAGE.md`, known limitations, the license, and a historical WordStar reference that appears only in documentation (CON-001-AC-2)  
AND its live-app link SHALL match the deployed URL submitted to Devpost.

**CON-002-AC-7: Kiro Usage Evidence and Bonus Posts**  
THE project SHALL use a Playwright MCP server (configured in `.kiro/settings/mcp.json`) to drive the running application for end-to-end checks, and `docs/KIRO_USAGE.md` SHALL describe what it enabled  
AND the author SHOULD publish a public blog post about the project and Kiro during the submission period, noting it was written for Kiroween 2026, and add its URL to the submission  
AND the author SHOULD publish a public social post beginning with `#KiroweenHackathon26` during the submission period and add its URL to the submission  
AND missing bonus posts SHALL NOT block submission.

---

### CON-003: No Backend Database or Authentication for MVP

**CON-003-AC-1: No Hosted Relational Database**  
THE MVP SHALL NOT require any hosted relational database and SHALL use only browser-native IndexedDB for persistence.

**CON-003-AC-2: No Authentication**  
THE MVP SHALL NOT implement user authentication or require user accounts.

---

### CON-004: MVP Quality Bar (Demo-Grade, Deployed)

**CON-004-AC-1: Functional Demo Scope**  
THE MVP SHALL deliver working P0 features and a polished retro UI suitable for a 3-minute demo.

**CON-004-AC-2: Deployment Hardening Out of Scope**  
Production concerns (multi-tenant isolation, abuse-proof rate limiting, guaranteed storage durability, offline installation, cross-browser Classic mode parity, accessibility certification) are explicitly out of scope for this milestone and recorded as known limitations. "Demo-grade" describes reliability and abuse resistance, not a local-only build.

**CON-004-AC-3: Submission Deployment**  
THE application SHALL be deployed on Cloudflare (decision: single platform for frontend and AI gateway)  
AND the frontend SHALL be served either as Workers static assets from the same Worker as the AI gateway (preferred: same origin, no CORS) or from Cloudflare Pages, whichever Cloudflare's current documentation recommends at M0  
AND the deployment SHALL use SPA routing and the correct base path  
AND the AI Worker SHALL be reachable from the frontend origin  
AND the submission SHALL include a public working URL that stays available and free to test through the judging period  
AND a local production build SHALL remain the fallback for recording if the host is unavailable.

---

## Known Limitations (Accepted for the MVP)

- Multi-tab editing of the same document is not coordinated; last write wins. Do not open the same document in two tabs.
- IndexedDB may be evicted by the browser; users are warned to export important work.
- The AI worker is not authenticated and is demo-grade; rate limiting is best-effort.
- Classic fullscreen capture depends on the Keyboard Lock API; Firefox and Safari use Compatible mode.
- Escape rejects AI suggestions and may also exit fullscreen.
- Overwrite mode uses the Insert key only; no Ctrl or Alt binding is assigned, so Ctrl+V stays system paste.
- `.cp` and `.he`/`.fo` print semantics are basic; full pagination is P1/P2.
- Review-style proofreading (annotations) and persistent `.ghost on` are deferred.

---

## Design Decisions (Resolved in design.md)

The following were deferred in v2.0 and are now resolved in `design.md` §3:

- AI provider/model and streaming protocol → Cloudflare Workers AI default, provider adapter interface, SSE over fetch
- Prompt templates, context budget, and truncation → `design.md` §3.3
- Ghost-text decoration ownership and stale-invalidation algorithm → `design.md` §3.4–3.5
- Storage state machine and snapshot retention → `design.md` §3.6
- Rate-limit thresholds and Worker secrets/vars → `design.md` §3.7
- Status line page/column computation → `design.md` §3.8
- Accessibility and browser test matrix → `design.md` §7

Implementation MUST follow `design.md` unless a deviation is recorded and the requirements are updated.

---

## Summary Statistics

- **P0 Essential Requirements**: 12 feature areas (FR-001 through FR-012)
- **P1 Important Requirements**: 9 feature areas (FR-015 through FR-022, FR-027)
- **P2 Post-Hackathon Requirements**: 6 feature areas (FR-013, FR-014, FR-023 through FR-026); MailMerge is the first Phase 2 item
- **Non-Functional Requirements**: 7 areas (NFR-001 through NFR-007)
- **Constraints**: 4 areas (CON-001 through CON-004)
- **Acceptance Criteria**: IDs are unique and sequential within each requirement; FR-017 and P2 items may have fewer criteria.

**Note**: P0 is still substantial for a solo developer. The P0/P1 boundary MUST be enforced: build and verify all P0 criteria before starting P1. Phase 2 (MailMerge) MAY start once the core is verified, deployed, and stable, even before the submission deadline, but incomplete Phase 2 work MUST NOT block testing, deployment, the demo video, or submission. The dot-command parser and keyboard-command interpreter are the two best opportunities to demonstrate original engineering and MUST be independently testable outside React and CodeMirror.

---

## Approval

**Status**: AWAITING APPROVAL (v2.2)

This requirements document defines the MVP scope for the Kiroween submission with a TypeScript-first, browser-native architecture. No design or implementation work should proceed until this document is approved by the stakeholder.

**Stakeholder Decision**:  
[ ] APPROVED — Proceed to design.md  
[ ] REVISE — Changes requested (specify below)  
[ ] REJECT — Reconsider scope (explain below)

**Comments**:  
_______________________________________________
