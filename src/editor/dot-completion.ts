import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { completeDot } from '../commands/dot-completions';

export function dotCompletionSource(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const result = completeDot(line.text, context.pos - line.from);
  if (!result) return null;

  return {
    from: line.from + result.from,
    to: line.from + result.to,
    options: result.options.map((option) => ({
      label: option.label,
      detail: option.detail,
      apply: option.apply ?? option.label,
      type: 'keyword',
    })),
  };
}
