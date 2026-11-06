#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const ROOTS = ['src/commands', 'src/ai', 'src/mailmerge'];
const FORBIDDEN = [
  /from\s+['"]react['"]/,
  /from\s+['"]react-dom['"]/,
  /from\s+['"]@codemirror\//,
  /from\s+['"]codemirror['"]/,
  /require\(\s*['"]react['"]\s*\)/,
  /require\(\s*['"]@codemirror\//,
];

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return ['.ts', '.tsx'].includes(extname(entry.name)) ? [path] : [];
  });
}

const violations = [];
for (const root of ROOTS) {
  for (const file of walk(root)) {
    const source = readFileSync(file, 'utf8');
    for (const pattern of FORBIDDEN) {
      if (pattern.test(source)) {
        violations.push(`${file} imports React or CodeMirror (${pattern})`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Pure module boundary violated:');
  for (const violation of violations) console.error(`  - ${violation}`);
  console.error('Keep state, parsing, and mailmerge logic free of React and CodeMirror.');
  process.exit(1);
}

console.log('Pure module boundaries OK.');
