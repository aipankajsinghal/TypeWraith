import { parseLine } from '../commands/dot-parser';

interface TransformOptions {
  /** Text that replaces `.pa`. */
  pageBreak: string;
  /**
   * Markdown treats a `---` line directly under a paragraph as a setext
   * underline, turning that paragraph into an `<h2>`. Keep a blank line on both
   * sides so it stays a thematic break.
   */
  padPageBreak: boolean;
}

function transform(text: string, options: TransformOptions): string {
  const lines = text.split('\n');
  const output: string[] = [];
  let needsBlankAfterBreak = false;

  for (const line of lines) {
    // A page break is always separated from the following content by a blank
    // line, so a rule is never mistaken for a heading underline.
    if (needsBlankAfterBreak) {
      if (line.trim() !== '') output.push('');
      needsBlankAfterBreak = false;
    }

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
      if (options.padPageBreak) {
        // Ensure a blank line above; skip it at the very start of the document.
        if (output.length > 0 && output[output.length - 1] !== '') output.push('');
        output.push(options.pageBreak);
        needsBlankAfterBreak = true;
      } else {
        output.push(options.pageBreak);
      }
    }
    // Every other recognized dot line is an instruction, not content.
  }

  return output.join('\n');
}

/** Markdown export: directives disappear, `.pa` becomes a horizontal rule. */
export function exportMarkdown(text: string): string {
  return transform(text, { pageBreak: '---', padPageBreak: true });
}

/** Plain-text export: directives disappear, `.pa` becomes a form feed. */
export function exportPlaintext(text: string): string {
  return transform(text, { pageBreak: '\f', padPageBreak: false });
}

/** Source export keeps every dot line exactly as written. */
export function exportSource(text: string): string {
  return text;
}
