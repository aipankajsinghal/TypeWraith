# TypeWraith — Product Steering

## Purpose

TypeWraith is a clean-room, modern resurrection of the classic WordStar word processor, where WordStar's dot commands become AI directives. "WordStar had prompts 45 years before ChatGPT." WordStar's dot commands (lines starting with ".") were in-band instructions inside the document. TypeWraith keeps the keyboard-only WordStar experience (Ctrl-key diamond, ^K block commands, no mouse) and makes dot commands drive an LLM. AI output appears as dim "ghost text" suggestions that the writer can accept or dismiss.

## MVP Delivery Context

This is a **Kiroween hackathon MVP**: a functional product with a polished retro UI and genuinely working features. It is **not** deployment-hardened, but it **is** deployed: a public working URL is a submission requirement. Production concerns — abuse-proof rate limiting, guaranteed storage durability, offline installability, multi-tab coordination, and Classic-mode parity across all browsers — are explicitly out of scope and tracked as known limitations. "Demo-grade" means demo-grade reliability, not a local-only build. Every P0 feature must be demonstrable in the 3-minute demo; if it cannot be shown, it is not P0.

## Tagline

**"Some software refuses to die."**

## Pitch

A distraction-free, keyboard-only AI writing tool that brings the elegant efficiency of 1978-era WordStar into the age of LLMs. Writers who loved WordStar's diamond cursor keys, block operations, and dot commands can now use those same muscle memories—but with ".ai tighten" or ".ghost" as AI-powered superpowers.

## Target Users

- Writers who want a distraction-free, keyboard-only AI writing tool
- Nostalgic WordStar users who miss the diamond, block commands, and pure text-focus
- Developers curious about a TypeScript-first, browser-native architecture
- Hackathon judges looking for a creative resurrection of vintage software

## MVP Features (P0 — Essential)

1. **Editing Diamond**: ^E/^X/^S/^D for up/down/left/right, ^A/^F for word motion, ^R/^C for page motion, ^Q prefix for line/document extremes. Arrow keys as modern alternates.

2. **Deletion**: ^G delete char, ^T delete word right, ^Y delete line, Backspace.

3. **Blocks**: ^KB/^KK mark begin/end, ^KC copy, ^KV move, ^KY delete, ^KH hide/unhide. Highlighted block display.

4. **Files**: ^KS save and continue, ^KD save and done, ^KQ quit without saving. Opening menu with IndexedDB document list, new/open/import. Autosave with recovery drafts and explicit export.

5. **Dot Commands**: Classic (.pa, .he, .fo, .lm, .rm, .cp) and AI directives (.ai tighten, .ai proofread, .ai translate, .ai summarize, .ghost [n]). Explicit ^OA execution trigger required; `.ai proofread` returns a corrected paragraph as replace-type ghost text in the MVP.

6. **Ghost Text (AI Suggestions)**: Displayed as CodeMirror decorations with two MVP proposal types (replace, insert). Accept (^KG / Alt+K G) creates a single undoable transaction. Escape dismisses/cancels. Source range retained for undo. Review-style annotations are P1.

7. **Undo/Redo**: ^U undo, ^QU redo. Essential for AI safety (undo AI acceptance as single operation).

8. **Keyboard Modes**: Compatible mode is the default (Alt+key fallbacks for browser-reserved keys). Classic mode with fullscreen + Keyboard Lock is the P1 enhancement for Chromium browsers. Complete conflict resolution documented.

9. **Classic Screen**: Status line (file name, page, line, column, insert/overwrite, AI state) and prefix menus shown after a fixed ~600ms pause on ^K/^Q/^O. Insert/overwrite toggles on the Insert key only (no Ctrl/Alt binding, so Ctrl+V paste is never intercepted). Ruler line is P1.

10. **Export**: Markdown, plain text, and source-preserving export. (Print/PDF is P1.)

11. **Theme**: Spooky boot screen ("TypeWraith — Some software refuses to die."). Green- or amber-on-black phosphor theme with toggle.

## P1 — Important Features

12. **Search and Replace**: Enhanced find/replace with whole word, ignore case, and regex options.
13. **Paragraph Reflow**: ^B reflows current paragraph to right margin. Soft word wrap on by default.
14. **Enhanced Command Help**: In-app help screen generated from the keymap, plus an adjustable prefix-menu delay. (The MVP ships `docs/KEYS.md`.)
15. **Additional Themes**: Beyond green and amber phosphor.
16. **Improved Document Formatting**: Better paragraph and layout handling.
17. **Print to PDF**: Render headers, footers, margins, and page breaks to a print-friendly page and invoke the browser print dialog.
18. **Review-Type Proofreading**: Annotation-style `.ai proofread` with selective application.
19. **Classic Fullscreen Mode**: Keyboard Lock API capture where supported, with Compatible fallback.
20. **Offline Application Shell**: Service worker caching for offline reload after first visit.
21. **Ruler and Tab Stops**: Ruler line with configurable tab stops.
22. **Snapshot Browser**: List and restore recovery snapshots from the opening menu. (The MVP still creates and retains snapshots.)
23. **Large-Document Performance**: 500,000-character target. (The MVP target is 100,000 characters.)

## P2 — Phase 2, Post-MVP

- **MailMerge (first Phase 2 feature)**: CSV import, `&field&` substitution, single-letter preview, `.ai personalise`, batch generation with progress/cancel, and letter export.
- Legacy WordStar binary compatibility (3.x/4 file import)
- Full pagination and printing compatibility
- DOCX round-tripping
- Advanced WYSIWYG document layout
- Persistent ghost mode (`.ghost on` / `.ghost off`)
- Multi-user collaboration
- Cloud synchronisation
- Native desktop application

## Non-Goals

- Mouse UI (keyboard-only, except for initial click-to-focus)
- Rich-text WYSIWYG (plain text only, dot commands for formatting)
- Accounts/login (local storage only)
- Real-time collaboration
- DOCX import/export (plain text and Markdown only)
- Email sending, campaign management, CRM integration, or bulk messaging infrastructure
- MailMerge in the MVP (Phase 2, post-MVP)
- Using the "WordStar" name or branding in the product UI (historical reference in docs only)
- Backend database (PostgreSQL, Supabase, Neon) for MVP
- Authentication system
- Production deployment hardening (abuse-proof rate limiting, storage durability guarantees, multi-tab coordination)
- Offline installability for the MVP (service worker is P1)
- Cross-browser parity for Classic fullscreen capture

## Demo Story (3-Minute Video)

1. **Boot Screen**: Spooky "TypeWraith — Some software refuses to die." animation.
2. **Diamond Typing**: Navigate with ^E/^X/^S/^D, type a paragraph.
3. **Block Move**: ^KB/^KK mark, ^KV move to new location.
4. **Undo**: ^U to undo the block move.
5. **AI Tighten**: Type ".ai tighten" above a verbose paragraph. Run the directive (^OA in Classic, Alt+O A in the default Compatible mode). Watch ghost text stream in (replace type, original paragraph highlighted).
6. **Accept AI**: Press the accept key (^KG / Alt+K G). Original paragraph replaced with tightened version. Undo to show the original restored.
7. **Ghost Continue**: Type ".ghost 120" at end of document. Run the directive. Watch continuation stream (insert type).
8. **Export**: Export as .md with dot commands stripped, show clean output.
9. **Theme Toggle**: Switch between green and amber phosphor.
10. **Offline**: Disable network after load, show editor still works. AI features grayed out.

**Demo note**: Use Compatible mode for the recorded demo; Classic fullscreen capture is a P1 enhancement and varies by browser.

## Legal Compliance

Clean-room implementation only. No original WordStar code, binaries, or MicroPro documentation text. The "WordStar" name is used only as historical inspiration in README/docs, never in the product UI. All code is original.
