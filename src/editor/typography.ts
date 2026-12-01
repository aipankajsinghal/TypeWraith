export interface TypographicEdit {
  remove: number;
  insert: string;
}

function isOpeningContext(before: string): boolean {
  const last = before.slice(-1);
  return last === '' || /[\s([{—–]/.test(last);
}

/**
 * Counts whether an opening mark is still unclosed. Apostrophes count against
 * `’`, so text like `don’t` can never look like an open single quote.
 */
function isInsideQuote(before: string, open: string, close: string): boolean {
  let balance = 0;
  for (const char of before) {
    if (char === open) balance += 1;
    else if (char === close) balance -= 1;
  }
  return balance > 0;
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
    if (isInsideQuote(before, '“', '”')) return { remove: 0, insert: '”' };
    return { remove: 0, insert: isOpeningContext(before) ? '“' : '”' };
  }

  if (char === "'") {
    // An apostrophe inside a word always closes.
    if (/[\p{L}\p{N}]$/u.test(before)) return { remove: 0, insert: '’' };
    // Close an open single quote before considering a new one.
    if (isInsideQuote(before, '‘', '’')) return { remove: 0, insert: '’' };
    // A single quote nested inside an opening double quote opens (A-018).
    if (isInsideQuote(before, '“', '”')) return { remove: 0, insert: '‘' };
    return { remove: 0, insert: isOpeningContext(before) ? '‘' : '’' };
  }

  return null;
}
