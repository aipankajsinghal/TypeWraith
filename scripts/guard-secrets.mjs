#!/usr/bin/env node
// Kiro PreToolUse hook: block agent writes to secret files.
// Exit 2 blocks the tool call; any other exit lets it proceed.
// Reads the hook event JSON on stdin and checks every path-like argument.
import { basename } from 'node:path';

const PATH_KEYS = new Set(['path', 'file_path', 'filePath', 'file', 'target']);
const SECRET_NAME = /^(\.env(\..+)?|\.dev\.vars(\..+)?)$/;
const SAFE_NAME = /\.(example|sample|template)$/;

function isSecretPath(value) {
  const name = basename(String(value).replaceAll('\\', '/'));
  return SECRET_NAME.test(name) && !SAFE_NAME.test(name);
}

function collectPaths(node, found = []) {
  if (Array.isArray(node)) {
    for (const item of node) collectPaths(item, found);
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (PATH_KEYS.has(key) && typeof value === 'string') found.push(value);
      else collectPaths(value, found);
    }
  }
  return found;
}

let raw = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) raw += chunk;

let event;
try {
  event = JSON.parse(raw);
} catch {
  process.exit(0);
}

const blocked = collectPaths(event?.tool_input).filter(isSecretPath);
if (blocked.length > 0) {
  console.error(
    `Blocked: ${blocked.join(', ')} holds secrets. Edit .env.example instead and set real values with "wrangler secret put" or your shell.`,
  );
  process.exit(2);
}
process.exit(0);
