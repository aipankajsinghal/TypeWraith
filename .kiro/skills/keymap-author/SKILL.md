---
name: keymap-author
description: Add, change, or remove a TypeWraith key binding across Classic and Compatible modes. Use when editing keymap.ts, resolving a browser shortcut conflict, or adding a keyboard command.
---

# Keymap Author

`src/commands/keymap.ts` is the only place bindings may be declared. Every other file consumes it.

## 1. Choose the binding

- Decide `mode: 'classic' | 'compatible' | 'both'`.
- Compatible mode must not fight browser/OS shortcuts: copy, paste, find, address bar, reload, new tab, downloads.
- Classic mode may use the historical binding only when fullscreen + Keyboard Lock can capture it (P1).
- Reserved for ghost text: accept `^KG` (Classic) / `Alt+K G` (Compatible); reject/cancel `Escape`.

## 2. Known conflicts to respect

| Key | Conflict | Compatible fallback |
|-----|----------|---------------------|
| ^C | Copy | Alt+C |
| ^G | Find next | Alt+G |
| ^Y | Redo (Firefox) | Alt+Y |
| ^R | Reload | Alt+R |
| ^T | New tab | Alt+T |
| ^U | View source | Alt+U |
| ^K | Search bar | Alt+K * |
| ^O | Open file | Alt+O * |
| ^L | Address bar | Alt+L |
| ^J | Downloads | Alt+J H |
| ^V | Paste | Never bind; overwrite uses the Insert key only |
| Escape | Exits fullscreen | Accept the trade-off; never lose state |

## 3. Implement

- Add the binding with `id`, `key`, modifiers, `mode`, description, and group.
- Add the command id and handler if it is new; keep handlers transactional.
- For multi-key sequences (`^K`, `^Q`, `^O`), update the pure `KeySequenceMachine`, not the CodeMirror layer.
- Do not add duplicate combos within a mode.

## 4. Verify

- Run the keymap unit test; it must fail on duplicates and pass with a binding for every command.
- Add an E2E test in Compatible mode for any user-visible binding.
- Regenerate `docs/KEYS.md` from the keymap; never hand-edit it.
- Update the conflict table in `requirements.md` FR-008-AC-4 and the summary in `tech.md` if a conflict decision changed.

## Stop conditions

- A binding that prevents system paste or copy without an explicit decision.
- A Classic-only binding presented as working in Firefox or Safari.
- A second source of truth for shortcuts.
