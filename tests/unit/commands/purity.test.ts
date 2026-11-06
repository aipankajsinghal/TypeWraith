import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('pure command modules (T-M1-16)', () => {
  it('src/commands never imports React or CodeMirror', () => {
    const violations: string[] = [];
    for (const file of walk('src/commands')) {
      const source = readFileSync(file, 'utf8');
      if (
        /from\s+['"]react/.test(source) ||
        /from\s+['"](?:@codemirror\/|codemirror)/.test(source)
      ) {
        violations.push(file);
      }
    }
    expect(violations).toEqual([]);
  });
});
