export interface DotCompletionOption {
  label: string;
  detail: string;
  apply?: string;
}

export interface DotCompletion {
  from: number;
  to: number;
  options: DotCompletionOption[];
}

export interface DotCommandHelp {
  command: string;
  description: string;
}

export const DOT_COMMAND_HELP: readonly DotCommandHelp[] = [
  { command: '.ai <instruction>', description: 'Rewrite the next paragraph or selection' },
  { command: '.ghost [n]', description: 'Continue from here with about n words' },
  { command: '.pa', description: 'Page break' },
  { command: '.he <text>', description: 'Print header' },
  { command: '.fo <text>', description: 'Print footer' },
  { command: '.lm <n>', description: 'Print left margin' },
  { command: '.rm <n>', description: 'Print right margin' },
  { command: '.cp <n>', description: 'Conditional page break' },
];

const COMMANDS: readonly DotCompletionOption[] = [
  { label: '.ai', detail: 'Ask the model to rewrite', apply: '.ai ' },
  { label: '.ghost', detail: 'Continue with ghost text', apply: '.ghost ' },
  { label: '.pa', detail: 'Page break' },
  { label: '.he', detail: 'Print header', apply: '.he ' },
  { label: '.fo', detail: 'Print footer', apply: '.fo ' },
  { label: '.lm', detail: 'Print left margin', apply: '.lm ' },
  { label: '.rm', detail: 'Print right margin', apply: '.rm ' },
  { label: '.cp', detail: 'Conditional page break', apply: '.cp ' },
];

const INSTRUCTIONS: readonly DotCompletionOption[] = [
  { label: 'tighten', detail: 'Shorten and sharpen the paragraph' },
  { label: 'proofread', detail: 'Correct grammar and spelling' },
  { label: 'summarize', detail: 'Condense to the key point' },
  { label: 'translate', detail: 'Translate; add a language', apply: 'translate ' },
  { label: 'tone', detail: 'Change the tone; add a style', apply: 'tone ' },
];

/** Completion for a single line. Offsets are relative to the line start. */
export function completeDot(lineText: string, column: number): DotCompletion | null {
  if (!lineText.startsWith('.')) return null;
  const before = lineText.slice(0, column);

  const commandMatch = /^\.([a-z]*)$/.exec(before);
  if (commandMatch) {
    const typed = commandMatch[1] ?? '';
    const options = COMMANDS.filter((option) => option.label.startsWith(`.${typed}`));
    return options.length > 0 ? { from: 0, to: column, options } : null;
  }

  const instructionMatch = /^\.ai[ \t]+([a-z]*)$/.exec(before);
  if (instructionMatch) {
    const typed = instructionMatch[1] ?? '';
    const options = INSTRUCTIONS.filter((option) => option.label.startsWith(typed));
    return options.length > 0 ? { from: before.length - typed.length, to: column, options } : null;
  }

  return null;
}
