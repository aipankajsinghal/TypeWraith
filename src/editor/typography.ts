export interface TypographicEdit {
  remove: number;
  insert: string;
}

function isOpeningContext(before: string): boolean {
  const last = before.slice(-1);
  return last === '' || /[\s([{—–]/.test(last);
}

/**
 * Turns prose typing into typographic prose. Returns how many already-typed
 * characters to replace and what to insert, or null to leave the key alone.
 */
export function typographicEdit(before: string, char: string): TypographicEdit | null {
  if (char === '-' && before.endsWith('-')) {
    if (/^-+$/.test(`${before}-`)) return null;
    return { remove: 1, insert: '—' };
  }

  if (char === '.' && before.endsWith('..')) {
    return { remove: 2, insert: '…' };
  }

  if (char === '"') {
    return { remove: 0, insert: isOpeningContext(before) ? '“' : '”' };
  }

  if (char === "'") {
    if (/[\p{L}\p{N}]$/u.test(before)) return { remove: 0, insert: '’' };
    return { remove: 0, insert: isOpeningContext(before) ? '‘' : '’' };
  }

  return null;
}
