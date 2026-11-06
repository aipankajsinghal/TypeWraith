# TypeWraith

> Some software refuses to die.

TypeWraith is a keyboard-only writing tool where dot commands drive an LLM. Lines that start with a period are in-band instructions inside your document. Run one, and the AI's answer appears as dim ghost text that you accept or dismiss. One undo reverses an accepted suggestion.

**Status:** under construction for Kiroween 2026. Live app link, screenshots, keyboard controls, and architecture notes are added as milestones land.

## Quick start

```bash
npm install
npm run dev        # local dev server
npm run verify     # typecheck + lint + unit tests
npm run test:e2e   # Playwright (Chromium)
npm run build      # production build
```

Requires Node 22 or newer.

## How it will work

```
The door slowly opened.

.ghost 120
```

Put the cursor on a directive and run it. The model's continuation streams in as ghost text. Accept it with `Alt+K G` (Compatible mode) or reject with `Esc`. The document is never changed until you accept.

## Built with Kiro

This project is developed spec-first with Kiro. The `.kiro/` folder holds the requirements, design, task breakdown, steering docs, hooks, skills, and a reviewer agent. A fuller write-up lands in `docs/KIRO_USAGE.md`.

## License

[MIT](LICENSE)

## Historical note

TypeWraith is a clean-room tribute to the dot-command word processors of the late 1970s and 1980s, such as WordStar. It contains no code, binaries, or documentation from those products.
