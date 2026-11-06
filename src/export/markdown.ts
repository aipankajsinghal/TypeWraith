import { parseLine } from '../commands/dot-parser';

function transform(text: string, pageBreak: string): string {
  const lines = text.split('\n');
  const output: string[] = [];

  for (const line of lines) {
    const dot = parseLine(line, 0);
    if (!dot) {
      output.push(line);
      continue;
    }
    if (dot.kind === 'unknown') {
      output.push(line);
      continue;
    }
    if (dot.kind === 'classic' && dot.name === 'pa') {
      output.push(pageBreak);
    }
    // Every other recognized dot line is an instruction, not content.
  }

  return output.join('\n');
}

/** Markdown export: directives disappear, `.pa` becomes a horizontal rule. */
export function exportMarkdown(text: string): string {
  return transform(text, '---');
}

/** Plain-text export: directives disappear, `.pa` becomes a form feed. */
export function exportPlaintext(text: string): string {
  return transform(text, '\f');
}

/** Source export keeps every dot line exactly as written. */
export function exportSource(text: string): string {
  return text;
}
