import { EditorView } from '@codemirror/view';

export const retroTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: 'var(--bg)',
      color: 'var(--fg)',
      height: '100%',
      fontSize: '16px',
    },
    '.cm-scroller': { overflow: 'auto' },
    '.cm-content': {
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      caretColor: 'var(--fg)',
      padding: '16px',
    },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--fg)' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'var(--dim)',
    },
    '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--fg) 6%, transparent)' },
    '.cm-block': { backgroundColor: 'var(--dim)', color: 'var(--bg)' },
    '.cm-dot-line': { color: 'var(--dim)' },
    '.cm-focus-dim': { opacity: '0.22', transition: 'opacity 120ms ease' },
    '.cm-ghost-text': { color: 'var(--dim)', fontStyle: 'italic' },
    '.cm-ghost-original': { backgroundColor: 'color-mix(in srgb, var(--accent) 18%, transparent)' },
    '.cm-tooltip-autocomplete': {
      backgroundColor: 'var(--bg)',
      border: '1px solid var(--dim)',
      color: 'var(--fg)',
    },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: 'var(--dim)',
      color: 'var(--bg)',
    },
    '.cm-completionDetail': { color: 'var(--dim)', fontStyle: 'italic' },
    '.cm-gutters': { display: 'none' },
  },
  { dark: true },
);
