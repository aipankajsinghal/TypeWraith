export type KeyboardMode = 'classic' | 'compatible' | 'both';
export type CommandGroup =
  'cursor' | 'delete' | 'block' | 'file' | 'find' | 'format' | 'ai' | 'help';

export interface KeyEventLike {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}

export interface KeyBinding {
  id: string;
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  mode: KeyboardMode;
  group: CommandGroup;
  description: string;
  priority: 'p0' | 'p1';
  sequence: readonly string[];
}

export interface ResolvedBinding extends KeyBinding {
  combos: readonly string[];
}

export const PREFIX_DELAY_MS = 600;
// A pending prefix this stale is abandonware: the next key is ordinary typing,
// not the second half of a sequence.
export const PREFIX_EXPIRY_MS = 3_000;

const MODIFIER_ORDER = ['ctrl', 'alt', 'shift'] as const;

function normalizeCombo(combo: string): string {
  const parts = combo
    .toLowerCase()
    .split('+')
    .map((part) => part.trim());

  const key = parts.pop();
  if (!key) {
    throw new Error(`Invalid key combo: ${combo}`);
  }

  const modifiers = MODIFIER_ORDER.filter((modifier) => parts.includes(modifier));
  return [...modifiers, key].join('+');
}

function defineBinding(
  id: string,
  mode: KeyboardMode,
  group: CommandGroup,
  description: string,
  combos: readonly string[],
  priority: 'p0' | 'p1' = 'p0',
): KeyBinding {
  const sequence = combos.map(normalizeCombo);
  const last = sequence[sequence.length - 1];
  if (!last) {
    throw new Error(`Binding ${id} has no key sequence`);
  }

  const parts = last.split('+');
  const key = parts.pop();
  if (!key) {
    throw new Error(`Binding ${id} has no final key`);
  }

  return {
    id,
    key,
    ctrl: parts.includes('ctrl'),
    alt: parts.includes('alt'),
    shift: parts.includes('shift'),
    mode,
    group,
    description,
    priority,
    sequence,
  };
}

const NAMED_KEYS = new Set([
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'backspace',
  'delete',
  'enter',
  'escape',
  'insert',
  'tab',
  'home',
  'end',
  'pageup',
  'pagedown',
]);

export function normalizeKeyName(key: string): string {
  const lower = key.toLowerCase();
  return NAMED_KEYS.has(lower) ? lower : lower;
}

export function comboFor(event: KeyEventLike): string {
  const modifiers = MODIFIER_ORDER.filter((modifier) =>
    modifier === 'ctrl'
      ? event.ctrlKey === true
      : modifier === 'alt'
        ? event.altKey === true
        : event.shiftKey === true,
  );

  return [...modifiers, normalizeKeyName(event.key)].join('+');
}

export function formatCombo(combo: string): string {
  const parts = combo.split('+');
  const key = parts[parts.length - 1] ?? combo;
  const ctrl = parts.includes('ctrl');
  const alt = parts.includes('alt');
  const shift = parts.includes('shift');

  const named: Record<string, string> = {
    escape: 'Esc',
    backspace: 'Backspace',
    insert: 'Ins',
    arrowup: 'Up',
    arrowdown: 'Down',
    arrowleft: 'Left',
    arrowright: 'Right',
    pageup: 'PgUp',
    pagedown: 'PgDn',
  };

  const label = named[key] ?? (key.length === 1 ? key.toUpperCase() : key);
  const prefix = ctrl ? '^' : '';
  const altPrefix = alt ? 'Alt+' : '';
  const shiftPrefix = shift ? 'Shift+' : '';
  return `${altPrefix}${shiftPrefix}${prefix}${label}`;
}

/**
 * Every binding lives here. Classic uses historical combos; Compatible uses
 * Alt fallbacks for anything the browser or OS reserves. `^V` is never bound
 * so system paste stays intact; overwrite is Insert-only.
 */
export const KEYMAP: readonly KeyBinding[] = [
  // Cursor diamond
  defineBinding('cursorUp', 'both', 'cursor', 'Move cursor up', ['ctrl+e']),
  defineBinding('cursorUp', 'both', 'cursor', 'Move cursor up (arrow)', ['arrowup']),
  defineBinding('cursorDown', 'both', 'cursor', 'Move cursor down', ['ctrl+x']),
  defineBinding('cursorDown', 'both', 'cursor', 'Move cursor down (arrow)', ['arrowdown']),
  defineBinding('cursorLeft', 'both', 'cursor', 'Move cursor left', ['ctrl+s']),
  defineBinding('cursorLeft', 'both', 'cursor', 'Move cursor left (arrow)', ['arrowleft']),
  defineBinding('cursorRight', 'both', 'cursor', 'Move cursor right', ['ctrl+d']),
  defineBinding('cursorRight', 'both', 'cursor', 'Move cursor right (arrow)', ['arrowright']),
  defineBinding('wordLeft', 'both', 'cursor', 'Move to previous word', ['ctrl+a']),
  defineBinding('wordRight', 'both', 'cursor', 'Move to next word', ['ctrl+f']),
  defineBinding('pageUp', 'classic', 'cursor', 'Page up', ['ctrl+r']),
  defineBinding('pageUp', 'compatible', 'cursor', 'Page up (compatible)', ['alt+r']),
  defineBinding('pageDown', 'classic', 'cursor', 'Page down', ['ctrl+c']),
  defineBinding('pageDown', 'compatible', 'cursor', 'Page down (compatible)', ['alt+c']),

  // Extended motion (^Q prefix)
  defineBinding('lineStart', 'both', 'cursor', 'Start of line', ['ctrl+q', 's']),
  defineBinding('lineEnd', 'both', 'cursor', 'End of line', ['ctrl+q', 'd']),
  defineBinding('docStart', 'classic', 'cursor', 'Start of document', ['ctrl+q', 'r']),
  defineBinding('docStart', 'compatible', 'cursor', 'Start of document (compatible)', [
    'alt+q',
    'r',
  ]),
  defineBinding('docEnd', 'both', 'cursor', 'End of document', ['ctrl+q', 'c']),

  // Deletion
  defineBinding('deleteChar', 'classic', 'delete', 'Delete character', ['ctrl+g']),
  defineBinding('deleteChar', 'compatible', 'delete', 'Delete character (compatible)', ['alt+g']),
  defineBinding('deleteWord', 'classic', 'delete', 'Delete word right', ['ctrl+t']),
  defineBinding('deleteWord', 'compatible', 'delete', 'Delete word right (compatible)', ['alt+t']),
  defineBinding('deleteLine', 'classic', 'delete', 'Delete line', ['ctrl+y']),
  defineBinding('deleteLine', 'compatible', 'delete', 'Delete line (compatible)', ['alt+y']),
  defineBinding('backspace', 'both', 'delete', 'Delete previous character', ['backspace']),

  // Blocks (^K prefix)
  defineBinding('blockBegin', 'classic', 'block', 'Mark block begin', ['ctrl+k', 'b']),
  defineBinding('blockBegin', 'compatible', 'block', 'Mark block begin (compatible)', [
    'alt+k',
    'b',
  ]),
  defineBinding('blockEnd', 'classic', 'block', 'Mark block end', ['ctrl+k', 'k']),
  defineBinding('blockEnd', 'compatible', 'block', 'Mark block end (compatible)', ['alt+k', 'k']),
  defineBinding('blockCopy', 'classic', 'block', 'Copy block', ['ctrl+k', 'c']),
  defineBinding('blockCopy', 'compatible', 'block', 'Copy block (compatible)', ['alt+k', 'c']),
  defineBinding('blockMove', 'classic', 'block', 'Move block', ['ctrl+k', 'v']),
  defineBinding('blockMove', 'compatible', 'block', 'Move block (compatible)', ['alt+k', 'v']),
  defineBinding('blockDelete', 'classic', 'block', 'Delete block', ['ctrl+k', 'y']),
  defineBinding('blockDelete', 'compatible', 'block', 'Delete block (compatible)', ['alt+k', 'y']),
  defineBinding('blockHide', 'classic', 'block', 'Hide or show block markers', ['ctrl+k', 'h']),
  defineBinding('blockHide', 'compatible', 'block', 'Hide or show block markers (compatible)', [
    'alt+k',
    'h',
  ]),

  // Files (^K prefix)
  defineBinding('save', 'classic', 'file', 'Save and continue', ['ctrl+k', 's']),
  defineBinding('save', 'compatible', 'file', 'Save and continue (compatible)', ['alt+k', 's']),
  defineBinding('saveDone', 'classic', 'file', 'Save and return to menu', ['ctrl+k', 'd']),
  defineBinding('saveDone', 'compatible', 'file', 'Save and return to menu (compatible)', [
    'alt+k',
    'd',
  ]),
  defineBinding('quit', 'classic', 'file', 'Quit without saving', ['ctrl+k', 'q']),
  defineBinding('quit', 'compatible', 'file', 'Quit without saving (compatible)', ['alt+k', 'q']),

  // Undo / redo
  defineBinding('undo', 'classic', 'format', 'Undo', ['ctrl+u']),
  defineBinding('undo', 'compatible', 'format', 'Undo (compatible)', ['alt+u']),
  defineBinding('redo', 'classic', 'format', 'Redo', ['ctrl+q', 'u']),
  defineBinding('redo', 'compatible', 'format', 'Redo (compatible)', ['alt+q', 'u']),

  // Find / replace (P1)
  defineBinding('find', 'both', 'find', 'Find', ['ctrl+q', 'f'], 'p1'),
  defineBinding('replace', 'both', 'find', 'Find and replace', ['ctrl+q', 'a'], 'p1'),
  defineBinding('repeatFind', 'classic', 'find', 'Repeat last find', ['ctrl+l'], 'p1'),
  defineBinding(
    'repeatFind',
    'compatible',
    'find',
    'Repeat last find (compatible)',
    ['alt+l'],
    'p1',
  ),

  // Formatting
  defineBinding('reflow', 'both', 'format', 'Reflow paragraph', ['ctrl+b'], 'p1'),
  defineBinding(
    'helpDelay',
    'classic',
    'format',
    'Adjust prefix menu delay',
    ['ctrl+j', 'h'],
    'p1',
  ),
  defineBinding(
    'helpDelay',
    'compatible',
    'format',
    'Adjust prefix menu delay (compatible)',
    ['alt+j', 'h'],
    'p1',
  ),
  defineBinding('overwriteToggle', 'both', 'format', 'Toggle insert/overwrite', ['insert']),
  defineBinding('focusToggle', 'classic', 'format', 'Toggle focus mode', ['ctrl+o', 'z']),
  defineBinding('focusToggle', 'compatible', 'format', 'Toggle focus mode (compatible)', [
    'alt+o',
    'z',
  ]),
  defineBinding('typewriterToggle', 'classic', 'format', 'Toggle typewriter scrolling', [
    'ctrl+o',
    't',
  ]),
  defineBinding(
    'typewriterToggle',
    'compatible',
    'format',
    'Toggle typewriter scrolling (compatible)',
    ['alt+o', 't'],
  ),
  defineBinding('outlineToggle', 'classic', 'format', 'Toggle directive outline', ['ctrl+o', 'l']),
  defineBinding('outlineToggle', 'compatible', 'format', 'Toggle directive outline (compatible)', [
    'alt+o',
    'l',
  ]),

  // AI
  defineBinding('aiRun', 'classic', 'ai', 'Run AI directive', ['ctrl+o', 'a']),
  defineBinding('aiRun', 'compatible', 'ai', 'Run AI directive (compatible)', ['alt+o', 'a']),
  defineBinding('ghostAccept', 'classic', 'ai', 'Accept ghost text', ['ctrl+k', 'g']),
  defineBinding('ghostAccept', 'compatible', 'ai', 'Accept ghost text (compatible)', [
    'alt+k',
    'g',
  ]),
  defineBinding('aiReject', 'both', 'ai', 'Reject or cancel AI suggestion', ['escape']),

  // Help
  defineBinding('help', 'both', 'help', 'Show keyboard and dot-command help', ['alt+h']),
];

export function resolveBindings(mode: Exclude<KeyboardMode, 'both'>): ResolvedBinding[] {
  return KEYMAP.filter((binding) => binding.mode === mode || binding.mode === 'both').map(
    (binding) => ({ ...binding, combos: binding.sequence }),
  );
}

export function commandIds(mode: Exclude<KeyboardMode, 'both'>): string[] {
  return [...new Set(resolveBindings(mode).map((binding) => binding.id))].sort();
}

export function findBinding(
  bindings: readonly ResolvedBinding[],
  combos: readonly string[],
): ResolvedBinding | undefined {
  return bindings.find(
    (binding) =>
      binding.combos.length === combos.length &&
      binding.combos.every((combo, index) => combo === combos[index]),
  );
}

export function isPrefix(bindings: readonly ResolvedBinding[], combos: readonly string[]): boolean {
  return bindings.some(
    (binding) =>
      binding.combos.length > combos.length &&
      combos.every((combo, index) => binding.combos[index] === combo),
  );
}
